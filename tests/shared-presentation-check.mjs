// Runtime equivalence with the accepted renderer, including all RU/EN lessons.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {glossaryItems,richText,benchmarkMarkup} from '../core/lesson-presentation.js';
import {nexusShellMarkup,interfaceBuildVersion,releaseNumber} from '../core/shell-presentation.js';
import {memoryLabMarkup} from '../core/memory-lab.js';
import {oopLabMarkup} from '../core/oop-lab.js';
import {academyCatalogMarkup} from '../core/academy-catalog.js';
import {availableCourseCards,academyCourseCards,topicsCountLabel} from '../core/academy-course-cards.js';
import {readAcademyCardCatalog} from '../tools/academy-card-catalog.mjs';
import {fileURLToPath} from 'node:url';
import {auditGuestPresentation} from '../tools/nexus-audit-guest.mjs';
import {studyReviewMarkup,studyBridgeMarkup} from '../core/nexus-audit-study.mjs';
import {programmingHubMarkup} from '../core/code-hub-presentation.js';
import {learnerAcademyEntries} from '../core/academy-presentation.js';
import {textFor,translator} from '../core/i18n.js';
import {languageLabel} from '../sandbox/languages.js';
import {languageJourney,languageJourneyDialogMarkup} from '../core/nexus-language-journey.js';
const before=await readFile(new URL('../releases/ui1a-alpha10-offline-nav-20261021/core/app.js',import.meta.url),'utf8');
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const first=before.indexOf('function glossaryItems(l){'),drawer=before.indexOf('function glossaryDrawer(l){'),bench=before.indexOf('function benchmarkView(l){'),lesson=before.indexOf('function lessonView(id){');
assert.ok(first>0&&drawer>first&&bench>drawer&&lesson>bench);
let lessons=0;for(const locale of ['ru','en']){
 const data=JSON.parse(await readFile(new URL('../courses/cpp/data/lessons.'+locale+'.json',import.meta.url)));
 const baseline=new Function('e','prefs','memoryLabMarkup','oopLabMarkup',before.slice(first,drawer)+before.slice(bench,lesson)+';return {glossaryItems,richText,benchmarkView}')(e,{uiLocale:locale,courseLocale:locale},memoryLabMarkup,oopLabMarkup);
 for(const l of data.lessons){assert.deepEqual(glossaryItems(l),baseline.glossaryItems(l));assert.equal(richText(l.description,glossaryItems(l)),baseline.richText(l.description,baseline.glossaryItems(l)));assert.equal(benchmarkMarkup(l,{uiLocale:locale,locale}),baseline.benchmarkView(l));lessons++}
}
const shellStart=before.indexOf('function visualShell(body,active){'),shellEnd=before.indexOf('function nexusSculpture(){');
assert.ok(shellStart>0&&shellEnd>shellStart);
globalThis.location={hash:'#view=academy'};
for(const collapsed of [false,true])for(const active of ['home','academy','projects','labs','practices','offline']){
 const ctx={prefs:{sidebarCollapsed:collapsed,focusReading:false,uiLocale:'ru'},t:k=>k,route:()=>({view:active}),langSelect:(...v)=>v.join(' / '),fxSelect:()=>'<b>FX</b>',accountChipMarkup:()=>'<span>SYNTHETIC_VERIFIED_ACCOUNT_CHIP</span>',visualIcon:v=>v};
 const keys=Object.keys(ctx),baseline=new Function(...keys,'location','e',before.slice(shellStart,shellEnd)+';return visualShell')(...keys.map(k=>ctx[k]),location,e);
 // Старый snapshot предшествует уже опубликованной навигации Code Studio.
 // Проверяем добавленные инструменты отдельно, остальная оболочка должна совпадать.
 // После контролируемого отката опубликованная версия отличается от исходников.
 // Оболочка исходников обязана совпадать с их кандидатом, а не с active manifest.
 const version=JSON.parse(await readFile(new URL('../release-candidate.json',import.meta.url))).version;
 const current=nexusShellMarkup('<p>SYNTHETIC_BODY &lt;x&gt;</p>',active,ctx);
 const tools=current.match(/<span class="side-nav-label">[\s\S]*?<\/button>(?=<\/nav>)/)?.[0];
 assert.ok(tools?.includes('href="#view=code-studio"')&&tools.includes('data-interface-update-check'));
 const offline=tools.match(/<a href="#view=offline"[^>]*>[\s\S]*?<\/a>/)?.[0];
 assert.ok(offline?.includes('nav.offline'));
 assert.equal(offline.includes('aria-current="page"'),active==='offline');
 // The owner-approved P4-Q logo replaces only the old ANX brand contents.
 const brand='<img class="nexus-brand-image" src="'+new URL('../assets/brand-mark.svg',import.meta.url).href+'" alt="" aria-hidden="true" decoding="async">';
 assert.ok(current.includes('<span class="brand-mark">'+brand+'</span>'));
 assert.equal(interfaceBuildVersion,version);
 const currentVersion='Nexus '+releaseNumber(version);
 const previous=baseline('<p>SYNTHETIC_BODY &lt;x&gt;</p>',active)
  .replace('<small>v0.1.7-alpha.2.4.6-ui1a.10.1</small>','<small title="'+version+'">'+currentVersion+'</small>')
  .replace('<span>Platform Shell v0.1.7-alpha.2.4.6-ui1a.10.1</span>','<span title="'+version+'">'+currentVersion+'</span>')
  .replace('<span class="brand-mark">ANX</span>','<span class="brand-mark">'+brand+'</span>');
 assert.equal(current.replace(tools,''),previous.replace(/<a href="#view=offline"[^>]*>[\s\S]*?<\/a>/,''));
}
const app=await readFile(new URL('../core/app.js',import.meta.url),'utf8');
assert.ok(app.includes('nexusShellMarkup(body,active,{prefs,t,route,langSelect,fxSelect,accountChipMarkup,visualIcon})'));
assert.ok((await readFile(new URL('../core/learning-views.js',import.meta.url),'utf8')).includes('benchmarkMarkup(l,{uiLocale:prefs.uiLocale,locale:prefs.courseLocale})'));
console.log('PASS: shared online/offline shell byte-equivalent for 12 states; '+lessons+' lesson renderers byte-equivalent; online account callback retained');
const json=async file=>JSON.parse(await readFile(new URL('../'+file,import.meta.url),'utf8'));
const cpp={manifest:await json('courses/cpp/manifest.json'),curriculum:await json('courses/cpp/curriculum.json'),practicumsRu:await json('courses/cpp/data/practicums.ru.json'),projectsRu:await json('courses/cpp/data/projects.ru.json')},catalog=await json('courses/catalog.json'),programming=await json('courses/programming/languages.json');
assert.equal(availableCourseCards.cpp.topics,cpp.curriculum.lessons.length);
assert.equal(availableCourseCards.cpp.modules,cpp.curriculum.sections.length);
for(const id of ['onec','1c-enterprise']){
 const curriculum=await json('courses/'+id+'/curriculum.json');
 assert.equal(availableCourseCards[id].modules,curriculum.modules.length);
 assert.equal(availableCourseCards[id].topics,curriculum.modules.reduce((sum,module)=>sum+module.topics.length,0));
}
const learnerCards=academyCourseCards(catalog).filter(course=>course.profile&&course.status==='available-alpha');
assert.deepEqual(learnerCards.map(course=>course.id).sort(),['1c-enterprise','c','cpp','onec','python']);
assert.deepEqual(JSON.parse(readAcademyCardCatalog(fileURLToPath(new URL('../',import.meta.url)))),catalog);
for(const id of ['c','python']){
 const manifest=await json('courses/'+id+'/manifest.json');
 const curriculum=await json('courses/'+id+'/curriculum.json');
 assert.deepEqual(manifest.availableTopicIds,curriculum.modules.flatMap(module=>module.topics.map(topic=>topic.id)));
 assert.deepEqual(manifest.availableModuleIds,curriculum.modules.map(module=>module.id));
 const card=learnerCards.find(course=>course.id===id);
 assert.equal(card.route,'#course='+id);
 assert.equal(card.profile.modules,manifest.availableModuleIds.length);
 assert.equal(card.profile.topics,manifest.availableTopicIds.length);
}
const guest=await readFile(new URL('../server-access/public/entry.html',import.meta.url),'utf8');
const decorated=auditGuestPresentation(guest,{generation:'ui1a-candidate-review',version:'0.1.7-alpha'});
const loginMarkup=source=>source.match(/<aside class="access-card"[\s\S]*?<\/aside>/)?.[0];
assert.ok(loginMarkup(guest));
assert.equal(loginMarkup(decorated),loginMarkup(guest));
const topics=learnerCards.reduce((sum,course)=>sum+course.profile.topics,0);
assert.ok(decorated.includes(topicsCountLabel(topics,'ru')+' · RU / EN'));
assert.ok(decorated.includes('Выпуск 0.1.7-alpha · альфа'));
assert.ok(decorated.includes('Изучайте C++, C17, Python и 1С'));
assert.match(decorated,/href="\/releases\/ui1a-candidate-review\/courses\/guest-cpp\/index\.html"/);
for(const locale of ['ru','en']){
 for(const [markup,course,lesson] of [
  [studyReviewMarkup('cpp.variables-scope',locale),'cpp','cpp.data-types'],
  [studyReviewMarkup('onec.p2.topic-2',locale),'onec','onec.p2.topic-1'],
  [studyBridgeMarkup('cpp.variables-scope',locale),'onec','onec.p2.topic-1'],
  [studyBridgeMarkup('onec.p2.topic-1',locale),'cpp','cpp.variables-scope']
 ]){
  const link=markup.match(/href="#([^"]+)"/);
  assert.ok(link);
  assert.deepEqual(Object.fromEntries(new URLSearchParams(link[1].replaceAll('&amp;','&'))),{course,lesson,stage:'explanation',locale});
 }
}
for(const locale of ['ru','en']){
 const prefs={uiLocale:locale,courseLocale:locale},t=translator(await json('locales/'+locale+'/ui.json'));
 const ctx={prefs,t,cpp,catalog,academyViewFilter:{category:'all',availability:'all',query:''},visualIcon:v=>v,e,textFor,learnerAcademyEntries,visualShell:body=>body};
 const keys=Object.keys(ctx),baseline=new Function(...keys,before.slice(before.indexOf('function academy(){'),before.indexOf('function bindAcademyView(){'))+';return academy')(...keys.map(k=>ctx[k]));
 const catalogMarkup=academyCatalogMarkup(ctx),previousCatalog=baseline();
 const decorativeNumber=/<span class="visual-step-number">[0-9]+<\/span>/g;
 assert.match(previousCatalog,decorativeNumber);
 assert.doesNotMatch(catalogMarkup,/\bvisual-step-number\b/);
 const cardIds=html=>[...html.matchAll(/data-academy-course="([^"]+)"/g)].map(match=>match[1]);
 assert.deepEqual(cardIds(catalogMarkup),cardIds(previousCatalog).map(id=>id==='programming'?'cpp':id));
 for(const id of ['cpp','onec','1c-enterprise','c'])assert.match(catalogMarkup,new RegExp('data-academy-course="'+id+'"[^>]*data-academy-status="available"[^>]*href="#course='+id+'"'));
 assert.match(catalogMarkup,/data-academy-availability="available" aria-pressed="true"/);
 const added=['se-foundations','se-tools'];
 const previousCatalogData={...catalog,courses:catalog.courses.filter(card=>!added.includes(card.id))};
 const planned=html=>(html.match(/data-academy-status="planned"[^>]* hidden/g)||[]).length;
 assert.equal(planned(academyCatalogMarkup({...ctx,catalog:previousCatalogData})),45);
 assert.equal(planned(catalogMarkup),47);
 const publishedCatalog=JSON.parse(readAcademyCardCatalog(fileURLToPath(new URL('../',import.meta.url)),{engineeringRelease:true}));
 const publishedMarkup=academyCatalogMarkup({...ctx,catalog:publishedCatalog});
 assert.equal(planned(publishedMarkup),42);
 assert.deepEqual(cardIds(publishedMarkup),cardIds(catalogMarkup));
 for(const id of ['is-architecture','is-design-methods','git-collaboration',...added]){
   assert.match(publishedMarkup,new RegExp('data-academy-course="'+id+'"[^>]*data-academy-status="available"[^>]*href="#course='+id+'"'));
 }
 assert.ok(publishedMarkup.includes(locale==='en'?'Module 1 of 6':'Модуль 1 из 6'));
 assert.match(catalogMarkup,/id="academySearchAll"/);
 assert.match(catalogMarkup,/href="#view=programming"/);
 // Исторический снимок предшествует открытию 1С и C. Проверяем совпадение старого состояния и оба новых входа.
 const legacyProgramming=structuredClone(programming);for(const id of ['onec','c'])legacyProgramming.tracks.find(x=>x.id===id).status='planned';
 const hub={prefs,t,cpp,programming:legacyProgramming,progress:()=>({done:3,total:40,pct:8}),cppContinuation:()=>({href:'#course=cpp',mode:'continue'}),continuationNote:()=>'<p>SYNTHETIC_RESUME</p>',recentProjectsMarkup:()=>'<section>SYNTHETIC_OWN_PROJECTS</section>',visualIcon:v=>v};
 const dependencies={...hub,e,languageLabel,languageJourney,languageJourneyDialogMarkup,shell:body=>body};
 const names=Object.keys(dependencies),original=new Function(...names,before.slice(before.indexOf('function learningSearch('),before.indexOf('function practicumProgress('))+before.slice(before.indexOf('function programmingHub(){'),before.indexOf('function practicumData('))+';return programmingHub')(...names.map(k=>dependencies[k]));
 assert.equal(programmingHubMarkup(hub),original());
 const active=programmingHubMarkup({...hub,programming}),legacy=original(),card=(html,id)=>{const matches=[...html.matchAll(new RegExp('<(a|button)\\b[^>]*data-language-id="'+id+'"[^>]*>[\\s\\S]*?<\\/\\1>','g'))];assert.equal(matches.length,1,id+' unique language card');return matches[0][0];};
 const onec=card(active,'onec');assert.match(onec,/^<a\b/);assert.ok(onec.includes('href="#course=onec"'));assert.ok(onec.includes('<strong>'+e(languageLabel('onec',locale))+'</strong>'));
 const c=card(active,'c');assert.match(c,/^<a\b/);assert.ok(c.includes('href="#course=c"'));assert.match(c,locale==='en'?/Modules 1–12/:/Модули 1–12/);
 for(const track of programming.tracks.filter(x=>!['onec','c'].includes(x.id)))assert.equal(card(active,track.id),card(legacy,track.id),'Unchanged language '+track.id);
 assert.equal((active.match(/class="programming-language-card available"/g)||[]).length,3,'C++, 1С and C are available');
}
console.log('PASS: Academy routes, verified course counts, guest login markup and Code Hub preserved');
