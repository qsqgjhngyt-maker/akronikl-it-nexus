import {openClarityWorkspace} from './helpers/open-clarity-workspace.mjs';
// Actual Account/Project/1C adapters with synthetic DTOs, never server authentication evidence.
import assert from 'node:assert/strict';import http from 'node:http';import path from 'node:path';import{readFile,mkdir,writeFile}from'node:fs/promises';import{pathToFileURL}from'node:url';
import{staticMime}from'../pwa/static-mime.js';
const out=path.resolve(process.env.NEXUS_CLARITY_R3_EVIDENCE||'cpp-clarity-evidence/r3-account'),frontend=path.resolve(process.env.NEXUS_FRONTEND_DIR);await mkdir(out,{recursive:true});const manifest=JSON.parse(await readFile(path.join(frontend,'BUILD_MANIFEST.json'))),prefix='/releases/'+manifest.assetGeneration;
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/__adapter__'){res.setHeader('content-type','text/html');return res.end('<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="'+prefix+'/styles/app.css"><body><main id="app"></main></body></html>');}const file=path.resolve(frontend,'.'+decodeURIComponent(u.pathname));if(!file.startsWith(frontend+path.sep))throw Error('PATH');const bytes=await readFile(file);res.setHeader('content-type',staticMime(file));res.end(bytes);}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const{chromium}=await import(pathToFileURL(process.env.NEXUS_PLAYWRIGHT_MODULE));const browser=await chromium.launch({headless:true,executablePath:process.env.NEXUS_CHROME_PATH,args:['--disable-sync','--no-first-run','--disable-background-networking']}),context=await browser.newContext(),errors=[],external=[],checks=[];context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));context.on('request',r=>{if(!r.url().startsWith(origin))external.push(r.url());});
const mark=name=>{checks.push({name,status:'PASS'});console.log('PASS '+name);};let failure;
async function open(accountId,topicId,locale='ru'){
 const p=await context.newPage();await p.goto(origin+'/__adapter__#course='+(topicId.startsWith('cpp.')?'cpp':'onec')+'&lesson='+topicId+'&locale='+locale);
 await p.evaluate(async({prefix,accountId,topicId,locale})=>{
  const a=await import(prefix+'/core/account-storage.js');a.initializeAccountStorage({account:{accountId,status:'active',displayName:'Synthetic reviewer'}});globalThis.r3Account=a;
  const root=document.querySelector('#app');
  if(topicId.startsWith('onec.')){const m=await import(prefix+'/courses/onec-education/integration.mjs');globalThis.r3Controller=m.mountOnecIntegration(root,{locale});await r3Controller.ready;}
  else{const ui=await import(prefix+'/core/cpp-clarity-r3-renderer.mjs'),s=await import(prefix+'/core/cpp-clarity-r3-session.mjs');globalThis.r3Controller=await ui.mountClarityLesson(root,{topicId,locale,adapter:s.createCppAccountAdapter('lesson',topicId)});}
 },{prefix,accountId,topicId,locale});await p.locator('[data-r3-topic]').waitFor();return p;
}
const saved=p=>p.waitForFunction(()=>{const root=document.querySelector('#app').shadowRoot||document;return root.querySelector('[data-r3-save]')?.dataset.state==='saved';});
const stage=async(p,s)=>{await p.locator('[data-stage="'+s+'"]').click();await p.locator('[data-stage="'+s+'"][aria-current="step"]').waitFor();};
const openWork=async page=>{
 await openClarityWorkspace(page);
 return page.locator('#editor');
};
const onecState=p=>p.evaluate(async prefix=>{const m=await import(prefix+'/courses/onec-education/account-progress.mjs');return JSON.parse(m.createOnecAccountStorage().getItem('akronikl:it-nexus:onec-candidate:v1:onec'));},prefix);
try{
 const bsl='onec.p2.topic-1',join='onec.p7.topic-2',cpp='cpp.programming-process',p=await open('synthetic-r3-A',bsl);await stage(p,'practice');assert.equal(await p.locator('#editor').count(),0);await p.locator('[data-r3-report]').fill('Synthetic external observation: 40 then 15.');await p.locator('[data-r3-record]').click();await saved(p);let state=await onecState(p);assert.equal(state.lessons[bsl].clarityDraft.lastResult.kind,'external-self-report');assert.equal(state.lessons[bsl].clarityDraft.workBinding,null);assert.equal(state.lessons[bsl].completed,undefined);assert.equal(state.lessons[bsl].attempts,undefined);mark('1С: внешний самоотчёт сохраняется без Studio, попыток и завершения');
 await p.locator('[data-r3-create]').click();await (await openWork(p)).fill('// synthetic BSL work\nСообщить(40);');await saved(p);state=await onecState(p);const binding=state.lessons[bsl].clarityDraft.workBinding;assert.equal(binding.kind,'project');assert.ok(binding.expectedLocalRevision>=1);
 const project=await p.evaluate(async({prefix,id})=>(await import(prefix+'/courses/onec-education/studio-store.mjs')).ownedOnec(id),{prefix,id:binding.id});assert.match(project.workspace.files[0].content,/synthetic BSL/);assert.equal(project.access.ownerId,'synthetic-r3-A');assert.equal(project.sync.mode,'local-only');mark('Явно созданная 1С-работа принадлежит аккаунту и сохраняется с project.sync.localRevision');
 const q=await open('synthetic-r3-A',join,'en');
 await stage(q,'practice');
 await q.locator('[data-r3-create]').click();
 const queryEditor=await openWork(q);
 const closeWork=async()=>{
  await q.keyboard.press('Escape');
  await q.locator('.gold-work-dialog').waitFor({state:'detached'});
  assert.equal(await queryEditor.isVisible(),false);
 };
 await queryEditor.fill('// synthetic first query');
 const paths=await q.locator('[data-open-file]').evaluateAll(nodes=>[...new Set(nodes.map(n=>n.dataset.openFile))]);
 assert.equal(paths.length,2);
 await q.locator('[data-open-file="'+paths[1]+'"]').first().click();
 await queryEditor.fill('// synthetic second query');
 await saved(q);
 await closeWork();
 await stage(q,'explanation');
 await stage(q,'practice');
 await openWork(q);
 assert.equal(await queryEditor.inputValue(),'// synthetic second query');
 await q.locator('[data-open-file="'+paths[0]+'"]').first().click();
 assert.equal(await queryEditor.inputValue(),'// synthetic first query');
 await saved(q);
 await closeWork();
 mark('JOIN: оба файла сохраняются и не заменяются при возврате из объяснения');
 for(const width of [1366,390,320]){await q.setViewportSize({width,height:900});await stage(q,'explanation');await q.evaluate(()=>scrollTo(0,0));assert.ok(await q.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await q.screenshot({path:path.join(out,'PILOT_JOIN_'+width+'.png')});}mark('1С в настоящем ShadowRoot: маркеры и содержимое при 1366/390/320');
 const first=await open('synthetic-r3-A',cpp),second=await open('synthetic-r3-A',cpp),other=await open('synthetic-r3-B',cpp);for(const page of [first,second,other])await stage(page,'selfcheck');await Promise.all([saved(first),saved(second),saved(other)]).catch(()=>{});
 // Reopen two peers at the same committed revision before concurrent edits.
 await first.close();await second.close();const x=await open('synthetic-r3-A',cpp),y=await open('synthetic-r3-A',cpp);await stage(x,'selfcheck');await stage(y,'selfcheck');
 await x.locator('[data-answer="cpp-explain"]').fill('Account A, winning revision');await saved(x);await y.locator('[data-answer="cpp-explain"]').fill('Account A, stale revision retained');await y.waitForFunction(()=>document.querySelector('[data-r3-save]')?.dataset.state==='error');assert.equal(await y.locator('[data-answer="cpp-explain"]').inputValue(),'Account A, stale revision retained');await other.locator('[data-answer="cpp-explain"]').fill('Account B, separate private answer');await saved(other);
 const readAnswer=p=>p.evaluate(()=>JSON.parse(r3Account.accountLocalStorage().getItem('akronikl:it-nexus:state:v1')).courses.cpp.lessons['cpp.programming-process'].clarityDraft.answers['cpp-explain'].value);
 assert.equal(await readAnswer(x),'Account A, winning revision');assert.equal(await readAnswer(other),'Account B, separate private answer');mark('Две вкладки: stale draft не перезаписывает новый; второй аккаунт изолирован');
 // Old progress and new draft use the same origin lock and retain both payloads.
 await x.evaluate(async prefix=>{const s=await import(prefix+'/core/storage.js');await s.withCourseStateWriter(()=>s.patchLesson('cpp.first-cpp-program',{completed:true,attempts:[{id:'synthetic-old'}]}));},prefix);await x.locator('[data-answer="cpp-explain"]').fill('Account A, after legacy progress');await saved(x);const old=await x.evaluate(()=>JSON.parse(r3Account.accountLocalStorage().getItem('akronikl:it-nexus:state:v1')).courses.cpp.lessons['cpp.first-cpp-program']);assert.equal(old.completed,true);assert.equal(old.attempts[0].id,'synthetic-old');mark('Черновик и legacy progress сохраняют изменения друг друга');
 const raw=await x.evaluate(()=>r3Account.accountLocalStorage().getItem('akronikl:it-nexus:state:v1'));await x.evaluate(()=>r3Account.accountLocalStorage().setItem('akronikl:it-nexus:state:v1','{synthetic-malformed'));await x.locator('[data-answer="cpp-explain"]').fill('retained after corruption');await x.waitForFunction(()=>document.querySelector('[data-r3-save]')?.dataset.state==='error');assert.equal(await x.evaluate(()=>r3Account.accountLocalStorage().getItem('akronikl:it-nexus:state:v1')),'{synthetic-malformed');await x.evaluate(raw=>r3Account.accountLocalStorage().setItem('akronikl:it-nexus:state:v1',raw),raw);mark('Повреждённый контейнер не заменяется пустым state');
 await x.evaluate(()=>{r3Account.lockAccountStorage();dispatchEvent(new Event('nexus:context-invalidated'));});assert.equal(await x.locator('[data-r3-topic]').count(),0);mark('Принудительный lock сразу скрывает приватный экран');
 assert.deepEqual(external,[]);assert.deepEqual(errors,[]);
}catch(error){failure={message:error.message,stack:String(error.stack).slice(0,2200)};console.error(error);for(const [i,p]of context.pages().entries())await p.screenshot({path:path.join(out,'FAIL-'+i+'.png')}).catch(()=>{});}
finally{await writeFile(path.join(out,'ACCOUNT_BROWSER.json'),JSON.stringify({status:failure?'FAIL':'PASS',checks,failure,errors,externalRequests:external,syntheticDataOnly:true,serverAuthentication:'NOT TESTED'},null,2)+'\n');await browser.close();await new Promise(r=>server.close(r));if(failure)process.exitCode=1;}
