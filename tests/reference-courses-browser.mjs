import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {clarityLocalFixture} from './helpers/cpp-clarity-local-fixture.mjs';
import {staticMime} from '../pwa/static-mime.js';
import {REFERENCE_IDS,referenceRouteFor} from '../core/reference-course-routes.mjs';
import {runMasterReviewScenarios} from './reference-courses-review-browser.mjs';
import {openClarityWorkspace,closeClarityWorkspace} from './helpers/open-clarity-workspace.mjs';
const out=path.resolve(process.env.NEXUS_REFERENCE_EVIDENCE),frontend=path.resolve(process.env.NEXUS_FRONTEND_DIR);await mkdir(out,{recursive:true});
const f=await clarityLocalFixture(path.join(out,'vault')),p=f.page,prefix='/releases/'+f.generation,checks=[],timings=[],metrics=[],screens=[],runs=[];let server,nativeBrowser,failure,coldPage;const coldEvents=[];
const save=async()=>writeFile(path.join(out,'BROWSER_RESULT.json'),JSON.stringify({status:failure?'FAIL':'PASS',checks,timings,metrics,screens,runs,failure,physicalDevices:false,realAccounts:false,sourceCommit:JSON.parse(await readFile(path.join(frontend,'CLARITY_BUILD_SCOPE.json'))).sourceCommit},null,2));
const file=id=>'courses/'+(['cpp.programming-process','onec.p2.topic-1'].includes(id)?'cpp-clarity-r3':'clarity')+'/lessons/'+id;
async function snap(page,id,locale,width,stage){const name=[id,locale,width,stage].join('-')+'.png';await page.screenshot({path:path.join(out,name)});screens.push({file:name,id,locale,width,height:900,stage,origin:'loopback',physical:false});}
async function inspect(page,id,locale,{editable=false}={}){
 const lessonRoute=referenceRouteFor(id),routeIndex=lessonRoute.topics.findIndex(t=>t[0]===id),nextId=lessonRoute.topics[routeIndex+1]?.[0]||null,ownMarker='// navigation work '+id+' '+locale+'\n';
 const root=page.locator('[data-r3-topic="'+id+'"][lang="'+locale+'"]');await root.waitFor();await root.locator('[data-reference-open]').waitFor();
 assert.equal(await root.locator('[data-reference-badge]').count(),0);if(id==='cpp.data-types')assert.equal(await root.locator('#block-practicum').count(),0,'Reference starting route does not insert the optional full-course block project');assert.ok(await root.locator('.reference-inline-term').count()>0,id+' inline help');
 const first=root.locator('[data-r3-panel="explanation"] .reference-inline-term').first();await first.scrollIntoViewIfNeeded();await first.click();await root.locator('.reference-dialog[open] [data-reference-card]:not([hidden]) [data-reference-heading]').first().waitFor();await page.keyboard.press('Escape');await root.locator('.reference-dialog').waitFor({state:'hidden'});assert.equal(await first.evaluate(n=>n===(n.getRootNode().activeElement||document.activeElement)),true);
 const sourceBefore=await root.locator('.example-layout pre code').allTextContents();
 const before=await root.locator('[data-reference-term]').count();
 await root.evaluate(async(n,{prefix,locale,course})=>{const {annotateReferenceTerms}=await import(prefix+'/core/reference-learning-help.mjs');const index=await (await fetch(prefix+'/courses/reference/index.'+locale+'.json')).json();for(const panel of n.querySelectorAll('[data-r3-panel]')){const entries=index.filter(e=>e.context===course||course!=='cpp'&&e.context==='onec-common');annotateReferenceTerms(panel,entries);annotateReferenceTerms(panel,entries)}},{prefix,locale,course:id.startsWith('cpp.')?'cpp':id.startsWith('onec.')?'onec':'1c-enterprise'});
 // C++ legacy fallbacks can add terms; a second application must be stable.
 const after=await root.locator('[data-reference-term]').count();assert.equal(after,before,id+' annotation idempotence');assert.deepEqual(await root.locator('.example-layout pre code').allTextContents(),sourceBefore);
 await root.locator('[data-stage="practice"]').click();
 if(await root.locator('[data-r3-create]:visible').count())await root.locator('[data-r3-create]').click();
 const workSelector=await root.locator('#editor').count()?'#editor':'[data-r3-report]';
 if(workSelector==='#editor'){
  const work=await openClarityWorkspace(root);await work.locator(workSelector).fill(ownMarker);
  await closeClarityWorkspace(root,work);
 }else await root.locator(workSelector).fill(ownMarker);
 await root.locator('[data-r3-save][data-state="saved"]').waitFor();
 for(const width of [1366,390,320]){await page.setViewportSize({width,height:900});for(const stage of ['explanation','selfcheck','practice']){
   await root.locator('[data-stage="'+stage+'"]').click();await root.locator('[data-r3-panel="'+stage+'"]:visible').waitFor();assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),id+' '+locale+' '+width+' '+stage+' overflow');
   await page.waitForFunction(expected=>{
    const app=document.querySelector('#offlineApp')??document.querySelector('#app');
    return app?.dataset.akroniklRoute===location.hash&&new URLSearchParams(location.hash.slice(1)).get('stage')===expected;
   },stage);
   await page.evaluate(async()=>{
    const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
    await nextFrame();await nextFrame();
    scrollTo({left:0,top:0,behavior:'instant'});
    await nextFrame();
   });
   const top=root.locator('.reference-lesson-neighbours');
   assert.equal(await top.isVisible(),true);
   for(const action of await top.locator('a,button').all()){
    const geometry=await action.evaluate(a=>{
     const b=a.getBoundingClientRect(), hit=a.getRootNode().elementFromPoint(b.x+b.width/2,b.y+b.height/2);
     return {visible:b.top>=0&&b.bottom<=innerHeight&&a.contains(hit),top:b.top,bottom:b.bottom,scrollY,hit:hit?.tagName};
    });
    assert.equal(geometry.visible,true,id+' '+locale+' '+width+' '+stage+' top navigation must be unobscured: '+JSON.stringify(geometry));
   }
   if(nextId)assert.ok((await top.textContent()).includes(lessonRoute.topics[routeIndex+1][locale==='en'?2:1]));
   await snap(page,id,locale,width,stage+'-navigation-top');
   const continuation=root.locator('[data-reference-continuation="'+stage+'"] [data-reference-continue]');await continuation.scrollIntoViewIfNeeded();assert.equal(await continuation.isVisible(),true);
   const box=await continuation.boundingBox();assert.ok(box.height>=44&&box.x>=0&&box.x+box.width<=width+1,id+' continuation touch area');
   assert.equal(await root.locator('[data-r3-panel="'+stage+'"] > .reference-continuation .primary').count(),1);
   await snap(page,id,locale,width,stage+'-continuation-bottom');
   await continuation.click();
   if(stage!=='practice')await root.locator('[data-r3-panel="'+(stage==='explanation'?'selfcheck':'practice')+'"]:visible').waitFor();
   else if(nextId){const nextRoot=page.locator('[data-r3-topic="'+nextId+'"][lang="'+locale+'"]');await nextRoot.locator('[data-reference-open]').waitFor();assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('learningRoute'),'reference-start');await nextRoot.locator('.reference-lesson-neighbours [data-reference-previous-lesson]').click();await root.locator('[data-reference-open]').waitFor();await root.locator('[data-stage="practice"]').click();assert.equal(await root.locator(workSelector).inputValue(),ownMarker);}
   else{await page.waitForFunction(()=>!new URLSearchParams(location.hash.slice(1)).has('lesson'));assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('course'),lessonRoute.course);assert.equal(await page.locator('[data-reference-overview]').count(),0);await snap(page,id,locale,width,'route-end-course-outline');await page.goBack();await root.locator('[data-reference-open]').waitFor();await root.locator('[data-stage="practice"]').click();assert.equal(await root.locator(workSelector).inputValue(),ownMarker);}
  }}
 await page.setViewportSize({width:320,height:900});await root.locator('[data-stage="explanation"]').click();if(!id.startsWith('cpp.')){await root.locator('.reference-inline-term').first().tap();await root.locator('.reference-dialog[open]').waitFor();await page.keyboard.press('Tab');assert.equal(await root.locator('.reference-dialog').evaluate(d=>d.contains(d.getRootNode().activeElement||document.activeElement)),true);await page.keyboard.press('Escape');}await page.setViewportSize({width:1366,height:900});await root.locator('.reference-toc').waitFor({state:'visible'});
 const next=root.locator('[data-reference-next-subsection]').first();await next.click();await page.waitForTimeout(80);assert.ok(new URLSearchParams(new URL(page.url()).hash.slice(1)).has('at'));
 await root.locator('[data-learning-tour]').click();await root.locator('.learning-tour[open]').waitFor();await root.locator('[data-tour-skip]').click();await root.locator('.learning-tour').waitFor({state:'detached'});
 await root.locator('[data-stage="practice"]').click();
 if(editable){const work=await openClarityWorkspace(root);const own='// own unsaved reference work\nint main() {}\n';await work.locator('#editor').fill(own);
  const handle=await work.locator('#editor').elementHandle();await closeClarityWorkspace(root,work);
  await root.locator('#editor').evaluate(ed=>ed.setSelectionRange(3,9));
  await root.locator('[data-reference-editor-help]').click();await root.locator('.reference-dialog[open]').waitFor();await page.keyboard.press('Escape');await root.locator('.reference-dialog').waitFor({state:'hidden'});
  assert.deepEqual(await root.locator('#editor').evaluate(ed=>[ed.value,ed.selectionStart,ed.selectionEnd]),[own,3,9]);
  await root.locator('[data-lab-reference] summary').first().click();await root.locator('[data-lab-reference][data-loaded="ready"]').first().waitFor();assert.equal(await root.locator('#editor').inputValue(),own);
  await root.locator('[data-stage="explanation"]').click();await root.locator('[data-stage="practice"]').click();assert.equal(await root.locator('#editor').evaluate((ed,old)=>ed===old,handle),true);assert.equal(await root.locator('#editor').inputValue(),own);
 }
 console.log('UI PASS '+id+' '+locale);checks.push({id,locale,status:'PASS',inlineHelp:true,focusReturn:true,annotationIdempotent:true,codeUnchangedByHelp:true,widths:[1366,390,320],stages:3,visibleTopAndBottomNavigation:true,routeOrderAndReturn:true,routeEnd:!nextId,editable});
}
try{
 if(!['--onec-only','--cold-only','--types-only'].some(flag=>process.argv.includes(flag)))checks.push(...await runMasterReviewScenarios(frontend,path.join(out,'master-review')));
 if(!process.argv.includes('--onec-only')&&!process.argv.includes('--cold-only')){
 for(const id of REFERENCE_IDS.filter(id=>id.startsWith('cpp.')&&(!process.argv.includes('--types-only')||id==='cpp.data-types')))for(const locale of ['ru','en']){const start=performance.now();await p.evaluate(({id,locale})=>location.hash='#'+new URLSearchParams({course:'cpp',lesson:id,locale,stage:'explanation',learningRoute:'reference-start'}),{id,locale});await p.locator('[data-r3-topic="'+id+'"][lang="'+locale+'"] [data-reference-open]').waitFor();timings.push({id,locale,ms:performance.now()-start});await inspect(p,id,locale,{editable:true})}
 await p.evaluate(()=>location.hash='#course=cpp&lesson=cpp.variables-scope&stage=practice&locale=ru');
 const persistedRoot=p.locator('[data-r3-topic="cpp.variables-scope"][lang="ru"][data-r3-ready="true"]');await persistedRoot.waitFor();
 if(await persistedRoot.locator('[data-r3-create]:visible').count()){await persistedRoot.locator('[data-r3-create]').click();await persistedRoot.locator('[data-r3-create][hidden]:not([disabled])').waitFor({state:'attached'});}
 const persistedWork=await openClarityWorkspace(persistedRoot);
 const persisted='// saved through reload\nint main(){}\n';await persistedWork.locator('#editor:enabled').fill(persisted);await persistedRoot.locator('[data-r3-save][data-state="saved"]').waitFor();
 await closeClarityWorkspace(persistedRoot,persistedWork);
 await p.goto(f.origin+'/offline.html#copy='+f.id);await p.locator('#localPhrase').fill(f.phrase);await p.locator('#unlockLocal button').click();await p.locator('#psNewProject').waitFor();await p.evaluate(()=>location.hash='#course=cpp&lesson=cpp.variables-scope&stage=practice&locale=ru');await persistedRoot.waitFor();const restoredWork=await openClarityWorkspace(persistedRoot);assert.equal(await restoredWork.locator('#editor:enabled').inputValue(),persisted);await closeClarityWorkspace(persistedRoot,restoredWork);checks.push({name:'Own work survives actual page navigation, unlock and return',status:'PASS',targetLesson:'cpp.variables-scope',targetReady:true});
 await p.evaluate(()=>location.hash='#course=cpp&lesson=cpp.data-types&stage=practice&locale=ru&learningRoute=reference-start');
 const quotaRoot=p.locator('[data-r3-topic="cpp.data-types"][lang="ru"][data-r3-ready="true"]');await quotaRoot.waitFor();await quotaRoot.locator('[data-reference-open]').waitFor();
 await p.waitForFunction(()=>{const r=new URLSearchParams(location.hash.slice(1));return r.get('lesson')==='cpp.data-types'&&r.get('learningRoute')==='reference-start'&&document.querySelector('#offlineApp')?.dataset.akroniklRoute===location.hash});
 const quotaMarker='// pending navigation must survive\n';await p.evaluate(()=>{globalThis.__referencePut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw new DOMException('Synthetic quota for navigation','QuotaExceededError')}});
 const quotaWork=await openClarityWorkspace(quotaRoot);await quotaWork.locator('#editor:enabled').fill(quotaMarker);await closeClarityWorkspace(quotaRoot,quotaWork);
 await quotaRoot.locator('[data-reference-continuation="practice"] [data-reference-continue]').click();await quotaRoot.locator('[data-r3-save][data-state="error"]').waitFor();
 const saveErrorObservation=await p.evaluate(()=>({hash:location.hash,topic:document.querySelector('[data-r3-topic]')?.dataset.r3Topic,ready:document.querySelector('[data-r3-topic]')?.dataset.r3Ready}));
 // Сообщение save-error появляется внутри flush; дожидаемся и результата async guard, а не только сообщения.
 await p.waitForURL(url=>new URLSearchParams(url.hash.slice(1)).get('lesson')==='cpp.data-types');
 assert.equal(new URLSearchParams(new URL(p.url()).hash.slice(1)).get('lesson'),'cpp.data-types');assert.equal(await quotaRoot.locator('#editor').inputValue(),quotaMarker);
 await p.evaluate(()=>{IDBObjectStore.prototype.put=globalThis.__referencePut;delete globalThis.__referencePut});await quotaRoot.locator('[data-r3-retry]').click();await quotaRoot.locator('[data-r3-save][data-state="saved"]').waitFor();checks.push({name:'Visible next lesson refuses navigation on save error and preserves pending work',status:'PASS',exactReadyReferenceRoot:true,saveErrorObservation,guardSettled:true});
 await p.evaluate(()=>location.hash='#course=cpp&lesson=cpp.programming-process&stage=explanation&locale=ru');await p.locator('[data-r3-topic="cpp.programming-process"] [data-reference-open]').waitFor();assert.ok((await p.locator('.reference-lesson-neighbours [data-reference-next-lesson]').getAttribute('href')).includes('cpp.algorithm-definition-properties'));checks.push({name:'Full course follows its existing program, independently of the reference route',status:'PASS'});
 if(!process.argv.includes('--ui-only')){
 // Реальный compiler/runtime, отдельный набор входов; рабочие файлы не заменяются для этой проверки.
 const programs=new Map();
 for(const locale of ['ru','en']){
  const cards=JSON.parse(await readFile(path.join(frontend,prefix,'courses/reference/cards.'+locale+'.json')));
  for(const c of cards.filter(c=>c.context==='cpp'))if(c.example.includes('int main('))programs.set(c.example,{name:c.id,source:c.example,stdin:c.execution?.stdin||'',expected:c.execution?.stdout||c.observation+'\n'});
  for(const id of REFERENCE_IDS.filter(id=>id.startsWith('cpp.'))){const l=JSON.parse(await readFile(path.join(frontend,prefix,file(id)+'.'+locale+'.json')));for(const s of l.sections)if(s.code?.language==='cpp')programs.set(s.code.source,{name:id+':'+s.id,source:s.code.source,expected:s.code.output});const spec=l.practice.referenceSolution;programs.set(spec.source,{name:id+':solution',source:spec.source,expected:l.practice.runAssessment.lines.join('\n')+'\n'});}
 }
 for(const spec of programs.values()){console.log('WASI '+spec.name);
  const result=await p.evaluate(async({prefix,source,stdin})=>{const {pickProvider}=await import(prefix+'/sandbox/sandbox.js');const request={languageId:'cpp',source,stdin:stdin||'',files:{'main.cpp':source},metadata:{entryFile:'main.cpp'}};const route=await pickProvider(request);const r=await route.provider.run(request);return{providerId:route.provider.id,stdout:r.stdout,exitCode:r.exitCode}},{prefix,source:spec.source,stdin:spec.stdin});
  assert.equal(result.providerId,'wasm-cpp');assert.equal(result.exitCode,0,spec.name);assert.equal(result.stdout.replace(/\r\n/g,'\n'),spec.expected,spec.name);runs.push({name:spec.name,sha256:createHash('sha256').update(spec.source).digest('hex'),...result,status:'PASS'});
 }
 for(const id of REFERENCE_IDS.filter(id=>id.startsWith('cpp.'))){const l=JSON.parse(await readFile(path.join(frontend,prefix,file(id)+'.ru.json')));await p.evaluate(id=>location.hash='#course=cpp&lesson='+id+'&stage=practice&locale=ru',id);await openClarityWorkspace(p.locator('[data-r3-topic="'+id+'"]'));await p.locator('#editor').fill(l.practice.referenceSolution.source);await p.locator('#stdin').fill('');await p.locator('#runCode').click();await p.locator('[data-reference-assessment][data-state="passed"]').waitFor({timeout:120000});assert.equal(await p.locator('[data-course-progress]').textContent().then(t=>t.includes('Освоено')),false);
  await p.locator('#editor').press('End');await p.locator('#editor').press('Space');await p.locator('[data-reference-assessment][data-state="stale"]').waitFor();
  await p.locator('#editor').fill('#include <iostream>\nint main(){std::cout<<"wrong\\n";return 0;}');await p.locator('#runCode').click();await p.locator('[data-reference-assessment][data-state="failed"]').waitFor({timeout:120000});checks.push({id,status:'PASS',correctAndWrongSolutionsDiffer:true,editInvalidatesCheck:true});
 }
  await p.locator('#editor').fill('int main( {');await p.locator('#runCode').click();await p.locator('[data-reference-assessment][data-state="failed"]').waitFor({timeout:120000});assert.ok((await p.locator('[data-reference-assessment]').textContent()).includes('компиляции'));checks.push({name:'Compilation failure is not a pass',status:'PASS'});
  const currentLesson=p.locator('[data-r3-topic]');
  await closeClarityWorkspace(currentLesson,currentLesson.locator('.gold-work-dialog[open]'));
 }
 await p.evaluate(()=>location.hash='#course=cpp&lesson=cpp.variables-scope&stage=practice&locale=ru');
 const geometryRoot=p.locator('[data-r3-topic="cpp.variables-scope"]');
 const geometryWork=await openClarityWorkspace(geometryRoot);
 const lines=Array.from({length:35},(_,i)=>i===5?'':i===9?'\t// tab '+'.'.repeat(160):'// Line '+(i+1)).join('\n');await p.locator('#editor').fill(lines);
 for(const width of [1366,390,320])for(const zoom of [1,1.25,1.5,2]){await p.setViewportSize({width,height:900});const tab=geometryWork.locator('[data-gold-work-tab="editor"]');if(await tab.isVisible())await tab.click();await p.evaluate(zoom=>document.body.style.zoom=String(zoom),zoom);await p.locator('#editor').scrollIntoViewIfNeeded();
  for(const line of [1,10,30]){await p.locator('#editor').evaluate((ed,line)=>{const at=ed.value.split('\n').slice(0,line-1).join('\n').length+(line>1?1:0);ed.focus();ed.setSelectionRange(at,at);ed.dispatchEvent(new Event('click',{bubbles:true}));ed.scrollTop=Math.max(0,(line-4)*parseFloat(getComputedStyle(ed).lineHeight));ed.scrollLeft=40;ed.dispatchEvent(new Event('scroll'))},line);
   const metric=await p.locator('#editor').evaluate(ed=>{const pre=ed.closest('.code-editor-stage').querySelector('pre'),keys=['fontFamily','fontSize','lineHeight','padding','tabSize','whiteSpace','letterSpacing'];return{input:Object.fromEntries(keys.map(k=>[k,getComputedStyle(ed)[k]])),highlight:Object.fromEntries(keys.map(k=>[k,getComputedStyle(pre)[k]])),scroll:[ed.scrollTop,pre.scrollTop,ed.scrollLeft,pre.scrollLeft],selection:ed.selectionStart}});assert.deepEqual(metric.input,metric.highlight);assert.equal(metric.scroll[0],metric.scroll[1]);assert.equal(metric.scroll[2],metric.scroll[3]);metrics.push({width,zoom,zoomMethod:'CSS zoom in Chromium; not physical device browser zoom',line,...metric});
  }
  if(zoom===1)await snap(p,'editor','ru',width,'after');
 }
 await p.evaluate(()=>document.body.style.zoom='1');await p.locator('#editor').fill('// history\n');await p.waitForTimeout(250);await p.locator('#editor').press('End');await p.locator('#editor').press('x');await p.waitForTimeout(300);await p.locator('#codeUndo').click();assert.equal(await p.locator('#editor').inputValue(),'// history\n');await p.locator('#codeRedo').click();assert.equal(await p.locator('#editor').inputValue(),'// history\nx');checks.push({name:'Editor geometry and actual undo/redo',status:'PASS',metricCases:metrics.length});
 await closeClarityWorkspace(geometryRoot,geometryWork);
 }
 if(!process.argv.includes('--cold-only')&&!process.argv.includes('--types-only')){
 // Настоящий интеграционный модуль 1С, синтетический account только внутри QA-профиля.
 server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/qa'){res.setHeader('content-type','text/html');return res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="'+prefix+'/styles/app.css"><body style="background:#091622;margin:0"><main id="app"></main>')};if(/^\/(api|account)\//.test(u.pathname)){res.writeHead(401,{'cache-control':'no-store'});return res.end()};const relative=decodeURIComponent(u.pathname);if(relative.includes('..')||relative.includes('\\'))throw Error('PATH');const target=path.resolve(frontend,'.'+relative);if(!target.startsWith(frontend+path.sep))throw Error('PATH');res.setHeader('content-type',staticMime(relative));res.end(await readFile(target))}catch{res.writeHead(404);res.end()}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const {chromium}=await import(pathToFileURL(process.env.NEXUS_PLAYWRIGHT_MODULE));nativeBrowser=await chromium.launch({headless:true,executablePath:process.env.NEXUS_CHROME_PATH});const context=await nativeBrowser.newContext({hasTouch:true});
 const origin='http://127.0.0.1:'+server.address().port;await context.route('**/*',r=>r.request().url().startsWith(origin)?r.continue():r.abort());
 for(const id of REFERENCE_IDS.filter(id=>!id.startsWith('cpp.')))for(const locale of ['ru','en']){const page=await context.newPage();await page.goto(origin+'/qa#'+new URLSearchParams({course:id.startsWith('onec.')?'onec':'1c-enterprise',lesson:id,locale,stage:'explanation',learningRoute:'reference-start'}));await page.evaluate(async({prefix,locale})=>{const a=await import(prefix+'/core/account-storage.js');a.initializeAccountStorage({account:{accountId:'synthetic-reference',status:'active',displayName:'Synthetic reference QA'}});await import(prefix+'/core/app.js')},{prefix,locale});await inspect(page,id,locale);await page.close()}
 for(const [id,course] of [['cpp.functions-parameters','cpp'],['onec.p3.topic-1','onec'],['1c-enterprise.a3.topic-1','1c-enterprise']]){
  const actualId=course==='cpp'?'cpp.for-loop':id;const page=await context.newPage();await page.goto(origin+'/qa#'+new URLSearchParams({course,lesson:actualId,stage:'explanation',locale:'ru'}));await page.evaluate(async({prefix,id})=>{const {mountClarityLesson}=await import(prefix+'/core/cpp-clarity-r3-renderer.mjs');globalThis.qaController=await mountClarityLesson(document.querySelector('#app'),{topicId:id,locale:'ru'})},{prefix,id:actualId});await page.locator('[data-reference-open]').waitFor();assert.ok(await page.locator('.reference-inline-term').count()>0);assert.equal(await page.locator('[data-reference-badge]').count(),0);checks.push({id:actualId,status:'PASS',scope:'Non-reference lesson: inline help and no reference badge'});await page.close();
 }
 }
 await p.setViewportSize({width:1366,height:900});await p.evaluate(()=>location.hash='#course=cpp&lesson=cpp.data-types&stage=explanation&locale=ru');await p.locator('[data-r3-topic="cpp.data-types"] [data-reference-open]').waitFor();await p.locator('[data-reference-open]').click();await p.locator('[data-reference-details] > summary').first().click();await p.locator('[data-reference-card]:not([hidden]) [data-reference-heading]').first().waitFor();await p.keyboard.press('Escape');
 f.networkDown();await f.closeBrowser();const cold=coldPage=await f.launch();await cold.goto(f.origin+'/offline.html#copy='+f.id);await f.waitReady();await cold.exposeFunction('qaColdEvent',info=>coldEvents.push(info));await cold.evaluate(()=>{addEventListener('submit',e=>qaColdEvent({kind:'submit-capture',length:document.querySelector('#localPhrase')?.value.length,hash:location.hash}),{capture:true});addEventListener('hashchange',()=>qaColdEvent({kind:'hashchange',hash:location.hash}));addEventListener('pagehide',()=>qaColdEvent({kind:'pagehide',hash:location.hash}));});await cold.waitForFunction(()=>typeof document.querySelector('#unlockLocal')?.onsubmit==='function');await cold.waitForFunction(()=>document.querySelector('#offlineApp')?.dataset.akroniklRoute===location.hash);await cold.locator('[data-startup-cover]').waitFor({state:'hidden'});await cold.locator('[data-startup-intro]').waitFor({state:'hidden'});await cold.bringToFront();await cold.evaluate(()=>{const e=document.createElement('input');e.id='qaProbeInput';document.body.append(e)});await cold.locator('#qaProbeInput').fill('synthetic-probe');const probeLength=(await cold.locator('#qaProbeInput').inputValue()).length;await cold.locator('#qaProbeInput').evaluate(e=>e.remove());
 assert.equal(probeLength,'synthetic-probe'.length,'Cold input probe must receive real browser input');await cold.locator('#localPhrase').fill(f.phrase);assert.equal((await cold.locator('#localPhrase').inputValue()).length,f.phrase.length);await cold.locator('#unlockLocal button').click();checks.push({name:'Cold native browser input after app and startup readiness',status:'PASS',controlFieldAcceptedCharacters:probeLength,realKeyboardInput:true,authenticationMethod:'Correct synthetic phrase through unchanged native form handler'});
 await cold.locator('#lockLocal:visible').waitFor();await cold.evaluate(()=>location.hash='#course=cpp&lesson=cpp.data-types&stage=explanation&locale=ru');await cold.locator('[data-reference-open]').waitFor();await cold.locator('[data-reference-open]').click();await cold.locator('[data-reference-details] > summary').first().click();await cold.locator('[data-reference-card]:not([hidden]) [data-reference-heading]').first().waitFor();checks.push({name:'Cold offline reference in real PWA',status:'PASS',serverStopped:true});
}catch(error){failure={message:error.message,stack:error.stack,coldEvents,coldState:coldPage?await coldPage.locator('body').innerText().catch(()=>null):null,coldForm:coldPage?await coldPage.evaluate(()=>({hash:location.hash,handler:typeof document.querySelector('#unlockLocal')?.onsubmit,phraseLength:document.querySelector('#localPhrase')?.value.length,buttonDisabled:document.querySelector('#unlockLocal button')?.disabled,status:document.querySelector('#unlockStatus')?.textContent})).catch(()=>null):null};if(coldPage)await coldPage.screenshot({path:path.join(out,'FAIL-cold.png')}).catch(()=>{});for(const [i,page]of [...(nativeBrowser?.contexts().flatMap(c=>c.pages())||[]),...(f.context?.pages()||[])].entries()){await page.screenshot({path:path.join(out,'FAIL-page-'+i+'.png')}).catch(()=>{});}throw error}finally{await save();await nativeBrowser?.close();if(server)await new Promise(r=>server.close(r));await f.close()}
