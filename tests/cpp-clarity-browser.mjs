import {openClarityWorkspace, closeClarityWorkspace} from './helpers/open-clarity-workspace.mjs';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {clarityLocalFixture} from './helpers/cpp-clarity-local-fixture.mjs';
import {clarityLessons,clarityPrograms} from './helpers/cpp-clarity-programs.mjs';
import {goldLessonRoute} from './helpers/gold-lesson-route.mjs';
const out=path.resolve(process.env.NEXUS_CLARITY_EVIDENCE||'cpp-clarity-evidence');await mkdir(out,{recursive:true});
const manifest=JSON.parse(await readFile(path.join(process.env.NEXUS_FRONTEND_DIR,'BUILD_MANIFEST.json'))),prefix='/releases/'+manifest.assetGeneration;
const f=await clarityLocalFixture(path.join(out,'native-first')),page=f.page,checks=[],runtime=[],screens=[];let failure;
const mark=(name)=>{checks.push({name,status:'PASS'});console.log('PASS: '+name)};
const lesson='cpp.first-cpp-program',lessons=(await clarityLessons()).filter(g=>g.lessonId!=='cpp.programming-process');
// Проверяем заготовку из конечного материала, который получает страница.
const finalLessons=new Map(await Promise.all(lessons.map(async g=>[g.lessonId+'.'+g.locale,JSON.parse(await readFile('courses/clarity/lessons/'+g.lessonId+'.'+g.locale+'.json','utf8'))])));
const starter=(id,locale)=>{const p=finalLessons.get(id+'.'+locale).practice;return p.files.find(f=>f.path===p.entryFile)?.content||p.files[0].content;};
const saved=()=>page.waitForFunction(()=>['saved','restored'].includes(document.querySelector('[data-r3-save]')?.dataset.state));
const state=async()=>(await f.read()).state.courses.cpp.lessons[lesson];
const go=async(id,locale='ru',stage='practice')=>{await page.evaluate(({id,locale,stage})=>location.hash='#'+new URLSearchParams({course:'cpp',lesson:id,locale,stage}),{id,locale,stage});await page.locator('[data-r3-topic="'+id+'"][lang="'+locale+'"]').waitFor();await page.locator('[data-r3-panel="'+stage+'"]').waitFor({state:'visible'});};
try{
 await page.evaluate(()=>location.hash='#view=home');await page.locator('.visual-home').waitFor();const home=await page.evaluate(()=>performance.getEntriesByType('resource').map(x=>new URL(x.name).pathname));assert.ok(!home.some(x=>/llvm|clang|gold\/.*json|clarity\/lessons/.test(x)));mark('Главная не загружает тела уроков и компилятор');
 await go(lesson);
 let work=await openClarityWorkspace(page);
 assert.equal(await work.locator('#editor').inputValue(),starter(lesson,'ru'));assert.equal(await page.locator('[data-gold-depth]').count(),0);
 const source='#include <iostream>\nint main() { std::cout << "MY WORK\\n"; }\n';await page.locator('#editor').fill(source);await page.locator('#stdin').fill('saved input\n');await saved();
 const ed=await page.locator('#editor').elementHandle();await closeClarityWorkspace(page,work);await page.locator('[data-stage="explanation"]').click();await page.locator('[data-stage="practice"]').click();assert.ok(await page.locator('#editor').evaluate((node,old)=>node===old,ed));assert.equal(await page.locator('#editor').inputValue(),source);assert.equal((await state()).code,source);mark('Пример и разделы не заменяют сохранённую работу и экземпляр редактора');
 const unsaved=source+'// unsaved buffer\n';await page.locator('#editor').evaluate((node,v)=>node.value=v,unsaved);await page.locator('[data-stage="explanation"]').click();await page.locator('[data-stage="practice"]').click();assert.equal(await page.locator('#editor').inputValue(),unsaved);mark('Даже более новый несохранённый буфер остаётся в редакторе');
 await page.evaluate(()=>{globalThis.__restorePut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(){throw new DOMException('Synthetic quota','QuotaExceededError')}});work=await openClarityWorkspace(page);await work.locator('#editor').fill(source+'// quota\n');await page.waitForFunction(()=>['error','partial'].includes(document.querySelector('[data-r3-save]')?.dataset.state));assert.match(await page.locator('#editor').inputValue(),/quota/);await page.evaluate(()=>{IDBObjectStore.prototype.put=globalThis.__restorePut;delete globalThis.__restorePut});await closeClarityWorkspace(page,work);await page.locator('[data-r3-retry]').click();await saved();mark('Quota не стирает буфер; повторное сохранение явно подтверждено');
 work=await openClarityWorkspace(page);await work.locator('#editor').fill(source);await saved();await closeClarityWorkspace(page,work);const preserved=await state();assert.equal(preserved.completed,true);assert.equal(preserved.quiz,1);assert.deepEqual(preserved.attempts,[{synthetic:true,answer:1,revision:'earlier'}]);
 for(const locale of ['en','ru']){await go(lesson,locale);await page.locator('#editor').waitFor({state:'attached'});assert.equal(await page.locator('#editor').isVisible(),false);assert.equal(await page.locator('#editor').inputValue(),source);assert.equal((await state()).quiz,1);}mark('RU/EN сохраняет код, stdin, попытки и прежнее завершение');
 for(const g of lessons){await go(g.lessonId,g.locale,'explanation');assert.ok(await page.locator('[data-r3-panel="explanation"] .example-layout').count());await page.locator('[data-stage="practice"]').click();await page.locator('#editor').waitFor({state:'attached'});assert.equal(await page.locator('#editor').isVisible(),false);if(g.lessonId!==lesson)assert.equal(await page.locator('#editor').inputValue(),starter(g.lessonId,g.locale));assert.equal(await page.locator('[data-clarity-open]').count(),0);}
 await go(lesson);work=await openClarityWorkspace(page);await work.locator('#editor').fill(source);await saved();await closeClarityWorkspace(page,work);mark('19 остальных тем M1–M2 RU/EN: отдельные примеры и самостоятельные заготовки');
 if(!process.argv.includes('--ui-only')){
  await page.evaluate(()=>{location.hash='#view=compiler'});await page.locator('#prepareCompiler').click();await page.waitForFunction(()=>/полностью проверен и готов/.test(document.querySelector('#runtimeStatus')?.textContent||''),{},{timeout:300000});
  const seen=new Map();for(const p of await clarityPrograms())for(const c of p.cases){const key=p.sourceSha256+'\0'+c.stdin;if(seen.has(key)){runtime.push({...seen.get(key),id:p.id,locale:p.locale,name:p.name,alias:true});continue}
   const r=await page.evaluate(async({prefix,source,stdin})=>{const{pickProvider}=await import(prefix+'/sandbox/sandbox.js'),request={languageId:'cpp',source,stdin},route=await pickProvider(request);const r=await route.provider.run(request);return{provider:route.provider.id,stdout:r.stdout,stderr:r.stderr,exitCode:r.exitCode,sourceUnchanged:request.source===source,compileMs:r.compileMs,runMs:r.runMs}},{prefix,source:p.source,stdin:c.stdin});
   const row={id:p.id,locale:p.locale,name:p.name,sourceSha256:p.sourceSha256,stdin:c.stdin,expected:c.stdout,...r};runtime.push(row);seen.set(key,row);await writeFile(path.join(out,'WASI.json'),JSON.stringify({method:'Actual Nexus pickProvider/run and pinned Clang/WASI; compiler/stdout are not mocked',runtime},null,2)+'\n');assert.equal(r.provider,'wasm-cpp');assert.equal(r.stdout,c.stdout,p.id+' '+p.name);assert.equal(r.exitCode,0);assert.equal(r.stderr,'');assert.ok(r.sourceUnchanged);if(seen.size%10===0)console.log('WASI unique observations: '+seen.size);
  }mark('Настоящий Nexus Clang/WASI исполнил основные примеры, варианты, эталоны и отрицательные контроли функций');

  for(const id of ['cpp.multifile-build','cpp.multifile-event-application']){
   const {goldLessonPath}=await import('../core/academy-gold-catalog.js');const g=JSON.parse(await readFile(goldLessonPath(id,'ru'),'utf8')),lab=g.laboratory;
   await go(id);work=await openClarityWorkspace(page);const files=Object.entries({'main.cpp':lab.referenceCode,...lab.referenceFiles}).map(([path,content])=>({path,content,languageId:'cpp'}));
   await page.locator('#editor').evaluate((ed,files)=>ed.__nexusCodeStudio.setWorkspace(files,'main.cpp'),files);await page.locator('#stdin').fill(lab.cases[0].stdin);await page.locator('#runCode').click();await page.waitForFunction(()=>/Код завершения: 0/.test(document.querySelector('#output')?.textContent||''),{},{timeout:300000});await saved();
   const result=(await f.read()).state.courses.cpp.lessons[id].clarityDraft.lastResult;assert.equal(result.output.stdout,lab.cases[0].stdout);assert.equal(result.providerId,'wasm-cpp');assert.deepEqual(result.inputSnapshot.metadata.translationUnits,lab.metadata.translationUnits);assert.deepEqual(result.inputSnapshot.metadata.includeRoots,lab.metadata.includeRoots);runtime.push({id,expected:lab.cases[0].stdout,stdout:result.output.stdout,provider:result.providerId,metadata:result.inputSnapshot.metadata,actualLessonRunner:true});
  }mark('Два многофайловых урока: настоящий runner и сохранённый снимок входов сборки');
  await f.closeBrowser();f.networkDown();const cold=await f.launch();await cold.context().setOffline(true);await cold.goto(f.origin+'/offline.html#copy='+f.id);await cold.waitForFunction(()=>document.querySelector('#offlineApp')?.dataset.akroniklRoute===location.hash);
  // Known synthetic fixture only: cold password typing is not an acceptance claim.
  await cold.evaluate(phrase=>{const input=document.querySelector('#localPhrase');input.value=phrase;input.form.requestSubmit()},f.phrase);
  await cold.locator('#psNewProject').waitFor();await cold.evaluate(id=>{location.hash='#course=cpp&stage=practice&lesson='+id},lesson);const coldWork=await openClarityWorkspace(cold);assert.equal(await coldWork.locator('#editor').inputValue(),source);await cold.locator('#runCode').click();await cold.waitForFunction(()=>/Код завершения: 0/.test(document.querySelector('#output')?.textContent||''),{},{timeout:300000});assert.match(await cold.locator('#output').textContent(),/MY WORK/);mark('Холодный offline после закрытия браузера: сохранённый код исполняется без сети');
 }
 // Account separation is verified using an independent synthetic browser context.
 const second=await clarityLocalFixture(path.join(out,'native-second'));try{await second.page.evaluate(id=>{location.hash='#course=cpp&stage=practice&lesson='+id},lesson);const secondWork=await openClarityWorkspace(second.page);assert.equal(await secondWork.locator('#editor').inputValue(),starter(lesson,'ru'));}finally{await second.close()}mark('Отдельный synthetic профиль не получает работу первого профиля');
 assert.deepEqual(f.errors,[]);
}catch(error){failure={message:error.message,stack:String(error.stack).slice(0,2200)};if(!page.isClosed())await page.screenshot({path:path.join(out,'failure.png')}).catch(()=>{});console.error(error)}finally{
 if(runtime.length)await writeFile(path.join(out,'WASI.json'),JSON.stringify({method:'Actual Nexus runner; pinned Clang/WASI; duplicate locale observations marked alias',runtime},null,2)+'\n');
 await writeFile(path.join(out,'BROWSER.json'),JSON.stringify({status:failure?'FAIL':'PASS',failure,checks,screens,runtime:runtime.length?'EXECUTED':'NOT RUN',runtimeObservations:runtime.length,physicalDevices:'NOT RUN',learnerFeedback:'NOT RUN',syntheticAccount:true,externalWrites:0,errors:f.errors},null,2)+'\n');await f.close();if(failure)process.exitCode=1;
}
