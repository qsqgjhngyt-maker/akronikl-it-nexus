import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {staticMime} from '../pwa/static-mime.js';
import {decodeFixturePathname, resolveFixtureFile} from './helpers/public-fixture-path.mjs';
import pack from '../sandbox/python/pack-manifest.mjs';

const envPath = name => {
  assert.ok(process.env[name],name+' is required');
  return path.resolve(process.env[name]);
};
const engine = process.argv.find(arg=>arg.startsWith('--engine='))?.split('=')[1]??'chromium';
assert.ok(['chromium','firefox','webkit'].includes(engine));
const smoke = process.argv.includes('--smoke');
const parallel = Number(process.argv.find(arg=>arg.startsWith('--parallel='))?.split('=')[1]??1);
assert.ok(Number.isInteger(parallel)&&parallel>=1&&parallel<=3,'parallel must be 1–3');
const frontend = envPath('NEXUS_FRONTEND_DIR');
const output = envPath('NEXUS_NATIVE_EVIDENCE');
const manifestBytes = await readFile(path.join(frontend,'BUILD_MANIFEST.json'));
const manifest = JSON.parse(manifestBytes);
const prefix = '/'+manifest.prefix;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const records = new Map(manifest.files.map(record=>[record.file,record]));
const verifiedJson = async file => {
  const key = manifest.prefix+'courses/python/'+file;
  const bytes = await readFile(path.join(frontend,key));
  assert.equal(sha(bytes),records.get(key)?.sha256,key);
  return JSON.parse(bytes);
};
const alternatives = new Map([
  ['python.arithmetic.task-1','minutes, remainder = divmod(int(input()), 60)\nprint(minutes, remainder, sep="\\n")\n'],
  ['python.conditions.task-2','count = int(input())\nif count >= 6:\n    print("batch")\nelif count >= 1:\n    print("manual")\nelse:\n    print("none")\n'],
  ['python.lists.task-1','values = []\nfor position in range(3):\n    values.append(input())\nprint(values[0], values[-1], sep="\\n")\n'],
  ['python.functions.task-1','def perimeter(width, height):\n    return width + height + width + height\n\nprint(perimeter(int(input()), int(input())))\n'],
]);
const canonical = [];
const alternateRows = [];
const counts = {practice:{tasks:0,cases:0},laboratory:{tasks:0,cases:0},project:{tasks:0,cases:0},capstone:{tasks:0,cases:0}};
const contract = row => ({input:row.input,stdout:row.output,stderr:row.stderr??'',exitCode:row.exitCode??0});
const course = await verifiedJson('curriculum.json');
for (const {id} of course.modules.flatMap(module=>module.topics)) {
  const [ru,en,reference] = await Promise.all([
    verifiedJson(`lessons/${id}.ru.json`),verifiedJson(`lessons/${id}.en.json`),verifiedJson(`solutions/${id}.json`),
  ]);
  const grouped = lesson => [
    ['practice',lesson.practices],['laboratory',lesson.lab?[lesson.lab]:[]],['capstone',lesson.project?[lesson.project]:[]],
  ];
  const translated = new Map(grouped(en).flatMap(([,tasks])=>tasks).map(task=>[task.id,task.cases]));
  assert.equal(reference.lessonId,id);
  for (const [kind,tasks] of grouped(ru)) {
    counts[kind].tasks+=tasks.length;
    for (const task of tasks) {
      assert.deepEqual(task.cases.map(contract),translated.get(task.id)?.map(contract),task.id+' RU/EN');
      counts[kind].cases+=task.cases.length;
      const source = reference.solutions[task.id];
      assert.ok(typeof source==='string'&&source.trim(),task.id);
      for (const [index,scenario] of task.cases.entries()) {
        const row = {id:task.id,case:index+1,kind,source,...contract(scenario)};
        canonical.push(row);
        if (alternatives.has(task.id)) {
          assert.notEqual(alternatives.get(task.id),source);
          alternateRows.push({...row,source:alternatives.get(task.id),kind:'alternative'});
        }
      }
    }
  }
}
const [projectsRu,projectsEn,projectReferences] = await Promise.all([
  verifiedJson('projects.ru.json'),verifiedJson('projects.en.json'),verifiedJson('project-solutions.json'),
]);
assert.equal(projectsRu.length,projectsEn.length);
for (const [index,project] of projectsRu.entries()) {
  const {id,lessonId,final,cases} = project;
  const translated=projectsEn[index], reference=projectReferences.solutions[id];
  const kind=final?'capstone':'project';
  assert.equal(translated.id,id);
  assert.equal(translated.lessonId,lessonId);
  assert.equal(reference.lessonId,lessonId);
  assert.deepEqual(cases.map(contract),translated.cases.map(contract),id+' RU/EN');
  counts[kind].tasks++;
  counts[kind].cases+=cases.length;
  canonical.push(...cases.map((row,i)=>({id,case:i+1,kind,source:reference.source,...contract(row)})));
}
assert.ok(counts.practice.tasks>=32&&counts.laboratory.tasks>=4&&counts.capstone.tasks>=1);
assert.ok(canonical.length>=107);
assert.equal(alternateRows.length,11);

