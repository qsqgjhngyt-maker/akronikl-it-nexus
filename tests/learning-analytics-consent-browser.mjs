import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const {chromium}=await import(pathToFileURL(process.env.NEXUS_PLAYWRIGHT_MODULE));
const HTML=`<!doctype html><html lang="ru"><meta charset="utf-8"><main></main><div id="settings"></div>
<script type="module">
import {initializeAccountStorage} from '/core/account-storage.js';
import {createLearningAnalyticsClient,createLearningOutbox} from '/core/learning-analytics-client.mjs';
import {showLearningConsentBanner,bindLearningConsentSettings} from '/core/learning-analytics-consent.mjs';
import {emitLearningActivity} from '/core/learning-analytics-hooks.mjs';
const accountId='synthetic-learning-consent-browser';
initializeAccountStorage({accountId,displayName:'Synthetic account',status:'active'});
const outbox=createLearningOutbox();
let flushCount=0;
const read=()=>JSON.parse(sessionStorage.getItem('synthetic-consent')||'[]');
const write=rows=>sessionStorage.setItem('synthetic-consent',JSON.stringify(rows));
const client=createLearningAnalyticsClient({outbox,available:()=>true,request:async body=>{
 if(body.phase==='status')return {enrollments:read()};
 if(body.phase==='activity-opt-in'){
  write([{id:crypto.randomUUID(),kind:'activity',state:'open',consentAt:Date.now()}]);
  return {enrollments:read()};
 }
 if(body.phase==='withdraw'){write([]);return {enrollments:read()}}
 if(body.phase==='ingest'){
  if(!read().some(row=>row.id===body.participantId))throw Object.assign(Error(),{code:'ANALYTICS_NOT_ENROLLED'});
  flushCount+=body.events.length;
  return {accepted:body.events.map(e=>e.id),discarded:[]};
 }
 throw Error(body.phase);
}});
client.install();
window.fixture={
 show:()=>showLearningConsentBanner(document.querySelector('main'),{client,locale:'ru'}),
 settings:()=>bindLearningConsentSettings(document.querySelector('#settings'),{client,locale:'ru'}),
 exercise:()=>emitLearningActivity({courseId:'cpp',lessonId:'cpp.data-types',stage:'selfcheck',locale:'ru',kind:'selfcheck',outcome:'correct'}),
 queue:()=>outbox.read(accountId), flush:()=>client.flush(), sent:()=>flushCount
};
await window.fixture.show();
window.testReady=true;
</script></html>`;

const server=createServer(async(req,res)=>{
  try {
    if(req.url==='/'){res.setHeader('content-type','text/html; charset=utf-8');res.end(HTML);return}
    if(!/^\/core\/[a-z0-9-]+\.(?:js|mjs)$/.test(req.url)){res.writeHead(404);res.end();return}
    const file=await readFile(new URL('..'+req.url,import.meta.url));
    res.setHeader('content-type','text/javascript; charset=utf-8');res.end(file);
  } catch {res.writeHead(404);res.end()}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({executablePath:process.env.NEXUS_CHROME_PATH,headless:true,
  args:['--disable-background-networking','--disable-component-update']});
try {
  const context=await browser.newContext({viewport:{width:320,height:800}});
  const page=await context.newPage();
  const failures=[];
  page.on('pageerror',error=>failures.push(error.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/');
  await page.waitForFunction(()=>window.testReady);
  assert.equal(await page.getByRole('button',{name:'Согласиться',exact:true}).count(),1);
  await page.evaluate(()=>window.fixture.exercise());
  assert.deepEqual(await page.evaluate(()=>window.fixture.queue()),[]);
  await page.getByRole('button',{name:'Не сейчас'}).click();
  await page.reload();
  await page.waitForFunction(()=>window.testReady);
  assert.equal(await page.locator('[data-consent-banner]').count(),0);
  await page.evaluate(()=>window.fixture.settings());
  await page.getByRole('button',{name:'Согласиться',exact:true}).click();
  await page.getByText('Вы разрешили сбор учебной статистики.').waitFor();
  await context.setOffline(true);
  await page.evaluate(()=>window.fixture.exercise());
  await page.waitForFunction(async()=> (await window.fixture.queue()).length===1);
  const pending=await page.evaluate(()=>window.fixture.queue());
  assert.equal(pending[0].event.outcome,'correct');
  assert.ok(!('answer' in pending[0].event));
  assert.equal(await page.evaluate(()=>window.fixture.sent()),0);
  await context.setOffline(false);
  await page.reload();
  await page.waitForFunction(()=>window.testReady);
  assert.equal((await page.evaluate(()=>window.fixture.queue()))[0].event.id,pending[0].event.id);
  await page.evaluate(()=>window.fixture.flush());
  assert.equal(await page.evaluate(()=>window.fixture.sent()),1);
  assert.deepEqual(await page.evaluate(()=>window.fixture.queue()),[]);
  await page.evaluate(()=>window.fixture.settings());
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'Отозвать согласие'}).click();
  await page.getByText('Сбор учебной статистики выключен.').waitFor();
  await page.evaluate(()=>window.fixture.exercise());
  assert.deepEqual(await page.evaluate(()=>window.fixture.queue()),[]);
  assert.deepEqual(failures,[]);
  console.log(JSON.stringify({status:'PASS',consent:true,dismissalAfterReload:true,indexedDBRetry:true,withdrawal:true,width:320}));
} finally {
  await browser.close();
  await new Promise(resolve=>server.close(resolve));
}
