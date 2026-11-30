import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {nativeOfflineFixture} from './helpers/native-offline-fixture.mjs';
import pack from '../sandbox/python/pack-manifest.mjs';

const fixture = await nativeOfflineFixture('python-acceptance');
const results = {status:'FAIL',layout:[],examples:[],otherCourses:[],packMissing:false};
const route = (fields) => fixture.origin + '/offline.html#' + new URLSearchParams(fields);
const pythonFiles = new URL('../courses/python/', import.meta.url);
const read = async (name) => JSON.parse(await readFile(new URL(name, pythonFiles), 'utf8'));
const packRequests = () => fixture.requests.filter(({path}) => path.includes('/sandbox/python/pyodide-'));
const stage = {course:'python',lesson:'python.first-program',stage:'explanation'};
const navigationOnly = process.argv.includes('--navigation-only');
let page;

async function navigationAt390() {
  await page.setViewportSize({width:390,height:850});
  results.mobileNavigation = [];
  for (const locale of ['ru','en']) {
    await page.goto(route({...stage,locale}));
    const lesson = page.locator(`[data-python-course][lang="${locale}"]`);
    await lesson.locator('[data-python-heading]').waitFor();
    const continuation = lesson.locator('.academy-lesson-continuation a');
    await continuation.click();
    await lesson.locator('[data-python-question]').first().waitFor();
    await continuation.click();
    await lesson.locator('[data-python-work]').first().waitFor();
    await continuation.click();
    await page.waitForURL(/python.variables-types/);
    const heading = lesson.locator('[data-python-heading]').filter({hasText:locale==='ru'?'Переменные и типы данных':'Variables and data types'});
    await heading.waitFor();
    await page.waitForFunction(()=>scrollY===0);
    const bounds = await heading.boundingBox();
    assert.ok(bounds && bounds.y>=0 && bounds.y+bounds.height<=850);
    results.mobileNavigation.push({width:390,locale,headingY:Math.round(bounds.y)});
    await page.screenshot({path:fixture.out+`/python-next-390-${locale}.png`});
  }
}