const transfers = [];
const browserErrors = [];
const result = {status:'FAIL',build:{generation:manifest.assetGeneration,manifestSha256:sha(manifestBytes)},
  engine,smoke,parallel,expectedPython:pack.pythonVersion,counts,cases:[],transfers,browserErrors};
const packPath = file => file.startsWith(prefix+'sandbox/python/pyodide-')&&file.endsWith('.bin');
const server = http.createServer(async (request,response)=>{
  try {
    const route = decodeFixturePathname(new URL(request.url,'http://127.0.0.1').pathname);
    if (/^\/(?:api|account)\//u.test(route)) {
      response.writeHead(401,{'content-type':'application/json','cache-control':'no-store'});
      response.end('{"error":{"code":"SYNTHETIC_NO_SESSION"}}');
      return;
    }
    const file = route==='/'?'offline.html':route.slice(1);
    let payload = await readFile(resolveFixtureFile(frontend,file));
    if (file==='version.json') {
      const metadata = JSON.parse(payload);
      metadata.releaseCandidate = {assetGeneration:manifest.assetGeneration};
      payload = Buffer.from(JSON.stringify(metadata));
    }
    if (packPath(route)) transfers.push({path:route,bytes:payload.length});
    const cacheControl = ['service-worker.js','version.json'].includes(file)?'no-store':'public, max-age=0';
    response.writeHead(200,{'content-type':staticMime(file),'cache-control':cacheControl,'x-content-type-options':'nosniff'});
    response.end(payload);
  } catch {
    response.writeHead(404,{'cache-control':'no-store'});
    response.end();
  }
});

const browserTypes = await import(pathToFileURL(envPath('NEXUS_PLAYWRIGHT_MODULE')));
await mkdir(output,{recursive:true});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin = 'http://127.0.0.1:'+server.address().port;
const route = params => origin+'/offline.html#'+new URLSearchParams(params);
let browser;

async function runBatch(page,rows) {
  return page.evaluate(async ({path,requests})=>{
    const {createPythonRuntime} = await import(path);
    const runtime = createPythonRuntime();
    try {
      const results = [];
      for (const row of requests) {
        const started = performance.now();
        const milestones = {};
        const onProgress = ({phase})=>{milestones[phase]??=Math.round(performance.now()-started);};
        let run;
        try { run = await runtime.run({source:row.source,stdin:row.input,onProgress}); }
        catch (error) { run = {status:'error',code:error.code??error.name}; }
        const passed = run.stdout===row.stdout&&run.stderr===row.stderr&&run.exitCode===row.exitCode;
        results.push({id:row.id,case:row.case,kind:row.kind,passed,version:run.pythonVersion,
          status:run.status,elapsedMs:Math.round(performance.now()-started),milestones,
          ...(passed?{}:{actual:run,expected:{stdout:row.stdout,stderr:row.stderr,exitCode:row.exitCode}})});
      }
      return results;
    } finally { runtime.dispose(); }
  },{path:prefix+'core/python-runtime.mjs',requests:rows});
}

