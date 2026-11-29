import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {nativeOfflineFixture} from './helpers/native-offline-fixture.mjs';
import pack from '../sandbox/python/pack-manifest.mjs';

const fixture=await nativeOfflineFixture('python-foundation');
const results={layout:[], launches:[], verifiedOffline:false};
const prefix='/releases/'+fixture.generation+'/';
const start='python.first-program';
const program='python.arithmetic';
const url=fields=>fixture.origin+'/offline.html#'+new URLSearchParams(fields);
const go=(page,params)=>page.goto(url(params));
const practice={course:'python',lesson:program,stage:'practice',locale:'ru'};
const testRoot='[data-python-course]';

try {
  let page=await fixture.launch();
  const bytes=pack.assets.reduce((sum,item)=>sum+item.bytes,0);
  const manifest=JSON.parse(await readFile(new URL('../courses/python/manifest.json',import.meta.url),'utf8'));
  const curriculum=JSON.parse(await readFile(new URL('../courses/python/curriculum.json',import.meta.url),'utf8'));
  await go(page,{view:'academy'});
  await fixture.waitReady();
  const catalog=page.locator('[data-academy-course]');
  await catalog.first().waitFor();
  const available=await catalog.evaluateAll(items=>items.filter(item=>item.dataset.academyStatus==='available').map(item=>item.dataset.academyCourse));
  assert.deepEqual(available.sort(),['1c-enterprise','c','cpp','onec','python']);
  assert.equal(fixture.requests.filter(row=>row.path.includes('/sandbox/python/pyodide-')).length,0);
  for (const width of [1366,390,320]) for (const locale of ['ru','en']) {
    await page.setViewportSize({width,height:850});
    await go(page,{course:'python',locale});
    await page.locator('[data-academy-course-hero][data-course-id="python"]').waitFor();
    assert.equal(await page.locator('[data-academy-module]').count(),curriculum.modules.length);
    await page.locator('[data-academy-open-module]').first().click();
    await page.locator('[data-academy-course-navigation="topics"]').waitFor();
    assert.equal(await page.locator('[data-academy-topic]').count(),curriculum.modules[0].topics.length);
    await page.locator('[data-academy-topic]').first().locator('a').click();
    const lesson=page.locator(testRoot);
    await lesson.locator('[data-reference-open]').waitFor();
    const next=lesson.locator('.academy-lesson-neighbours a').first();
    assert.match(await next.innerText(),locale==='en'?/Variables and data types/:/Переменные и типы данных/);
    assert.ok(await lesson.locator('h1').isVisible());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'document overflow '+width);
    await lesson.locator('[data-reference-editor-help]').click();
    await lesson.getByRole('dialog').waitFor();
    await page.keyboard.press('Escape');
    assert.ok(await lesson.locator('[data-reference-editor-help]').evaluate(item=>document.activeElement===item));
    await lesson.locator('.academy-lesson-continuation a').click();
    await lesson.locator('[data-python-question]').first().waitFor();
    await lesson.locator('.academy-lesson-continuation a').click();
    await lesson.locator('[data-python-work]').first().waitFor();
    await lesson.locator('.academy-lesson-continuation a').click();
    await page.waitForURL(/python.variables-types/);
    if (width===390&&locale==='en') await page.screenshot({path:fixture.out+'/python-lesson-390-en.png'});
    results.layout.push({locale,width,start});
  }
  await page.setViewportSize({width:1366,height:900});
  const unavailableCache=()=>{globalThis.caches.open=async()=>{throw new DOMException('Synthetic unavailable cache','UnknownError');};};
  await page.addInitScript(unavailableCache);
  await page.evaluate(unavailableCache);
  await go(page,{course:'python',lesson:start,stage:'practice',locale:'en'});
  await page.locator('[data-python-open-work]').first().click();
  const prepareStart=Date.now();
  await page.locator('[data-python-prepare]').click();
  await page.getByText('Python is ready for offline use on this device.',{exact:true}).waitFor();
  results.cacheFallback={prepared:true,prepareMs:Date.now()-prepareStart};
  await go(page,{course:'python',lesson:start,locale:'en'});
  await page.locator('[data-python-experiment] summary').first().click();
  await page.locator('[data-python-example-source]').first().fill('print("Experiment")\n');
  await page.locator('[data-python-example]').first().click();
  await page.getByText('Program finished.',{exact:true}).waitFor();
  assert.equal(await page.locator('[data-python-output]').first().textContent(),'Experiment\n');
  results.editedExample=true;
  await go(page,practice);
  const opener=page.locator('[data-python-work]').first().locator('[data-python-open-work]');
  await opener.click();
  const workWindow=page.locator('dialog.gold-work-dialog[open]');
  const task=workWindow.locator('[data-gold-work-panel="task"]');
  await task.locator('[data-python-work-task]').waitFor();
  await task.locator('.c-test summary').first().click();
  await task.locator('[data-python-case]').first().click();
  const editor=page.locator(testRoot+' #editor');
  const status=page.locator('[data-python-run-status]');
  const code='seconds = int(input())\nminutes, left = divmod(seconds, 60)\nprint(minutes)\nprint(left)\n';
  assert.equal(await page.locator('[data-python-reference] details').count(),0);
  await editor.fill(code);
  const suiteStart=Date.now();
  await page.locator('[data-python-verify]').click();
  await page.getByText('Все контрольные случаи совпали.',{exact:true}).waitFor();
  assert.equal(await page.locator('[data-python-case-results] p').count(),3);
  const suiteMs=Date.now()-suiteStart;
  assert.equal(await page.locator('[data-python-reference-code] pre').count(),0);
  await page.locator('[data-python-reference] summary').click();
  await page.locator('[data-python-reference-code] pre').waitFor();
  await page.keyboard.press('Escape');
  await workWindow.waitFor({state:'detached'});
  assert.equal(await opener.evaluate(button=>document.activeElement===button),true);
  assert.equal(await editor.isVisible(),false);
  await opener.click();
  await workWindow.waitFor();
  assert.equal(await editor.inputValue(),code);
  await page.reload();
  await page.locator('[data-python-open-work]').first().click();
  await workWindow.waitFor();
  assert.equal(await editor.inputValue(),code);
  await page.locator('[data-python-prepare]').click();
  await page.getByText('Python готов к работе без сети на этом устройстве.',{exact:true}).waitFor();
  results.launches.push({kind:'behavioral alternative',cases:3,bytes,suiteMs});
  assert.equal(await status.count(),1);
  const runtimeEvidence=await page.evaluate(async ({prefix,topicIds})=>{
    const {createPythonRuntime}=await import(prefix+'core/python-runtime.mjs');
    const runtime=createPythonRuntime();
    const sample={source:'text = input()\nprint(text)\nprint(17 // 5, 17 % 5)',stdin:'Привет\n'};
    const times=[];
    try {
      for(let i=0;i<2;i++){
        const start=performance.now();
        const result=await runtime.run(sample);
        times.push({ms:Math.round(performance.now()-start),stdout:result.stdout,version:result.pythonVersion});
      }
      const error=await runtime.run({source:'print(1 / 0)'});
      const syntax=await runtime.run({source:'if True print(1)'});
      const timeout=await runtime.run({source:'while True:\n    pass',timeoutMs:120});
      const output=await runtime.run({source:'for n in range(50000):\n    print("too much")'});
      const stop=await runtime.run({source:'while True:\n    pass',onProgress:step=>{
        if(step.phase==='running')runtime.stop();
      }});
      const bridge=await runtime.run({source:'import js\nprint(hasattr(js, "fetch"), hasattr(js, "localStorage"), hasattr(js, "document"))'});
      const recovered=await runtime.run({source:'print("after")'});
      let examples=0,labs=0,projectCases=0;
      async function compare(source,stdin,expected){
        const actual=await runtime.run({source,stdin});
        if(actual.stdout!==expected||actual.exitCode!==0||actual.stderr!=='')throw Error('Unexpected Python output');
      }
      for(const id of topicIds){
        const lesson=await (await fetch(prefix+'courses/python/lessons/'+id+'.en.json')).json();
        for(const item of lesson.sections)if(item.code){
          await compare(item.code.source,item.code.stdin,item.code.output);
          examples++;
        }
        if(lesson.lab||lesson.project){
          const references=await(await fetch(prefix+'courses/python/solutions/'+id+'.json')).json();
          if(lesson.lab){
            const task=lesson.lab, row=task.cases[0];
            await compare(references.solutions[task.id],row.input,row.output);labs++;
          }
          if(lesson.project)for(const row of lesson.project.cases){
            await compare(references.solutions[lesson.project.id],row.input,row.output);projectCases++;
          }
        }
      }
      return {times,error,syntax,timeout:timeout.status,output:output.status,stop:stop.status,
        bridge:bridge.stdout,recovered:recovered.stdout,examples,labs,projectCases};
    } finally { runtime.dispose(); }
  },{prefix,topicIds:manifest.availableTopicIds});
  assert.ok(runtimeEvidence.times.every(row=>row.stdout==='Привет\n3 2\n'&&row.version===pack.pythonVersion));
  assert.match(runtimeEvidence.error.stderr,/Traceback[\s\S]*main\.py[\s\S]*ZeroDivisionError/);
  assert.match(runtimeEvidence.syntax.stderr,/SyntaxError/);
  assert.equal(runtimeEvidence.timeout,'timeout');
  assert.equal(runtimeEvidence.output,'output-limit');
  assert.equal(runtimeEvidence.stop,'stopped');
  assert.equal(runtimeEvidence.bridge,'False False False\n');
  assert.equal(runtimeEvidence.recovered,'after\n');
  assert.ok(runtimeEvidence.examples>=18 && runtimeEvidence.labs>=4 && runtimeEvidence.projectCases>=4);
  results.launches.push({kind:'runtime',...runtimeEvidence});
  await page.screenshot({path:fixture.out+'/python-practice-ru.png',fullPage:true});
  await fixture.closeBrowser();
  fixture.networkDown();
  page=await fixture.launch();
  await fixture.context.setOffline(true);
  await go(page,{course:'python',lesson:manifest.availableTopicIds[0],locale:'en'});
  await page.locator('[data-python-example]').first().click();
  await page.getByText('Program finished.',{exact:true}).waitFor({timeout:25000});
  assert.equal(await page.locator('[data-python-output]').first().textContent(),'Workshop\nOpen at 9\n');
  results.verifiedOffline=true;
  results.status='PASS';
} catch (error) {
  results.status='FAIL';
  results.failure=String(error.stack??error);
  throw error;
} finally {
  await fixture.finish(results);
  console.log(JSON.stringify(results));
}