try {
  page = await fixture.launch();
  await page.goto(route({view:'academy'}));
  await fixture.waitReady();
  for (const course of ['cpp','c','onec','1c-enterprise']) {
    await page.goto(route({view:'academy'}));
    const card = page.locator(`[data-academy-course="${course}"]`);
    await card.first().click();
    await page.locator(`[data-academy-course-hero][data-course-id="${course}"]`).waitFor();
    results.otherCourses.push(course);
  }
  assert.equal(packRequests().length,0,'Python runtime downloaded outside a lesson');

  if (navigationOnly) {
    await navigationAt390();
    results.status = 'PASS';
  }

  for (const width of navigationOnly?[]:[1366,390,320]) {
    await page.setViewportSize({width,height:850});
    for (const locale of ['ru','en']) {
      await page.goto(route({...stage,locale}));
      const lesson = page.locator(`[data-python-course][lang="${locale}"]`);
      await lesson.locator('h1').waitFor();
      assert.equal(await lesson.getAttribute('lang'),locale);
      assert.ok(await lesson.locator('.academy-lesson-neighbours a').first().isVisible());
      assert.match(await lesson.locator('.academy-lesson-neighbours a').first().textContent(),
        locale==='ru'?/Переменные и типы данных/:/Variables and data types/);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth<=innerWidth+1));
      results.layout.push({width,locale});
    }
  }
  assert.equal(packRequests().length,0,'Python runtime downloaded before an explicit run');

  if (!navigationOnly) {
  await page.setViewportSize({width:1366,height:850});

  const curriculum = await read('curriculum.json');
  const topics = curriculum.modules.flatMap(({topics})=>topics);
  const selected = process.argv.includes('--offline-only')?topics.slice(0,1):topics;
  for (const {id} of selected) {
    const locale = results.examples.length%2===0?'ru':'en';
    const lesson = await read(`lessons/${id}.${locale}.json`);
    assert.ok(lesson.sections.some(({code})=>code),id+' has a worked program');
    await page.goto(route({course:'python',lesson:id,stage:'explanation',locale}));
    for (const [index,{code}] of lesson.sections.entries()) {
      if (!code) continue;
      const button = page.locator(`[data-python-example="${index}"]`);
      const panel = page.locator('.c-panel').filter({has:button});
      const started = performance.now();
      await button.click();
      await panel.getByText(locale==='ru'?'Программа завершилась.':'Program finished.',{exact:true}).waitFor();
      assert.equal(await panel.locator('[data-python-output]').textContent(),code.output,id);
      assert.equal(await panel.locator('[data-python-errors]').textContent(),code.stderr??'',id);
      results.examples.push({id,locale,durationMs:Math.round(performance.now()-started)});
    }
  }
  assert.equal(new Set(results.examples.map(item=>item.id)).size,selected.length);

  await page.goto(route({...stage,stage:'practice',locale:'en'}));
  await page.locator('[data-python-open-work]').first().click();
  await page.locator('[data-python-prepare]').click();
  const prepared = page.getByText('Python is ready for offline use on this device.',{exact:true});
  const unavailable = page.getByText('Python could not be prepared or run. Check your connection and try again.',{exact:true});
  await prepared.or(unavailable).waitFor();
  if (await unavailable.isVisible()) {
    results.packDiagnostic = await page.evaluate(async prefix => {
      const {createPythonRuntime} = await import(prefix+'core/python-runtime.mjs');
      const runtime = createPythonRuntime();
      const events = [];
      try {
        await runtime.prepareOffline({onProgress:event=>events.push(event)});
        return {successfulRetry:true,events};
      } catch (error) {
        const storage = await navigator.storage.estimate();
        const names = (await caches.keys()).filter(name=>name.startsWith('nexus-python-runtime-'));
        const files = [];
        let probe;
        try {
          const cache = await caches.open(names[0]??'nexus-python-05-diagnostic');
          files.push(...(await cache.keys()).map(entry=>new URL(entry.url).pathname.split('/').at(-1)));
          const key = new URL('/__python_05_diagnostic_only__',location.origin).href;
          await cache.put(key,new Response('synthetic'));
          await cache.delete(key);
          probe = 'ready';
        } catch (storageError) { probe = {name:storageError.name,message:storageError.message}; }
        return {code:error.code,events,storage,names,files,probe};
      } finally { runtime.dispose(); }
    }, '/releases/'+fixture.generation+'/');
    assert.fail('Preparing Python before the first practice failed');
  }
  await fixture.closeBrowser();
  fixture.networkDown();
  page = await fixture.launch();
  await fixture.context.setOffline(true);
  await page.goto(route({...stage,locale:'en'}));
  await page.locator('[data-python-example]').first().click();
  await page.getByText('Program finished.',{exact:true}).waitFor();
  assert.equal(await page.locator('[data-python-output]').first().textContent(),'Workshop\nOpen at 9\n');

  const stdlib = pack.assets.find(asset=>asset.name==='stdlib');
  const removed = await page.evaluate(async ({origin,stdlib}) => {
    if (location.origin!==origin || location.hostname!=='127.0.0.1') return false;
    const names = (await caches.keys()).filter(name => name.startsWith('nexus-python-runtime-'));
    if (names.length===1) {
      const cache = await caches.open(names[0]);
      const required = (await cache.keys()).find(request=>new URL(request.url).pathname.endsWith('/'+stdlib.file));
      if (required) await cache.delete(required);
    }
    const db = await new Promise((resolve,reject)=>{
      const request = indexedDB.open('nexus-verified-public-assets-v1',1);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    try {
      const tx = db.transaction('assets','readwrite');
      const store = tx.objectStore('assets');
      return await new Promise((resolve,reject)=>{
        const entry = store.get(stdlib.sha256);
        entry.onsuccess=()=>{if (entry.result) store.delete(stdlib.sha256);};
        tx.oncomplete=()=>resolve(Boolean(entry.result));
        tx.onerror=()=>reject(tx.error);
      });
    } finally { db.close(); }
  },{origin:fixture.origin,stdlib});
  assert.equal(removed,true,'The temporary profile contained the verified stdlib');
  await page.reload();
  await page.locator('[data-python-example]').first().click();
  await page.getByText('Python could not be prepared or run. Check your connection and try again.',{exact:true}).waitFor();
  assert.ok(await page.locator('[data-python-course] h1').isVisible());
  assert.equal(await page.locator('[data-python-output]').first().isVisible(),false);
  assert.equal(await page.evaluate(async () => {
    const names = (await caches.keys()).filter(name => name.startsWith('nexus-python-runtime-'));
    if (!names.length) return false;
    const cache = await caches.open(names[0]);
    return (await cache.keys()).some(request=>new URL(request.url).pathname.endsWith('/ready'));
  }),false,'An incomplete Python pack must not retain its ready marker');
  results.packMissing = true;
  results.status = 'PASS';
  }
} catch (error) {
  results.failure = String(error.stack??error);
  results.runStatus = await page?.locator('[data-python-run-status]').allTextContents().catch(()=>[]);
  results.route = page?.url().split('#').at(-1);
  throw error;
} finally {
  await fixture.finish(results);
  console.log(JSON.stringify(results));
}
