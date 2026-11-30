import assert from 'node:assert/strict';import fs from 'node:fs/promises';import http from 'node:http';import path from 'node:path';import{fileURLToPath,pathToFileURL}from'node:url';import{goOnec,launchOnecBrowser}from'./onec-browser-engine.mjs';
import {staticMime} from '../pwa/static-mime.js';
const root=path.resolve(fileURLToPath(new URL('../',import.meta.url))),out=path.resolve(process.env.ONEC_EVIDENCE||'onec-gold-parity');await fs.mkdir(out,{recursive:true});
const fixture=`<!doctype html><html lang="ru"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/styles/app.css"></head><body><main id="app"></main><script type="module">import{initializeAccountStorage}from'/core/account-storage.js';initializeAccountStorage({accountId:'synthetic-style-only',status:'active'});const{loadPrefs,savePrefs}=await import('/core/storage.js');const locale=new URLSearchParams(location.search).get('locale')||'ru';savePrefs({...loadPrefs(),uiLocale:locale,courseLocale:locale});await import('/core/app.js');</script></body></html>`;
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://fixture');if(u.pathname==='/__gold_style'){res.setHeader('content-type','text/html; charset=utf-8');return res.end(fixture);}const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!file.startsWith(root+path.sep))throw Error('PATH');res.setHeader('content-type',staticMime(file));res.end(await fs.readFile(file));}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,pw=await import(pathToFileURL(process.env.NEXUS_PLAYWRIGHT_MODULE)),browser=await launchOnecBrowser(pw),checks=[],errors=[];
const fields=['fontFamily','fontSize','fontWeight','lineHeight','color','backgroundImage','backgroundColor','borderRadius','borderColor','paddingTop','paddingRight','paddingBottom','paddingLeft','gap','gridTemplateColumns'];
async function style(locator,keys=fields){return locator.evaluate((n,keys)=>Object.fromEntries(keys.map(k=>[k,getComputedStyle(n)[k]])),keys);}
const courses=[['onec','onec.p2.topic-1','open-module'],['1c-enterprise','1c-enterprise.a2.topic-2','new-card']];

async function academyLesson(page,course,topic,locale){
 const hash=new URLSearchParams({course,lesson:topic,locale,stage:'explanation'});
 await page.goto(origin+'/__gold_style?locale='+locale+'#'+hash);
 const lesson=page.locator('[data-r3-topic="'+topic+'"][data-r3-ready="true"][lang="'+locale+'"]');
 await lesson.locator('[data-r3-panel="explanation"]:visible').waitFor();
 return lesson;
}

async function referenceStyles(page,lesson,screenshot){
 const opener=lesson.locator('.academy-reference-actions [data-reference-open]');
 await opener.click();
 const drawer=lesson.locator('.reference-dialog[open]');
 await drawer.locator('[data-reference-card]').first().waitFor();
 const observed={drawer:await style(drawer),search:await style(drawer.locator('#termSearch')),
  term:await style(drawer.locator('.drawer-term').first()),code:await style(drawer.locator('.drawer-term code').first()),
  paragraph:await style(drawer.locator('.drawer-term p').first()),close:await style(drawer.locator('#closeTerms'))};
 await page.screenshot({path:path.join(out,screenshot)});
 await page.keyboard.press('Escape');
 await drawer.waitFor({state:'hidden'});
 assert.ok(await opener.evaluate(node=>node.getRootNode().activeElement===node));
 return observed;
}

async function lessonStyles(lesson){
 const panel=lesson.locator('[data-r3-panel="explanation"]');
 return {theory:await style(panel.locator('.lesson-section').first(),['paddingTop','paddingBottom','gap','fontFamily']),
  counter:await style(panel.locator('.section-index').first()),
  example:await style(panel.locator('.example-layout').first(),fields.filter(key=>key!=='gridTemplateColumns'))};
}