const theory = {course:'python',lesson:'python.first-program',locale:'ru'};
async function openTheory(page) {
  page.setDefaultTimeout(60000);
  page.on('pageerror',error=>browserErrors.push(error.message));
  await page.goto(route(theory));
  await page.locator('[data-python-example]').first().waitFor();
  return page;
}

try {
  const chrome = process.env.NEXUS_CHROME_PATH;
  browser = await browserTypes[engine].launch({headless:true,
    ...(engine==='chromium'&&chrome?{executablePath:chrome,args:['--disable-background-networking','--disable-sync','--no-first-run']}:{}),
  });
  result.browserVersion = browser.version();
  const context = await browser.newContext();
  await context.route(/^https?:\/\//u,request=>new URL(request.request().url()).origin===origin
    ?request.continue():request.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  page.on('pageerror',error=>browserErrors.push(error.message));
  await page.goto(route({view:'academy'}));
  await page.locator('[data-academy-course="python"]').waitFor();
  for (const courseId of ['cpp','c','onec','1c-enterprise']) {
    await page.goto(route({course:courseId}));
    await page.locator(`[data-academy-course-hero][data-course-id="${courseId}"]`).waitFor();
  }
  await page.goto(route(theory));
  await page.locator('[data-python-example]').first().waitFor();
  result.lazy = {startupAndOtherCourses:transfers.length};
  assert.equal(result.lazy.startupAndOtherCourses,0);
  console.log(`${engine} ${result.browserVersion}: academy, four existing courses and Python theory request no runtime`);

  const measurement = {...canonical[0],kind:'benchmark'};
  const before = transfers.length;
  result.timings = await runBatch(page,[measurement,measurement]);
  result.lazy.explicitRun = transfers.slice(before).reduce((sum,item)=>sum+item.bytes,0);
  assert.ok(result.timings.every(row=>row.passed&&row.version===pack.pythonVersion),JSON.stringify(result.timings));
  assert.equal(result.lazy.explicitRun,pack.assets.reduce((sum,asset)=>sum+asset.bytes,0));
  console.log(`${engine}: cold ${result.timings[0].elapsedMs} ms, warm ${result.timings[1].elapsedMs} ms`);

  const sample = [...Object.keys(counts).map(kind=>canonical.find(row=>row.kind===kind)),
    canonical.find(row=>row.id==='python.project-reading-room')];
  const rows = [...(smoke?sample:canonical),...alternateRows];
  const batches = [];
  for (let index=0;index<rows.length;index+=20) batches.push(rows.slice(index,index+20));
  const pages = [page,...await Promise.all(Array.from({length:parallel-1},()=>context.newPage().then(openTheory)))];
  const completed = await Promise.all(pages.map(async (worker,offset)=>{
    const completedBatches = [];
    for (let index=offset;index<batches.length;index+=pages.length) {
      const tested = await runBatch(worker,batches[index]);
      completedBatches.push({index,tested});
      console.log(`${engine}: batch ${index+1}/${batches.length} (${tested.length} cases)`);
    }
    return completedBatches;
  }));
  result.cases = completed.flat().sort((first,second)=>first.index-second.index).flatMap(batch=>batch.tested);
  result.passed = result.cases.filter(row=>row.passed&&row.version===pack.pythonVersion).length;
  result.failed = result.cases.length-result.passed;
  assert.equal(result.cases.length,rows.length);
  assert.equal(result.failed,0,JSON.stringify(result.cases.filter(row=>!row.passed)));
  assert.deepEqual(browserErrors,[]);
  result.status = 'PASS';
} catch (error) {
  result.failure = String(error.stack??error);
  throw error;
} finally {
  await browser?.close();
  await new Promise(resolve=>server.close(resolve));
  await writeFile(path.join(output,'RESULT.json'),JSON.stringify(result,null,2)+'\n');
  console.log(`${engine} ${result.status}: ${result.passed??0} checked, ${result.failed??0} mismatches`);
}
