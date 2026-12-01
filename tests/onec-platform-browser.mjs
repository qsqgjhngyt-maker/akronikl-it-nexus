import assert from'node:assert/strict';import fs from'node:fs/promises';import path from'node:path';import http from'node:http';import{fileURLToPath,pathToFileURL}from'node:url';
import{launchOnecBrowser,ONEC_BROWSER_ENGINE}from'./onec-browser-engine.mjs';
import{openClarityWorkspace,closeClarityWorkspace}from'./helpers/open-clarity-workspace.mjs';
import { onecCIContext } from '../tools/onec-ci-context.mjs';
import{BLOG_DRAFTS}from'../core/blog-seeds.js';
import{releaseNumber}from'../core/shell-presentation.js';
const root=path.resolve(fileURLToPath(new URL('../',import.meta.url))),out=path.resolve(process.env.ONEC_EVIDENCE||'onec-browser-evidence');await fs.mkdir(out,{recursive:true});
const modern=onecCIContext().mode!=='historical';
const pw=await import(process.env.NEXUS_PLAYWRIGHT_MODULE?pathToFileURL(process.env.NEXUS_PLAYWRIGHT_MODULE).href:'playwright');
// Local-only synthetic verified DTO. No production Identity origin, cookie or API.
const fixture=`<!doctype html><html lang="ru"><head><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/styles/app.css"></head><body><main id="app"></main><script type="module">
import{initializeAccountStorage,lockAccountStorage,accountStoragePrefix}from'/core/account-storage.js';
const id=new URLSearchParams(location.search).get('account')||'synthetic-platform-a';initializeAccountStorage({accountId:id,status:'active'});window.qa={lock:lockAccountStorage,prefix:accountStoragePrefix(id)};
await import('/core/app.js');</script></body></html>`;
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://test');if(u.pathname==='/api/v2/content/feed'){const p=BLOG_DRAFTS.find(p=>p.slug==='dva-kursa-1c-v-nexus');res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'});res.end(JSON.stringify({home:{},posts:u.searchParams.has('slug')?[p]:[{slug:p.slug,title:p.title,summary:p.summary}]}));return;}if(u.pathname==='/__onec_platform'){res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(fixture);return;}const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!file.startsWith(root+path.sep))throw Error('PATH');const body=await fs.readFile(file);res.writeHead(200,{'content-type':/\.(mjs|js)$/.test(file)?'text/javascript':file.endsWith('.css')?'text/css':file.endsWith('.json')?'application/json':file.endsWith('.svg')?'image/svg+xml':file.endsWith('.webp')?'image/webp':file.endsWith('.png')?'image/png':'text/plain; charset=utf-8'});res.end(body);}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port,browser=await launchOnecBrowser(pw),checks=[],errors=[],external=[];const record=async(name,fn)=>{await fn();checks.push({name,status:'PASS'});console.log('PASS S7 '+name)};
try{
 const context=await browser.newContext({viewport:{width:1366,height:900},acceptDownloads:true}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));await context.route('**/*',route=>{if(!route.request().url().startsWith(origin)){external.push(route.request().url().split('?')[0]);return route.abort();}return route.continue();});
 const legacyRoute=async(hash,selector)=>{await page.goto(origin+'/__onec_platform'+hash);const params=new URLSearchParams(hash.slice(1));if(params.has('course'))await page.waitForFunction(expected=>{const root=document.querySelector('[data-onec-platform-mount]')?.shadowRoot;if(!root)return false;const current=root.querySelector('[data-course-id]');if(current?.dataset.courseId!==expected.course)return false;const lesson=root.querySelector('[data-lesson]'),final=root.querySelector('[data-final-assessment]');return expected.lesson?lesson?.dataset.lesson===expected.lesson:expected.final?final?.dataset.finalAssessment===expected.course&&!!final.querySelector('[data-final-form]'):!lesson&&!final;},{course:params.get('course'),lesson:params.get('lesson'),final:params.get('assessment')==='final'});await page.locator(selector).waitFor();};
 const currentLesson=(topic,locale)=>page.locator(`[data-onec-platform-mount] [data-r3-topic="${topic}"][data-r3-ready="true"][lang="${locale}"]`);
 const route=async(hash,selector)=>{
  const params=new URLSearchParams(hash.slice(1)),topic=params.get('lesson');
  if(!modern||!topic)return legacyRoute(hash,selector);
  await page.goto(origin+'/__onec_platform'+hash);
  const lesson=currentLesson(topic,params.get('locale')||'ru');
  await lesson.locator(`[data-r3-panel="${params.get('stage')||'explanation'}"]:visible`).waitFor();
  if(selector)await lesson.locator(selector).waitFor();
  return lesson;
 };
 await record('Общая Академия открывает оба канонических курса',async()=>{await route('#view=academy','[href="#course=onec"]');assert.ok(await page.locator('[href="#course=1c-enterprise"]').count());await page.locator('[href="#course=onec"]').first().click();await page.locator('[data-onec-platform-mount] [data-progress]').waitFor();assert.equal(await page.locator('[data-progress]').innerText(),'0/52');assert.equal(await page.locator('[data-onec-platform-mount]').count(),1);});

 await record('Справочник и синтаксис в обоих курсах 1С доступны рядом с помощником',async()=>{
  for(const [course,lesson] of [['onec','onec.p2.topic-1'],['1c-enterprise','1c-enterprise.a2.topic-1']]){
   for(const width of [1366,390,320]){
    await page.setViewportSize({width,height:900});
    await route('#'+new URLSearchParams({course,lesson,stage:'explanation',locale:'ru'}),'[data-reference-open]');
    const help=page.locator('[data-reference-open]'),syntax=page.locator('[data-reference-editor-help]'),drawer=page.locator('.reference-dialog');
    const originalURL=page.url();
    for(const trigger of [help,syntax]){
     assert.ok(await trigger.evaluate(button=>{
      const bounds=button.getBoundingClientRect(),x=bounds.x+bounds.width/2,y=bounds.y+bounds.height/2;
      const scope=button.getRootNode(),presence=document.querySelector('[data-akronikl-presence]')?.getBoundingClientRect();
       const separate=!presence?.height||bounds.bottom<=presence.top||bounds.right<=presence.left||
        (button.closest('[data-r3-ready]')&&(bounds.top>=presence.bottom||bounds.left>=presence.right));
       return getComputedStyle(button.parentElement).position==='fixed'&&bounds.height>=44&&bounds.left>=0&&
       bounds.right<=innerWidth&&bounds.bottom<=innerHeight&&button.contains(scope.elementFromPoint(x,y))&&
        separate;
     }),course+' '+width+' плавающие кнопки не перекрыты');
    }
    await help.click();await drawer.locator('[data-reference-card]').first().waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await help.evaluate(button=>button.getRootNode().activeElement===button),true);
    await syntax.click();await drawer.locator('[data-reference-details][open] pre code').first().waitFor();
    await page.screenshot({path:path.join(out,'REFERENCE_'+course+'_'+width+'.png')});
    await page.keyboard.press('Escape');
    assert.equal(await syntax.evaluate(button=>button.getRootNode().activeElement===button),true);
    assert.equal(page.url(),originalURL);
   }
  }
  await page.setViewportSize({width:1366,height:900});
 });

 if(modern)await record('Контраст определений 1С в обеих темах, RU/EN и на узком экране',async()=>{
  const measurements=[];
  for(const [course,lesson] of [['onec','onec.p2.topic-1'],['1c-enterprise','1c-enterprise.a2.topic-2']]){
   for(const width of [1366,320])for(const locale of ['ru','en']){
    await page.setViewportSize({width,height:900});
    const lessonRoot=await route('#'+new URLSearchParams({course,lesson,stage:'explanation',locale}));
    await lessonRoot.locator('[data-reference-open]').click();
    const drawer=lessonRoot.locator('.reference-dialog[open]');
    await drawer.locator('.drawer-term:not([hidden]) > p').first().waitFor();
    const previous=await page.locator('html').getAttribute('data-nexus-theme');
    try {
     for(const theme of ['day','night']){
      await page.evaluate(theme=>{document.documentElement.dataset.nexusTheme=theme;},theme);
      const minimum=await drawer.evaluate(dialog=>{
       const luminance=color=>{
        const [red,green,blue]=color.match(/\d+(?:\.\d+)?/g).slice(0,3).map(value=>{
         const channel=Number(value)/255;
         return channel<=0.04045?channel/12.92:((channel+0.055)/1.055)**2.4;
        });
        return 0.2126*red+0.7152*green+0.0722*blue;
       };
       const background=luminance(getComputedStyle(dialog).backgroundColor);
       const copy=[...dialog.querySelectorAll('.drawer-term:not([hidden]) :is(p,span,small)')];
       if(!copy.length)throw Error('Определения не отображаются');
       return Math.min(...copy.map(element=>{
        const text=luminance(getComputedStyle(element).color);
        return (Math.max(text,background)+0.05)/(Math.min(text,background)+0.05);
       }));
      });
      assert.ok(minimum>=4.5,JSON.stringify({course,locale,width,theme,minimum}));
      measurements.push({course,locale,width,theme,minimum});
      if(theme==='day'&&width===320&&locale==='ru')await page.screenshot({path:path.join(out,'ONEC_CONTRAST_'+course+'.png')});
     }
    } finally {
     await page.evaluate(theme=>{if(theme)document.documentElement.dataset.nexusTheme=theme;else delete document.documentElement.dataset.nexusTheme;},previous);
    }
    await page.keyboard.press('Escape');
   }
  }
  await page.setViewportSize({width:1366,height:900});
  await fs.writeFile(path.join(out,'ONEC_CONTRAST.json'),JSON.stringify(measurements,null,2)+'\n');
 });

 await record('Главная показывает выпуск и ведёт в два отдельных курса 1С на RU/EN',async()=>{
  for(const locale of ['ru','en']){await page.evaluate(async locale=>{const {loadPrefs,savePrefs}=await import('/core/storage.js');savePrefs({...loadPrefs(),uiLocale:locale});},locale);await page.reload();await route('#view=home','[data-new-courses]');assert.equal(await page.locator('[data-release-notice]').count(),1);assert.ok((await page.locator('[data-release-notice]').innerText()).includes((locale==='en'?'Nexus release':'Выпуск Nexus')+' '+releaseNumber()));assert.equal(await page.locator('[data-new-course]').count(),2);for(const id of ['onec','1c-enterprise']){const card=page.locator('[data-new-course="'+id+'"]');assert.equal(await card.getAttribute('href'),'#course='+id);assert.ok((await card.locator('h3').innerText()).length>10);}await page.screenshot({path:path.join(out,'S10_HOME_'+locale+'.png')});}await page.evaluate(async()=>{const{loadPrefs,savePrefs}=await import('/core/storage.js');savePrefs({...loadPrefs(),uiLocale:'ru'});});await page.reload();
 });
 await record('Готовая статья блога: настоящие cover assets, канонические ссылки, адаптивный preview',async()=>{
  await route('#view=blog&article=dva-kursa-1c-v-nexus','.blog-article');await page.locator('.blog-photo').evaluate(img=>img.decode());assert.equal(await page.locator('.blog-photo').evaluate(img=>img.naturalWidth>0),true);assert.match(await page.locator('.blog-cover figcaption').innerText(),/созданная с помощью ИИ/);assert.equal(await page.locator('.blog-article [href="#course=onec"]').count(),1);assert.equal(await page.locator('.blog-article [href="#course=1c-enterprise"]').count(),1);assert.match(await page.locator('.blog-prose').innerText(),/ещё не официальный финальный релиз/);await page.screenshot({path:path.join(out,'S10_BLOG_DESKTOP.png')});for(const width of [390,320]){await page.setViewportSize({width,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);await page.screenshot({path:path.join(out,'S10_BLOG_'+width+'.png')});}await page.setViewportSize({width:1366,height:900});
 });
  const architecture='onec.p1.architecture';
  const lessonHash=(lesson,stage='explanation',locale='ru')=>'#'+new URLSearchParams({course:'onec',lesson,stage,locale});
  let saved,finalSaved;
  if(modern){
   await record('Страницы обоих курсов независимы; плитки открывают урок и лабораторную Академии',async()=>{
    for(const [id,moduleCount,topicCount] of [['onec',12,52],['1c-enterprise',8,32]]){
     const hero=page.locator(`[data-academy-course-hero][data-course-id="${id}"]`);
     await route('#course='+id,`[data-academy-course-hero][data-course-id="${id}"]`);
     const navigation=page.locator('[data-academy-course-navigation="modules"]');
     const modules=navigation.locator('[data-academy-module]'),topics=modules.locator('[data-academy-module-topic] a');
     assert.equal(await hero.locator('progress').count(),1);
     assert.equal(await modules.count(),moduleCount);
     assert.equal(await topics.count(),topicCount);
     assert.ok((await topics.evaluateAll(links=>links.map(link=>new URLSearchParams(link.hash.slice(1)).get('course')))).every(course=>course===id));
     assert.equal(await page.locator('[data-onec-guide]').count(),0);
     await page.screenshot({path:path.join(out,'S10_COURSE_'+id+'.png')});
    }
    const lesson=await route(lessonHash(architecture),'#orientation');
    assert.ok(await lesson.locator('.lesson-section').count()>1);
    assert.equal(await lesson.locator('[data-onec-guide]').count(),0);
    await route('#course=onec&path=labs&locale=ru','.academy-work-filters [aria-current="page"]');
    const lab=page.locator(`[data-academy-work-item] a[href*="lesson=${architecture}"][href*="at=academy-lab"]`).first();
    const href=await lab.getAttribute('href');
    assert.equal(new URLSearchParams(href.slice(1)).get('stage'),'practice');
    await lab.press('Enter');
    const practice=currentLesson(architecture,'ru');
    await practice.locator('[data-stage="practice"][aria-current="step"]').waitFor();
    await practice.locator('#academy-lab').waitFor();
    assert.equal(new URL(page.url()).hash,href);
    await page.screenshot({path:path.join(out,'S10_LAB_DESKTOP.png')});
    await practice.locator('[data-academy-menu-toggle]').click();
    await practice.locator('[data-academy-menu-item="assistant"]').click();
    await page.locator('[data-akronikl-panel]').waitFor();
    assert.equal(await page.locator('[data-onec-assistant-dialog]').count(),0);
    await page.locator('[data-akronikl-close]').click();
   });

   await record('Полный урок RU/EN, попытка и completion сохраняются в аккаунте',async()=>{
    const lesson=await route(lessonHash(architecture,'selfcheck'));
    const content=JSON.parse(await fs.readFile(path.join(root,'courses/clarity/lessons',architecture+'.ru.json')));
    const questions=content.selfcheck.filter(question=>question.kind==='choice');
    assert.ok(questions.length>0);
    for(const question of questions)await lesson.locator(`[data-answer="${question.id}"][value="${question.correct}"]`).check();
    await lesson.getByRole('button',{name:'Сохранить попытку самопроверки',exact:true}).click();
    await lesson.locator('[data-r3-save][data-state="saved"]').waitFor();
    const stored=()=>page.evaluate(()=>localStorage.getItem(qa.prefix+'akronikl:it-nexus:onec-candidate:v1:onec'));
    const attempted=JSON.parse(await stored()).lessons[architecture];
    assert.equal(attempted.attempts.length,1);
    assert.equal(attempted.attempts[0].grade.correct,questions.length);
    assert.notEqual(attempted.completed,true);
    await lesson.locator('[data-stage="practice"]').click();
    await lesson.locator('[data-course-progress] input[type="checkbox"]').check();
    await lesson.getByRole('button',{name:'Отметить выполненным по самоотчёту',exact:true}).click();
    await lesson.locator('[data-course-progress]').getByText(/Сохранённая отметка прохождения есть/).waitFor();
    saved=await stored();
    assert.equal(JSON.parse(saved).lessons[architecture].completed,true);
    await page.reload();
    await currentLesson(architecture,'ru').locator('[data-course-progress]').getByText(/Сохранённая отметка прохождения есть/).waitFor();
    await page.locator('#courseLocale[data-bound="1"]').waitFor({state:'attached'});
    await page.locator('#visualSettings > summary').click();
    await page.locator('#courseLocale').click();
    await page.locator('#courseLocaleMenu [data-value="en"]').click();
    await currentLesson(architecture,'en').locator('[data-course-progress]').getByText(/A saved completion mark exists/).waitFor();
    await route('#course=onec&locale=en','[data-progress]');
    assert.equal(await page.locator('[data-progress]').innerText(),'1/52');
    const departed = await stored();
    const withoutScroll = value => {
     const state = JSON.parse(value);
     const draft = state.lessons[architecture].clarityDraft;
     delete draft.positions;
     delete draft.stateRevision;
     return state;
    };
    // На выходе из R3 сохраняется позиция. Попытки, ответы и состояние самой работы сравниваются целиком.
    assert.deepEqual(withoutScroll(departed), withoutScroll(saved));
    assert.ok(JSON.parse(departed).lessons[architecture].clarityDraft.stateRevision >=
     JSON.parse(saved).lessons[architecture].clarityDraft.stateRevision);
    saved = departed;
   });
  }else{
  await record('Страницы курсов независимы; урок имеет структуру Gold и прямой переход в лабораторную',async()=>{
  for(const id of ['onec','1c-enterprise']){await route('#course='+id,'[data-course-id="'+id+'"]');assert.equal(await page.locator('.course-tabs').count(),0);assert.equal(await page.locator('[data-onec-guide]').count(),0);assert.doesNotMatch(await page.locator('.course-module .eyebrow').first().innerText(),/\b[AP]\d+/);assert.equal(await page.locator('.hero [href*="course="]').count(),0);assert.equal(await page.locator('.course-module').count(),id==='onec'?12:8);assert.equal(await page.locator('.module-topics a').count(),id==='onec'?52:32);await page.screenshot({path:path.join(out,'S10_COURSE_'+id+'.png')});}
  await route('#course=onec&lesson=onec.p1.architecture','[data-lesson]');assert.ok(await page.locator('.academy-gold .gold-theory-unit').count());assert.ok(await page.locator('.academy-gold .gold-practice-card').count());assert.ok(await page.locator('.gold-laboratory [data-onec-studio-link]').count());assert.equal(await page.locator('[data-onec-guide]').count(),0);const before=page.url();await page.locator('[data-onec-scroll="lab"]').focus();await page.keyboard.press('Enter');assert.equal(page.url(),before);assert.equal(await page.locator('#lab').evaluate(el=>el===el.getRootNode().activeElement),true);await page.screenshot({path:path.join(out,'S10_LAB_DESKTOP.png')});await page.locator('#lab [data-onec-ask]').click();await page.locator('[data-akronikl-panel]').waitFor();assert.equal(await page.locator('[data-onec-assistant-dialog]').count(),0);await page.keyboard.press('Escape');
 });
 await record('Полный урок RU/EN, попытка и completion сохраняются в аккаунте',async()=>{await route('#course=onec&lesson=onec.p1.architecture','[data-lesson="onec.p1.architecture"]');const l=JSON.parse(await fs.readFile(path.join(root,'courses/onec/lessons/ru/p1-architecture.json')));for(const[i,q]of l.quiz.entries())await page.check(`input[name=q${i}][value="${q.correct}"]`);await page.locator('#quiz-form button').click();await page.locator('#lab-attestation').check();await page.locator('#complete-lesson').click();await page.waitForFunction(()=>document.querySelector('[data-onec-platform-mount]').shadowRoot.querySelector('[data-progress]').textContent==='1/52');saved=await page.evaluate(()=>localStorage.getItem(qa.prefix+'akronikl:it-nexus:onec-candidate:v1:onec'));assert.equal(JSON.parse(saved).lessons['onec.p1.architecture'].attempts.length,1);await page.reload();await page.locator('[data-lesson]').waitFor();assert.equal(await page.locator('[data-progress]').innerText(),'1/52');await page.locator('#courseLocale[data-bound="1"]').waitFor({state:'attached'});await page.locator('#visualSettings > summary').click();await page.locator('#courseLocale').scrollIntoViewIfNeeded();await page.evaluate(()=>new Promise(resolve=>{let last=scrollY,stable=0;const frame=()=>{const next=scrollY;stable=next===last?stable+1:0;last=next;if(stable>=10)resolve();else requestAnimationFrame(frame);};requestAnimationFrame(frame);}));await page.locator('#courseLocale').click();await page.locator('#courseLocaleMenu [data-value="en"]').waitFor();await page.locator('#courseLocaleMenu [data-value="en"]').click();await page.locator('[data-lesson][lang="en"]').waitFor();assert.equal(await page.evaluate(()=>localStorage.getItem(qa.prefix+'akronikl:it-nexus:onec-candidate:v1:onec')),saved);});
  }
 await record('Итоговые работы двух курсов независимы; raw legacy не присваивается',async()=>{await page.evaluate(()=>{localStorage.setItem('akronikl:it-nexus:onec-candidate:v1:onec','LEGACY_PRESERVED');localStorage.setItem(qa.prefix+'akronikl:it-nexus:state:v1','CPP_PRESERVED')});await route('#course=onec&assessment=final','[data-final-form]');assert.equal(await page.locator('[data-final-assessment]').getAttribute('data-final-assessment'),'onec');const spec=JSON.parse(await fs.readFile(path.join(root,'courses/onec/final-assessment.json')));const selectedVariant=await page.locator('[data-final-variant]').inputValue(),variant=spec.variants.find(v=>v.id===selectedVariant);for(const[i,id]of variant.questionIds.entries())await page.check(`input[name="final-${i}"][value="${spec.questions.find(q=>q.id===id).correct}"]`);await page.locator('[data-final-form] button').click();await page.locator('[data-final-status]').filter({hasText:'24/24'}).waitFor();finalSaved=await page.evaluate(()=>localStorage.getItem(qa.prefix+'akronikl:it-nexus:onec-final:v1:onec'));assert.equal(JSON.parse(finalSaved).attempts.length,1);assert.equal(JSON.parse(finalSaved).attempts[0].grade.codeVerifiedServer,false);await route('#course=1c-enterprise','[data-progress]');assert.equal(await page.locator('[data-progress]').innerText(),'0/32');assert.equal(await page.evaluate(()=>localStorage.getItem(qa.prefix+'akronikl:it-nexus:onec-candidate:v1:onec')),saved);assert.equal(await page.evaluate(()=>localStorage.getItem('akronikl:it-nexus:onec-candidate:v1:onec')),'LEGACY_PRESERVED');});
 await record('Второй аккаунт и возврат сохраняют исходный прогресс и C++',async()=>{await page.goto(origin+'/__onec_platform?account=synthetic-platform-b#course=onec');await page.locator('[data-progress]').waitFor();assert.equal(await page.locator('[data-progress]').innerText(),'0/52');await page.goto(origin+'/__onec_platform#course=onec');await page.locator('[data-progress]').waitFor();assert.equal(await page.locator('[data-progress]').innerText(),'1/52');assert.equal(await page.evaluate(()=>localStorage.getItem(qa.prefix+'akronikl:it-nexus:state:v1')),'CPP_PRESERVED');assert.equal(await page.evaluate(()=>localStorage.getItem(qa.prefix+'akronikl:it-nexus:onec-final:v1:onec')),finalSaved);});
  if(modern){
   await record('Редактор задания и отдельная копия Project Studio не меняют прогресс курса',async()=>{
    const topic='onec.p2.topic-3',lesson=await route(lessonHash(topic,'practice'));
    const launch=lesson.locator('[data-action="lab-window"]');
    await launch.waitFor();
    assert.equal(await launch.isDisabled(),true);
    await lesson.locator('[data-r3-create]').click();
    const dialog=await openClarityWorkspace(lesson);
    const marker='Сообщить("S7 synthetic сохранение");';
    await dialog.locator('#editor').fill(marker);
    await lesson.locator('[data-r3-save][data-state="saved"]').waitFor({state:'attached'});
    await closeClarityWorkspace(lesson,dialog);
    await page.reload();
    const reloaded=currentLesson(topic,'ru'),restored=await openClarityWorkspace(reloaded);
    assert.equal(await restored.locator('#editor').inputValue(),marker);
    await closeClarityWorkspace(reloaded,restored);

    await route('#view=project-studio&onecCourse=onec&onecTopic='+topic,'[data-onec-create]');
    await page.locator('[data-onec-topic]:not(:disabled)').waitFor();
    await page.locator('[data-onec-create]').click();
    await page.locator('[data-writer-state="ready"] [data-onec-editor]').waitFor();
    await page.locator('#editor').fill(marker);
    await page.locator('[data-onec-save]').click();
    await page.locator('[data-onec-save-status]').filter({hasText:'Сохранено'}).waitFor();
    const projectBefore=new URL(page.url()).hash;
    await page.locator('[data-onec-copy]').click();
    await page.waitForFunction(current=>location.hash!==current,projectBefore);
    await page.locator('[data-writer-state="ready"] [data-onec-editor]').waitFor();
    assert.equal(await page.locator('#editor').inputValue(),marker);
    await route('#course=onec','[data-progress]');
    assert.equal(await page.locator('[data-progress]').innerText(),'1/52');
   });
  }else{
   await record('Переход в Studio и обратно не меняет course progress',async()=>{await route('#course=onec&lesson=onec.p1.architecture','[data-lesson]');assert.equal(await page.locator('.onec-studio-optional[open]').count(),0);await page.locator('.onec-studio-optional > summary').click();const href=await page.locator('[data-onec-studio-link]').first().getAttribute('href');assert.match(href,/^#view=project-studio/);await page.locator('[data-onec-studio-link]').first().click();await page.locator('[data-onec-create]').waitFor();await page.locator('[data-onec-create]').click();await page.locator('[data-onec-editor]').waitFor();await page.locator('#editor').fill('Сообщить("S7 synthetic сохранение");');await page.locator('[data-onec-save]').click();await page.locator('[data-onec-save-status]').filter({hasText:'Сохранено'}).waitFor();await page.locator('[data-onec-copy]').click();await page.locator('[data-onec-editor]').waitFor();assert.match(await page.locator('#editor').inputValue(),/S7 synthetic/);await route('#course=onec','[data-progress]');assert.equal(await page.locator('[data-progress]').innerText(),'1/52');});
  }
  if(modern){
   await record('320px: все этапы встроенного урока помещаются в оболочке',async()=>{
    await page.setViewportSize({width:320,height:844});
    const lesson=await route(lessonHash(architecture));
    for(const stage of ['explanation','selfcheck','practice']){
     await lesson.locator(`[data-stage="${stage}"]`).click();
     const panel=lesson.locator(`[data-r3-panel="${stage}"]:visible`);
     await panel.waitFor();
     const metrics=await panel.evaluate(element=>{
      const host=element.getRootNode().host;
      return {viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,
       hostWidth:host.clientWidth,lessonWidth:element.closest('[data-r3-ready]').scrollWidth,
       panelWidth:element.clientWidth,panelScrollWidth:element.scrollWidth};
     });
     if(metrics.documentWidth>metrics.viewport+1||metrics.lessonWidth>metrics.hostWidth+1||metrics.panelScrollWidth>metrics.panelWidth+1){
      await page.screenshot({path:path.join(out,'S7_PLATFORM_OVERFLOW_'+stage+'.png')});
     }
     assert.ok(metrics.documentWidth<=metrics.viewport+1,JSON.stringify(metrics));
     assert.ok(metrics.lessonWidth<=metrics.hostWidth+1,JSON.stringify(metrics));
     assert.ok(metrics.panelScrollWidth<=metrics.panelWidth+1,JSON.stringify(metrics));
    }
    await page.setViewportSize({width:1366,height:900});
   });
  }else{
   await record('320px: встроенный курс не переполняет оболочку',async()=>{await page.setViewportSize({width:320,height:844});await route('#course=onec&lesson=onec.p1.architecture','[data-lesson]');const metrics=await page.evaluate(()=>{const host=document.querySelector('[data-onec-platform-mount]'),root=host.shadowRoot.querySelector('#app');return{viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,hostWidth:host.clientWidth,rootWidth:root?.clientWidth,rootWrap:root?getComputedStyle(root).overflowWrap:null}});if(metrics.documentWidth>metrics.viewport+1){await page.screenshot({path:path.join(out,'S7_PLATFORM_OVERFLOW.png')});console.log('S7_OVERFLOW '+JSON.stringify(metrics));}assert.equal(metrics.rootWrap,'anywhere');assert.equal(metrics.documentWidth<=metrics.viewport+1,true);assert.equal(await page.locator('[data-onec-platform-mount]').evaluate(e=>e.shadowRoot.querySelector('[data-lesson]').scrollWidth<=e.clientWidth+1),true);await page.setViewportSize({width:1366,height:900});});
  }
 await page.screenshot({path:path.join(out,'S7_PLATFORM_DESKTOP.png')});assert.deepEqual(errors,[]);assert.deepEqual(external,[]);await context.close();
 await fs.writeFile(path.join(out,'PLATFORM_RESULT.json'),JSON.stringify({status:'AUTOMATED PASS',checks,browserEngine:ONEC_BROWSER_ENGINE,platformRoute:modern?'academy-r3':'legacy',actualCoreApp:true,syntheticAccountOnly:true,realAccountWriteTested:false,productionChanged:false,errors,externalRequests:external.length},null,2)+'\n');
}finally{await browser.close();await new Promise(r=>server.close(r));}