async function verifyStandaloneGuide(page,context,course,topic,locale,step){
 const route=new URLSearchParams({course,lesson:topic,locale,section:'step-'+step});
 await goOnec(page,origin+'/courses/onec-education/index.html#'+route);
 const guideLink=page.locator('#lab > a').filter({hasText:/Инструкция|instructions/i});
 const nativeGuide=await guideLink.getAttribute('href');
 assert.ok(new URL(nativeGuide,page.url()).pathname.endsWith('/courses/onec-education/native/BEGINNER_'+locale.toUpperCase()+'.md'));
 assert.equal((await context.request.get(new URL(nativeGuide,page.url()).href)).status(),200);
 assert.equal(await page.locator('[data-onec-select-step="'+step+'"]').getAttribute('aria-pressed'),'true');
}

async function verifyAcademyTutor(page,lesson,topic){
 await lesson.locator('[data-stage="practice"]').click();
 await lesson.locator('[data-r3-panel="practice"]:visible').waitFor();
 await lesson.locator('[data-academy-menu-toggle]').click();
 await lesson.locator('[data-academy-menu-item="assistant"]').click();
 const panel=page.locator('[data-akronikl-panel]'),input=panel.locator('[data-akronikl-message]');
 await input.fill('Как выполнить практику этого урока?');
 await input.press('Enter');
 const answer=panel.locator('[data-ak-onec-answer]');
 await answer.waitFor();
 const target=answer.locator('[data-ak-onec-lesson]');
 assert.equal(await target.count(),1);
 assert.equal(await target.getAttribute('data-ak-onec-lesson'),topic);
 await answer.locator('.ak-sources > summary').click();
 await target.click();
 await page.waitForFunction(expected=>{
  const route=new URLSearchParams(location.hash.slice(1));
  return route.get('lesson')===expected&&route.get('section')==='practice';
 },topic);
 await lesson.locator('[data-stage="practice"][aria-current="step"]').waitFor();
}

try{
 for(const width of [1366,390])for(const locale of ['ru','en']){
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),page=await context.newPage();
  page.on('pageerror',error=>errors.push(error.message));
  await context.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort());
  const cpp=await academyLesson(page,'cpp','cpp.programming-process',locale);
  const expected=await referenceStyles(page,cpp,'CPP_REFERENCE_'+locale+'_'+width+'.png'),cppGold=await lessonStyles(cpp);
  for(const [course,topic,step] of courses){
   await verifyStandaloneGuide(page,context,course,topic,locale,step);
   const lesson=await academyLesson(page,course,topic,locale),suffix=course+'_'+locale+'_'+width;
   const actual=await referenceStyles(page,lesson,'ONEC_REFERENCE_'+suffix+'.png');
   const gold=await lessonStyles(lesson);
   await fs.writeFile(path.join(out,'STYLE_'+suffix+'.json'),JSON.stringify({expected,actual,cppGold,gold},null,2));
   assert.deepEqual(actual,expected,suffix+': справочник отличается от C++ Gold');
   assert.deepEqual(gold,cppGold,suffix+': учебные компоненты отличаются от C++ Gold');
   await lesson.locator('.lesson-section').first().scrollIntoViewIfNeeded();
   await page.screenshot({path:path.join(out,'ONEC_THEORY_'+suffix+'.png')});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   if(width===1366&&locale==='ru')await verifyAcademyTutor(page,lesson,topic);
   checks.push({course,locale,width,status:'PASS',realCppPageReference:true,sharedMarkupAndBinder:true,
    computedStyleParity:true,standaloneGuideAndExactStep:true,physicalDevice:false});
  }
  await context.close();
 }
 assert.deepEqual(errors,[]);
 await fs.writeFile(path.join(out,'GOLD_PARITY_RESULT.json'),JSON.stringify({status:'AUTOMATED PASS',checks,errors,productionChanged:false},null,2)+'\n');
 console.log('PASS '+checks.length+': C++ Gold и 1С, стили, штатная инструкция, точный шаг и контекст Akronikl.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
