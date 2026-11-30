import {courseHeroMarkup, courseContinueMarkup, courseTabsMarkup} from './academy-course-header.mjs';
import {termReferenceMarkup} from './nexus-learning-ui.js';
import {brandMarkMarkup} from '../core/brand-mark.js';
import {programmingHubMarkup} from './code-hub-presentation.js';
import {textFor} from './i18n.js';
import {glossaryItems,richText,benchmarkMarkup} from './lesson-presentation.js';
import {codeStudioMarkup} from '../sandbox/code-studio-presentation.js';
import {languageLabel} from '../sandbox/languages.js';
import {continuationNote,recentProjectsMarkup,orderedCppLessons,learningLaboratory} from './nexus-learning-discovery.js';
import {graphicsPromoMarkup} from '../effects/nexus-graphics-lab.js';
import {learnerAcademyEntries} from './academy-presentation.js';
const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const cppModuleGuide={
 'cpp.section.algorithms':{
  ru:['Проведите задачу от условия до алгоритма и проверьте его вручную.','Запишите вход, результат и шаги. Проверьте обычный и граничный случаи.'],
  en:['Turn a problem into an algorithm and trace it by hand.','State the input, result and steps. Check an ordinary case and an edge case.'],
 },
 'cpp.section.cpp-basics':{
  ru:['Соберите первую программу и научитесь выбирать типы для вычислений.','Объясните, какой тип сохраняет дробную часть, и сравните результат на двух входах.'],
  en:['Build your first program and learn to choose types for calculations.','Explain which type preserves the fraction and compare results for two inputs.'],
 },
 'cpp.section.structured-programming':{
  ru:['Разделяйте программу на функции, обрабатывайте коллекции и проверяйте границы.','Покажите, где проверяется вход и почему циклы заканчиваются.'],
  en:['Split a program into functions, process collections and check bounds.','Show where input is validated and why each loop terminates.'],
 },
 'cpp.section.classic-algorithms':{
  ru:['Сравните способы поиска и сортировки и оцените их стоимость.','Обоснуйте выбор алгоритма и проверьте его на пустом наборе и повторяющихся значениях.'],
  en:['Compare search and sorting methods and estimate their cost.','Justify the chosen algorithm and test an empty input and repeated values.'],
 },
 'cpp.section.oop':{
  ru:['Постройте небольшую модель из объектов с контролируемым состоянием и временем жизни.','Назовите владельца ресурса и покажите, как объект остаётся корректным после ошибки.'],
  en:['Build a small model of objects with controlled state and lifetime.','Identify the resource owner and show how an object stays valid after an error.'],
 },
 'cpp.section.visual-programming':{
  ru:['Проследите, как событие меняет состояние приложения и обновляет экран.','Сравните допустимое и ошибочное действие и проверьте, что интерфейс остаётся отзывчивым.'],
  en:['Trace how an event changes application state and updates the screen.','Compare a valid action with a rejected one and check that the interface stays responsive.'],
 },
};
// Одни представления для проверенного online account и открытой локальной копии.
// Зависимости данных передаются явно; этот модуль не выдаёт Account proof.
export function createLearningViews(deps){
 const {prefs,t,cpp,catalog,programming,projectStudioApi,loadState,lessonState,visualIcon,progress,cppContinuation}=deps;
 const cppLearningFilter=deps.cppLearningFilter||'topics';
 const lessonPositions=new Map(orderedCppLessons(cpp).map((lesson,index)=>[lesson.id,index+1]));
 const academyGoldMarkup=deps.academyGoldMarkup||(()=> '');
 const shell=deps.shell||((body)=>body),visualShell=deps.visualShell||((body)=>body);
 const migration=deps.migration||(()=>''),setAkroniklContext=deps.setAkroniklContext||(()=>{});
 const accountHomeCardMarkup=deps.accountHomeCardMarkup||(()=>'<section class="account-panel glass-panel"><h2>Ваше пространство</h2><p>Личная копия на устройстве. Облачный доступ проверяется при подключении.</p></section>');
function nexusSculpture(){
  return '<svg class="visual-nexus-sculpture" viewBox="0 0 500 480" fill="none" aria-hidden="true"><defs><radialGradient id="nexusHalo"><stop stop-color="#85e7d6" stop-opacity=".2"/><stop offset="1" stop-color="#85e7d6" stop-opacity="0"/></radialGradient><linearGradient id="nexusLine"><stop stop-color="#78e7d2" stop-opacity=".15"/><stop offset=".5" stop-color="#b2a6ff" stop-opacity=".7"/><stop offset="1" stop-color="#78e7d2" stop-opacity=".3"/></linearGradient></defs><circle cx="250" cy="240" r="210" fill="url(#nexusHalo)"/><g stroke="url(#nexusLine)" stroke-width=".8"><ellipse cx="250" cy="240" rx="190" ry="118" transform="rotate(-25 250 240)"/><ellipse cx="250" cy="240" rx="164" ry="165" transform="rotate(46 250 240)"/><ellipse cx="250" cy="240" rx="199" ry="72" transform="rotate(25 250 240)"/></g><circle cx="417" cy="156" r="6" fill="#89f0d4"/><circle cx="110" cy="224" r="7" fill="#a8baff"/><circle cx="231" cy="363" r="6" fill="#bc9af5"/></svg>';
}

// Home accepts the same manifest + curriculum outline as Academy; lesson bodies stay lazy.
function newCoursesMarkup(){
 const en=prefs.uiLocale==='en',items=catalog.courses.filter(c=>['onec','1c-enterprise'].includes(c.id)&&c.status.startsWith('available'));
 if(!items.length)return '';
 return `<section class="visual-section" data-new-courses aria-labelledby="newCoursesTitle"><div class="visual-section-heading"><div><span class="eyebrow">${en?'NEW CONTENT · 1 NOVEMBER 2026':'НОВЫЙ КОНТЕНТ · 1 НОЯБРЯ 2026'}</span><h2 id="newCoursesTitle">${en?'New 1C courses':'Новые курсы 1С'}</h2><p>${en?'Choose your course. Each has its own curriculum, work and progress.':'Выберите своё направление. У каждого курса своя программа, работы и прогресс.'}</p></div></div><div class="two-cards">${items.map(c=>`<a class="visual-journey-card glass-panel" data-new-course="${c.id}" href="#course=${c.id}"><span class="eyebrow">${c.id==='onec'?(en?'PROGRAMMING':'ПРОГРАММИРОВАНИЕ'):(en?'USE AND CONFIGURATION':'ИСПОЛЬЗОВАНИЕ И КОНФИГУРИРОВАНИЕ')}</span><h3>${e(textFor(c.title,prefs.uiLocale))}</h3><p>${c.id==='onec'?(en?'12 modules: BSL, queries, data and professional development.':'12 модулей: BSL, запросы, данные и профессиональная разработка.'):(en?'8 modules: working with an infobase, configuration and administration.':'8 модулей: работа с базой, конфигурирование и администрирование.')}</p><span class="visual-card-link">${en?'Open course':'Открыть курс'} →</span></a>`).join('')}</div></section>`;
}
function home(){
  const p=progress(),hub=catalog.courses.find(item=>item.id==='programming'),resume=cppContinuation();
  const journey=[['book','learn','#course=cpp'],['code','practice','#course=cpp&tab=practicums'],['project','create','#course=cpp&tab=projects']];
  const steps=journey.map(([icon,key,href],index)=>`<a class="visual-journey-card glass-panel" href="${href}"><div class="visual-card-top"><span class="visual-icon">${visualIcon(icon)}</span><span class="visual-step-number">0${index+1}</span></div><h3>${e(t('visual.home.'+key))}</h3><p>${e(t('visual.home.'+key+'Text'))}</p><span class="visual-card-link">${e(t('visual.home.'+key+'Link'))}<span aria-hidden="true">↗</span></span></a>`).join('');
  const onecResume=deps.onecResume;
  const returning=resume.mode==='resume'||Boolean(onecResume);
  const onecPanel=onecResume?`<section class="visual-section visual-home-continuation" aria-labelledby="recentOnecTitle"><div class="visual-continue-card glass-panel"><div class="visual-cpp-symbol" aria-hidden="true">1C</div><div class="visual-continue-copy"><h2 id="recentOnecTitle">${e(textFor(onecResume.course,prefs.uiLocale))}</h2>${continuationNote(onecResume,t,prefs.courseLocale)}</div><a class="btn primary" data-learning-continue href="${e(onecResume.href)}">${e(t('discovery.action.resume'))} →</a></div></section>`:'';
  const continuePanel=`<section class="visual-section visual-home-continuation" aria-labelledby="visualContinueTitle"><div class="visual-section-heading"><div><span class="eyebrow">${e(t('visual.home.yourPath'))}</span><h2 id="visualContinueTitle">${e(t(p.done||resume.mode==='resume'?'visual.home.continueTitle':'visual.home.startTitle'))}</h2></div><a class="visual-text-link" href="#view=programming">NEXUS CODE HUB <span aria-hidden="true">↗</span></a></div><div class="visual-continue-card glass-panel"><div class="visual-cpp-symbol" aria-hidden="true">C<span>++</span></div><div class="visual-continue-copy"><div class="visual-card-kicker"><span>${e(t('codeHub.reference'))}</span><span class="visual-status available"><i aria-hidden="true"></i>${e(t('catalog.available'))}</span></div><h3>${e(textFor(cpp.manifest.title,prefs.uiLocale))}</h3><p>${e(t('codeHub.cppSummary',{modules:cpp.curriculum.sections.length,topics:cpp.curriculum.lessons.length,practicums:cpp.manifest.practicumCount,projects:cpp.manifest.projectCount}))}</p>${continuationNote(resume,t,prefs.courseLocale)}<div class="progress-row"><span>${e(t('course.progress'))} · ${p.done}/${p.total}</span><span>${p.pct}%</span></div><div class="progress" role="progressbar" aria-label="${e(t('course.progress'))}" aria-valuemin="0" aria-valuemax="${p.total}" aria-valuenow="${p.done}"><i style="width:${p.pct}%"></i></div></div><a class="btn primary" data-learning-continue href="${e(resume.href)}">${e(t('discovery.action.'+resume.mode))}<span aria-hidden="true">→</span></a></div></section>`;
  const body=`<div class="nexus-visual visual-home">${onecPanel||(returning?continuePanel:'')}<section class="visual-home-hero" aria-labelledby="visualHomeTitle"><div class="visual-home-copy"><div class="visual-overline"><span class="eyebrow">NEXUS · LEARNING SPACE</span><span class="visual-free-badge">${e(t('visual.free'))}</span></div><h1 id="visualHomeTitle">${e(t('visual.home.title'))}<span>${e(t('visual.home.titleAccent'))}</span></h1><p>${e(t('visual.home.intro'))}</p>${catalog.courses.some(c=>c.id==='onec'&&c.status.startsWith('available'))?`<p class="visual-home-note" data-new-content-notice><span class="visual-live-dot" aria-hidden="true"></span>${prefs.uiLocale==='en'?'New: two independent 1C courses.':'Новое: два самостоятельных курса 1С.'} <a href="#view=academy">${prefs.uiLocale==='en'?'Choose a course →':'Выбрать курс →'}</a></p>`:''}<div class="visual-actions"><a class="btn primary" href="#view=academy">${e(t('visual.home.choose'))}<span aria-hidden="true">→</span></a>${returning?'':`<a class="btn ghost" data-learning-continue href="${e(resume.href)}">${e(t('discovery.action.'+resume.mode))}</a>`}<a class="btn ghost" data-code-studio-entry href="#view=code-studio">${e(t('studio.openTool'))}<span aria-hidden="true">↗</span></a></div><div class="visual-home-note"><span class="visual-live-dot" aria-hidden="true"></span>${e(t('visual.home.interfaceNote'))}</div></div><div class="visual-learning-art" data-nexus-orbit><div class="visual-art-aura" aria-hidden="true"></div>${nexusSculpture()}<canvas class="visual-orbit-canvas" aria-hidden="true"></canvas><div class="visual-art-core" aria-hidden="true"><strong>${brandMarkMarkup()}</strong><span>NEXUS</span></div><div class="visual-art-node theory">${visualIcon('book')}<span>${e(t('visual.home.theory'))}</span></div><div class="visual-art-node practice">${visualIcon('code')}<span>${e(t('visual.home.practiceNode'))}</span></div><div class="visual-art-node project">${visualIcon('project')}<span>${e(t('visual.home.projectNode'))}</span></div><button type="button" class="visual-orbit-open" data-orbit-open aria-label="${e(t('visual.orbit.open'))}"><span class="visual-art-caption">${e(t('visual.orbit.open'))}<span aria-hidden="true"> ↗</span></span></button></div>${graphicsPromoMarkup(t)}</section>${returning?recentProjectsMarkup(t,{hideEmpty:true}):''}${newCoursesMarkup()}<div class="visual-facts"><div><strong>${learnerAcademyEntries(catalog).length}</strong><span>${e(t('practiceHub.sections'))}</span></div><div><strong>${hub?.languageTrackCount||0}</strong><span>${e(t('codeHub.languagesCount'))}</span></div><div><strong>${cpp.curriculum.lessons.length}</strong><span>${e(t('visual.cppTopics'))}</span></div><div><strong>${cpp.manifest.projectCount}</strong><span>${e(t('visual.cppProjects'))}</span></div></div>${migration()}${!returning||onecPanel?continuePanel:''}<section class="visual-section" aria-labelledby="visualJourneyTitle"><div class="visual-section-heading"><div><span class="eyebrow">${e(t('visual.home.journeyEyebrow'))}</span><h2 id="visualJourneyTitle">${e(t('visual.home.journeyTitle'))}</h2></div></div><div class="visual-journey-grid">${steps}</div></section><div class="visual-account-area">${accountHomeCardMarkup(prefs.uiLocale)}</div></div>`;
  return visualShell(body,'home');
}

function learningSearch(id,label){return `<div class="learning-search-row"><label class="learning-search" for="${id}">${visualIcon('search')}<input id="${id}" type="search" placeholder="${e(t(label))}" aria-label="${e(t(label))}" autocomplete="off"><button type="button" data-search-clear hidden aria-label="${e(t('learningUi.clear'))}">×</button></label><p class="learning-search-result" data-search-result role="status" aria-live="polite"></p></div>`}
function learningEmpty(){return `<p class="learning-search-empty" data-search-empty hidden>${e(t('learningUi.empty'))}</p>`}
function practicumProgress(p){return `<div class="practicum-progress"><span data-practicum-count></span><div class="progress" role="progressbar" aria-label="${e(t('learningUi.checklistProgress'))}" aria-valuemin="0" aria-valuemax="${p.tasks.length}" aria-valuenow="0"><i></i></div></div>`}
function learningContentNote(){return prefs.uiLocale==='en'?`<p class="learning-content-note">${e(t('learningUi.ruMaterials'))}</p>`:''}
function programmingHub(){return shell(programmingHubMarkup({programming,cpp,prefs,t,progress,cppContinuation,continuationNote,recentProjectsMarkup,visualIcon}),'academy')}
function practicumData(id){return cpp?.practicumsRu?.practicums?.find(item=>item.id===id)||null}
function practicumView(id){
  const p=practicumData(id);if(!p)return shell(`<section class="placeholder"><h1>${e(t('journey.error.practicum'))}</h1></section>`,'academy');
  const st=loadState().courses?.cpp?.practicums?.[id]||{};const persisted=st.workspace&&Array.isArray(st.workspace.files)&&st.workspace.files.length?st.workspace:null;const files=persisted?.files||[{path:'main.cpp',content:st.code??p.starter,languageId:'cpp'}];const active=persisted?.activeFile||'main.cpp';const activeFile=files.find(file=>file.path===active)||files[0];const done=new Set(st.tasks||[]);
  const tasks=p.tasks.map((x,i)=>`<label class="checktask"><input type="checkbox" data-practicum="${e(p.id)}" data-task="${i}" ${done.has(i)?'checked':''}><span><strong>${e(x.t)}</strong><small>${e(x.d)}</small><em>${e(x.h)}</em></span></label>`).join('');
  return shell(`<a class="back-link" href="#course=cpp&tab=practicums">← ${e(t('codeHub.tab.practicums'))} C++</a><section class="practicum practicum-studio" data-practicum-progress><header><span class="eyebrow">${e(p.after)} · CODE STUDIO</span><h1>${e(p.title)}</h1><p>${e(p.goal)}</p></header>${learningContentNote()}${practicumProgress(p)}<div class="task-list">${tasks}</div><section class="block glass-panel"><span class="eyebrow">${e(t('learningUi.challenge'))}</span><h2>${e(p.challenge)}</h2><div class="codebox"><div class="codehead"><span id="codeFileLabel">${e(active)}</span><div class="runtime-head"><span id="runtimeRoute" class="runtime-route idle">AUTO · C++</span><span id="engine" class="engine-status idle">${e(t('learningUi.runtimeReady'))}</span></div></div><div class="sandbox-status" id="sandboxStatus"><span>● ${e(t('learningUi.liveCheck'))}</span><span>${e(t('learningUi.runtimeIdle'))}</span></div>${codeStudioMarkup({source:activeFile?.content||'',files,activeFile:active,entryFile:'main.cpp',locale:prefs.uiLocale,languageId:'cpp'})}<label class="stdin-label">${e(t('learningUi.stdin'))}<textarea id="stdin" class="stdin" autocapitalize="off" autocomplete="off" autocorrect="off">${e(st.stdin??p.stdin??'')}</textarea></label><div class="runrow"><button id="runCode" class="btn primary">▶ ${e(t('learningUi.run'))}</button><button id="testRuntime" class="btn">✓ ${e(t('learningUi.test'))}</button><button id="resetPracticum" class="btn">${e(t('learningUi.reset'))}</button><button id="clearOutput" class="btn">${e(t('learningUi.clearOutput'))}</button></div><div id="output" class="output">${e(t('learningUi.output'))}</div></div><details class="solution-details"><summary>${e(t('learningUi.solution'))}</summary><pre class="solution"><code>${e(p.solution||'')}</code></pre></details></section></section>`,'academy');
}
function courseProjectById(id){return cpp?.projectsRu?.projects?.find(item=>item.id===id)||null}
function projectStudioDashboard(projectCourseGroups){
 const ps=projectStudioApi,projects=ps.listProjects(),courseProjects=cpp?.projectsRu?.projects||[];
 const groups=projectCourseGroups?.(projects,courseProjects);
 return shell(`<div class="nexus-project-studio" data-nexus-project-studio${groups?` data-studio-project-courses="${groups}"`:''}>${ps.projectStudioDashboardMarkup({projects,courseProjects,locale:prefs.uiLocale})}</div>`,'projects');
}
function projectStudioProject(projectId){const ps=projectStudioApi;const project=ps.getProject(projectId);if(!project)return shell(`<a class="back-link" href="#view=project-studio">← Project Studio</a><section class="placeholder"><h1>${e(t('journey.error.project'))}</h1><p>${e(t('journey.error.project.text'))}</p></section>`,'projects');const source=project.origin?.courseId==='cpp'?courseProjectById(project.origin?.projectId):null;return shell(`<div class="nexus-project-studio" data-nexus-project-studio>${ps.projectStudioViewMarkup({project,courseProject:source,locale:prefs.uiLocale})}</div>`,'projects')}
function courseTabs(tab,locale){
  const en=locale==='en';
  const requested=new URLSearchParams(globalThis.location?.hash?.slice(1)).get('locale');
  const suffix=['ru','en'].includes(requested)?'&locale='+requested:'';
  return courseTabsMarkup(locale,[
    {href:'#course=cpp'+suffix,title:en?'Learning path':'Учебная траектория',active:tab==='overview'},
    {href:'#course=cpp&tab=practicums'+suffix,title:en?'Practicums':'Практикумы',active:tab==='practicums'},
    {href:'#course=cpp&tab=projects'+suffix,title:en?'Course projects':'Учебные проекты',active:tab==='projects'},
    {href:'#view=course-final'+suffix,title:en?'Final assessment':'Итоговая работа'},
  ]);
}
function courseHead(tab,locale){
  const requested=new URLSearchParams(globalThis.location?.hash?.slice(1)).get('locale');
  locale??=['ru','en'].includes(requested)?requested:prefs.courseLocale;
  const p=progress(),en=locale==='en';
  const hero=courseHeroMarkup({id:'cpp',locale,title:textFor(cpp.manifest.title,locale),
    description:textFor(cpp.manifest.description,locale),symbol:'C',suffix:'++',
    facts:[[cpp.curriculum.lessons.length,en?'Lessons':'Темы'],[cpp.manifest.practicumCount,en?'Practicums':'Практикумы'],
      [cpp.manifest.projectCount,en?'Projects':'Учебные проекты']],progress:p});
  const translation=en?' <p class="translation-note">'+e(t('codeHub.translationNote'))+'</p>':'';
  const legacy=p.programVersion&&p.programVersion!=='cpp-v7'&&p.legacy?.total>0&&p.legacy.done===p.legacy.total
    ? '<p class="translation-note" data-legacy-completion>'+(en?'Previous C++ v7 programme completed':'Прежняя программа C++ v7 завершена')+
      ': '+p.legacy.done+'/'+p.legacy.total+'</p>':'';
  return hero+translation+legacy+courseTabs(tab,locale)+migration();
}
async function overview(selectedModule){
  const params=new URLSearchParams(globalThis.location?.hash?.slice(1));
  selectedModule??=params.get('module');
  const localeParam=params.get('locale');
  const explicitLocale=['ru','en'].includes(localeParam)?localeParam:'';
  const moduleLocale=explicitLocale||prefs.courseLocale;
  const {courseNavigationMarkup}=await import('./academy-course-navigation.mjs');
  const byId=Object.fromEntries(cpp.curriculum.lessons.map(item=>[item.id,item]));
  const contentById=Object.fromEntries(cpp.curriculum.lessons.map(item=>[item.id,lessonData(item.id)]));
  const st=loadState().courses?.cpp?.lessons||{};
  const tasks=cpp.curriculum.lessons.filter(item=>typeof contentById[item.id]?.task==='string'&&contentById[item.id].task.trim());
  const labFor=id=>learningLaboratory(cpp,id,contentById[id],prefs.courseLocale);
  const labs=orderedCppLessons(cpp).filter(item=>labFor(item.id));
  const authoredEnglish=new Set((cpp.lessonsEn?.lessons||[]).map(item=>item.id));
  const localeSuffix=explicitLocale?'&locale='+explicitLocale:'';
  const lessonHref=(id,focus='')=>`#course=cpp&lesson=${encodeURIComponent(id)}${focus?'&focus='+focus:''}${localeSuffix}`;
  const sections=cpp.curriculum.sections.map(section=>({
    id:section.id,number:section.order,title:textFor(section.title,moduleLocale),
    description:cppModuleGuide[section.id]?.[moduleLocale]?.[0],
    criterion:cppModuleGuide[section.id]?.[moduleLocale]?.[1],
    topics:section.lessonIds.map(id=>{
      const lesson=byId[id];
      return {id,number:lessonPositions.get(id)||lesson.order,title:textFor(lesson.title,moduleLocale),
        href:lessonHref(id),completed:st[id]?.completed===true,
        detail:t(labFor(id)?'learningPath.topicWithLab':'learningPath.topicMaterials')};
    }),
  }));
  const resume=cppContinuation();
  const resumeStage=moduleLocale==='en'?{explanation:'Explanation',selfcheck:'Self-check',practice:'Practice'}:
    {explanation:'Объяснение',selfcheck:'Самопроверка',practice:'Практика'};
  const continuation=resume?courseContinueMarkup({locale:moduleLocale,title:textFor(resume.lesson.title,moduleLocale),
    stage:resume.focus?t('discovery.kind.'+resume.focus):resumeStage[resume.stage],
    href:resume.href+localeSuffix,visited:!!resume.visitedAt}):'';
  const selectedFilter=params.get('path')==='topics'||sections.some(section=>section.id===selectedModule)?'topics':cppLearningFilter;
  const selected=sections.some(section=>section.id===selectedModule);
  const navigation=courseNavigationMarkup({locale:moduleLocale,modules:sections,selectedModule,includeStyles:selected,
    overviewHref:'#course=cpp&path=topics'+localeSuffix,moduleHref:id=>'#course=cpp&module='+encodeURIComponent(id)+localeSuffix});
  if(selected)return shell(navigation,'academy');
  const taskGroups=cpp.curriculum.sections.map(sec=>{
    const items=sec.lessonIds.filter(id=>tasks.some(item=>item.id===id));
    if(!items.length)return '';
    return `<section class="learning-task-group" data-search-group><header><span class="learning-section-order">${String(sec.order).padStart(2,'0')}</span><h3>${e(textFor(sec.title,prefs.courseLocale))}</h3><span class="learning-group-count">${items.length}</span></header><div class="learning-task-list">${items.map(id=>{
      const lesson=byId[id],content=contentById[id],fallback=prefs.courseLocale==='en'&&!authoredEnglish.has(id);
      return `<article class="learning-task-card glass-panel" data-search-item><div class="learning-topic-number" aria-hidden="true">${String(lessonPositions.get(lesson.id)||lesson.order).padStart(2,'0')}</div><div><div class="learning-card-kicker"><span>${e(t('learningPath.topicNumber',{number:String(lessonPositions.get(lesson.id)||lesson.order).padStart(2,'0')}))}</span>${fallback?`<span class="learning-content-fallback">${e(t('learningPath.ruContent'))}</span>`:''}</div><h4>${e(textFor(lesson.title,prefs.courseLocale))}</h4><p>${e(content.task)}</p><a class="learning-open-link" href="${lessonHref(id,'task')}">${e(t('learningPath.openTask'))}<span aria-hidden="true">→</span></a></div></article>`;
    }).join('')}</div></section>`;
  }).join('');
  const labCards=labs.map(lesson=>{
    const lab=labFor(lesson.id);
    return `<article class="learning-lab-card glass-panel" data-search-item><div class="learning-card-kicker"><span>${e(t('learningPath.topicNumber',{number:String(lessonPositions.get(lesson.id)||lesson.order).padStart(2,'0')}))}</span><span>${e(t('learningPath.stepsCount',{count:lab.stepCount??lab.steps.length}))}</span></div><h3>${e(lab.title)}</h3><p>${e(lab.goal)}</p><details><summary>${e(t('learningPath.proof'))}</summary><p>${e(lab.proof)}</p></details><a class="btn" href="${lessonHref(lesson.id,'lab')}">${e(t('learningPath.openLabTopic'))}<span aria-hidden="true">↗</span></a></article>`;
  }).join('');
  const filters=[['topics',cpp.curriculum.lessons.length,'codeHub.tab.topics'],['tasks',tasks.length,'learningPath.tasks'],['labs',labs.length,'learningPath.labs']];
  const tabs=filters.map(([id,count,label])=>`<button type="button" id="cppPathTab-${id}" role="tab" aria-selected="${selectedFilter===id}" aria-controls="cppPathPanel-${id}" tabindex="${selectedFilter===id?0:-1}" data-learning-filter="${id}">${e(t(label))}<span class="learning-tab-count">${count}</span></button>`).join('');
  return shell(courseHead('overview',moduleLocale)+continuation+`<section class="cpp-learning-path" data-cpp-learning-path data-learning-search><header class="learning-path-head"><div><span class="eyebrow">C++ · NEXUS CODE HUB</span><h2>${e(t('learningPath.title'))}</h2><p>${e(t('learningPath.intro',{modules:cpp.curriculum.sections.length,topics:cpp.curriculum.lessons.length}))}</p></div></header>${learningSearch('materialSearch','learningUi.materialSearch')}<div class="learning-path-tabs" role="tablist" aria-label="${e(t('learningPath.contentType'))}">${tabs}</div><div class="learning-path-panel" id="cppPathPanel-topics" role="tabpanel" aria-labelledby="cppPathTab-topics" tabindex="0" ${selectedFilter==='topics'?'':'hidden'}>${navigation}</div><div class="learning-path-panel" id="cppPathPanel-tasks" role="tabpanel" aria-labelledby="cppPathTab-tasks" tabindex="0" ${selectedFilter==='tasks'?'':'hidden'}><p class="learning-panel-note">${e(t('learningPath.tasksNote'))}</p>${taskGroups}</div><div class="learning-path-panel" id="cppPathPanel-labs" role="tabpanel" aria-labelledby="cppPathTab-labs" tabindex="0" ${selectedFilter==='labs'?'':'hidden'}><p class="learning-panel-note">${e(t('learningPath.labsNote'))}</p><div class="learning-lab-grid">${labCards||`<p class="learning-panel-note">${e(t('learningPath.noLabs'))}</p>`}</div></div>${learningEmpty()}</section>`,'academy');
}
function lessonData(id){
  const language=prefs.courseLocale==='en'?'en':'ru';
  const gold=cpp?.goldLessons?.[language]?.[id];
  if(gold){
    const baseline=cpp.lessonsRu.lessons.find(x=>x.id===id);
    if(!baseline)return null;
    return {...baseline,title:gold.title,description:gold.lead,theory:[gold.lead],deep:gold.why,
      analogy:gold.bridge,commonMistake:gold.diagnostics?.[0]?.cause||'',
      code:gold.clarity?.laboratory.starterCode||gold.workedExamples[0].code,task:gold.clarity?.laboratory.challenge||gold.laboratory.challenge,
      hint:gold.practice[0].hint,solution:gold.laboratory.referenceCode,requirements:[],
      stdin:gold.clarity?.laboratory.stdin??gold.workedExamples[0].stdin,benchmark:null,quiz:gold.legacyQuiz||baseline.quiz,terms:gold.concepts.map(x=>[x.term,x.definition]),gold};
  }
  if(prefs.courseLocale==='en'){
    const localized=cpp.lessonsEn?.lessons?.find(x=>x.id===id);
    if(localized)return localized;
  }
  return cpp.lessonsRu.lessons.find(x=>x.id===id);
}
function glossaryDrawer(l){return termReferenceMarkup(glossaryItems(l),{uiLocale:prefs.uiLocale,contentLocale:l.gold?.locale||(prefs.courseLocale==='en'&&cpp.lessonsEn?.lessons?.some(item=>item.id===l.id)?'en':'ru')});}
function benchmarkView(l){return benchmarkMarkup(l,{uiLocale:prefs.uiLocale,locale:prefs.courseLocale})}
function lessonView(id){
  const l=lessonData(id);if(!l)return shell(`<section class="placeholder"><h1>${e(t('journey.error.lesson'))}</h1></section>`,'academy');
  const en=prefs.uiLocale==='en';const glossary=glossaryItems(l);
  const L=en?{back:'← All C++ topics',topic:'TOPIC',model:'Core model',deep:'In-depth explanation',analogy:'Analogy',mistake:'Common mistake',sandbox:'NEXUS SANDBOX',sandboxTitle:'Try the idea in code',sandboxText:'Change the example, add input and run the program. Your files and input are saved on this device.',runtimeIdle:'Nexus Runtime · ready to load',stdin:'Standard input (stdin)',run:'▶ Run',test:'✓ Test runtime',reset:'Reset example',clear:'Clear output',output:'Program output will appear here.',task:'Practical assignment',hint:'Hint',solution:'Solution',checkTitle:'Control question',check:'Check',terms:'Terminology reference',completed:'✓ Topic completed',complete:'Mark as completed',mentor:'✦ Discuss with Akronikl',focus:'Focus reading',tools:'Lesson tools'}:{back:'← Все темы C++',topic:'ТЕМА',model:'Основная модель',deep:'Углублённое объяснение',analogy:'Аналогия',mistake:'Типичная ошибка',sandbox:'NEXUS SANDBOX',sandboxTitle:'Проверьте идею в коде',sandboxText:'Измените пример, добавьте входные данные и запустите программу. Файлы и ввод сохраняются на этом устройстве.',runtimeIdle:'Nexus Runtime · готов к загрузке',stdin:'Стандартный ввод (stdin)',run:'▶ Запустить',test:'✓ Проверить среду',reset:'Вернуть пример',clear:'Очистить вывод',output:'Вывод программы появится здесь.',task:'Практическое задание',hint:'Подсказка',solution:'Решение',checkTitle:'Контрольный вопрос',check:'Проверить',terms:'Справочник терминов',completed:'✓ Тема пройдена',complete:'Отметить пройденной',mentor:'✦ Разобрать с Akronikl',focus:'Режим чтения',tools:'Инструменты урока'};
  setAkroniklContext({courseId:'cpp',lessonId:id,sectionId:l.sectionId,locale:prefs.mentorLocale});
  const st=lessonState(id);const code=st.code??l.code;const savedWorkspace=st.workspace&&Array.isArray(st.workspace.files)&&st.workspace.files.length?st.workspace:null;const workspaceFiles=savedWorkspace?.files||[{path:'main.cpp',content:code,languageId:cpp?.manifest?.language||'cpp'}];const workspaceActive=savedWorkspace?.activeFile||'main.cpp';const activeWorkspaceFile=workspaceFiles.find(file=>file.path===workspaceActive)||workspaceFiles.find(file=>file.path==='main.cpp')||workspaceFiles[0];const workspaceSource=activeWorkspaceFile?.content??code;const answers=l.quiz.answers.map((a,i)=>`<label class="answer"><input type="radio" name="quiz" value="${i}" ${st.quiz===i?'checked':''}><span>${e(a)}</span></label>`).join('');
  const sandboxInfo=l.benchmark?.sandboxModel?`<div class="sandbox-intro"><div><span class="eyebrow">${e(L.sandbox)}</span><h2>${e(l.benchmark.sandboxModel.title||L.sandboxTitle)}</h2><p>${e(l.benchmark.sandboxModel.description||L.sandboxText)}</p></div><ul>${(l.benchmark.sandboxModel.points||[]).map(x=>`<li>${e(x)}</li>`).join('')}</ul><small>${e(l.benchmark.sandboxModel.limit||'')}</small></div>`:`<div class="sandbox-intro compact"><div><span class="eyebrow">${e(L.sandbox)}</span><h2>${e(L.sandboxTitle)}</h2><p>${e(L.sandboxText)}</p></div></div>`;
  const side=l.benchmark?`<aside class="lesson-side" id="lessonSide"><section class="block sticky glass-panel"><div class="lesson-side-head"><span class="eyebrow">${e(L.tools)}</span><button id="rightRailToggle" class="icon-btn rail-toggle" title="${en?'Hide lesson tools':'Скрыть инструменты урока'}" aria-label="${en?'Hide lesson tools':'Скрыть инструменты урока'}">→</button></div><h3>Skill Graph</h3><div class="skill-mini"><strong>${en?'Strengthens':'Укрепляет'}</strong>${l.benchmark.skillGraph.strengthens.map(x=>`<code>${e(x)}</code>`).join('')}<strong>${en?'Unlocks next':'Открывает дальше'}</strong>${l.benchmark.skillGraph.unlocks.map(x=>`<code>${e(x)}</code>`).join('')}</div><h3>${en?'Understanding checklist':'Чек-лист понимания'}</h3>${l.benchmark.summary.map(x=>`<label class="summary-check"><input type="checkbox"><span>${e(x)}</span></label>`).join('')}</section></aside>`:'';
  return shell(`${glossaryDrawer(l)}<div class="lesson-floating"><button class="quick-action" id="openTerms">⌕ <span>${e(L.terms)}</span></button>${side?`<button class="quick-action ${prefs.rightRailCollapsed?'active':''}" id="rightRailQuick" title="${e(L.tools)}" aria-pressed="${prefs.rightRailCollapsed?'true':'false'}">◫ <span>${e(L.tools)}</span></button>`:''}<button class="quick-action" id="lessonFocus">◩ <span>${e(L.focus)}</span></button></div><a class="back-link" href="#course=cpp">${e(L.back)}</a><article class="lesson"><header class="lesson-head glass-panel"><span class="eyebrow">${e(L.topic)} ${String(lessonPositions.get(id)||l.order).padStart(2,'0')}${l.benchmark?' · BENCHMARK':''}</span><h1>${e(l.title)}</h1><p>${richText(l.description,glossary)}</p>${prefs.uiLocale==='en'&&(prefs.courseLocale!=='en'||(!cpp.lessonsEn?.lessons?.some(item=>item.id===id)&&!l.gold))?`<p class="learning-content-note">${e(t('learningUi.ruMaterials'))}</p>`:''}<div class="lesson-actions"><button id="completeLesson" class="btn ${st.completed?'primary':''}">${e(st.completed?L.completed:L.complete)}</button><button id="openTermsHead" class="btn">${e(L.terms)}</button><button id="askAkronikl" class="btn">${e(L.mentor)}</button></div></header><section class="lesson-grid ${side?'':'single'} ${prefs.rightRailCollapsed?'rail-collapsed':''}" id="lessonGrid"><div class="lesson-main">${l.gold?academyGoldMarkup(l.gold):`<section class="block glass-panel"><h2>${e(L.model)}</h2>${l.theory.map(p=>`<p>${richText(p,glossary)}</p>`).join('')}</section><section class="block deep glass-panel"><h2>${e(L.deep)}</h2><p>${richText(l.deep,glossary)}</p></section>${benchmarkView(l)}<section class="two-cards"><div class="block glass-panel"><h3>${e(L.analogy)}</h3><p>${richText(l.analogy,glossary)}</p></div><div class="block warning-card glass-panel"><h3>${e(L.mistake)}</h3><p>${richText(l.commonMistake,glossary)}</p></div></section>`}${l.gold?.runtimeTarget==='qt-wasm'?'':`<section class="block sandbox-block glass-panel">${sandboxInfo}<div class="codebox"><div class="codehead"><span id="codeFileLabel">${e(workspaceActive)}</span><div class="runtime-head"><span id="runtimeRoute" class="runtime-route idle">AUTO · C++</span><span id="engine" class="engine-status idle">${e(L.runtimeIdle)}</span></div></div><div class="sandbox-status" id="sandboxStatus"><span>● ${en?'Live check':'Живая проверка'}</span><span>${en?'Task checks':'Условия задания'}: —</span></div>${codeStudioMarkup({source:workspaceSource,files:workspaceFiles,activeFile:workspaceActive,entryFile:'main.cpp',locale:prefs.uiLocale,languageId:cpp?.manifest?.language||'cpp'})}<label class="stdin-label">${e(L.stdin)}<textarea id="stdin" class="stdin" autocapitalize="off" autocomplete="off" autocorrect="off">${e(st.stdin??l.stdin??'')}</textarea></label><div class="runrow"><button id="runCode" class="btn primary">${e(L.run)}</button><button id="testRuntime" class="btn">${e(L.test)}</button><button id="resetCode" class="btn">${e(L.reset)}</button><button id="clearOutput" class="btn">${e(L.clear)}</button></div><div id="output" class="output">${e(L.output)}</div></div></section>`}${l.gold?'':`<section class="block glass-panel" id="cppTask"><h2>${e(L.task)}</h2><p>${richText(l.task,glossary)}</p><details><summary>${e(L.hint)}</summary><p>${richText(l.hint,glossary)}</p></details><details><summary>${e(L.solution)}</summary><pre class="solution"><code>${e(l.solution)}</code></pre></details></section>`}${l.gold?`<details class="block glass-panel gold-legacy"><summary>${en?'Earlier knowledge check and saved answer':'Прежний контрольный вопрос и сохранённый ответ'}</summary>`:''}<section class="block glass-panel"><h2>${e(L.checkTitle)}</h2><p><strong>${e(l.quiz.question)}</strong></p><div class="answers">${answers}</div><button id="checkQuiz" class="btn">${e(L.check)}</button><div id="quizFeedback" class="quiz-feedback"></div></section>${l.gold?'</details>':''}</div>${side}</section></article>`,'academy')
}
function practicums(){
 const states=loadState().courses?.cpp?.practicums||{};
 const cards=cpp.practicumsRu.practicums.map(p=>{
  const done=new Set(states[p.id]?.tasks||[]);
  return `<section class="practicum" data-practicum-progress><header><span class="eyebrow">${e(p.after)}</span><h2>${e(p.title)}</h2><p>${e(p.goal)}</p></header>${practicumProgress(p)}<div class="task-list">${p.tasks.map((x,i)=>`<label class="checktask"><input type="checkbox" data-practicum="${e(p.id)}" data-task="${i}" ${done.has(i)?'checked':''}><span><strong>${e(x.t)}</strong><small>${e(x.d)}</small><em>${e(x.h)}</em></span></label>`).join('')}</div><details><summary>${e(t('learningUi.challenge'))}</summary><p>${e(p.challenge)}</p><pre class="solution"><code>${e(p.starter)}</code></pre></details><div class="practicum-actions"><a class="btn primary" href="#course=cpp&practicum=${encodeURIComponent(p.id)}">${e(t('learningUi.solve'))} <span aria-hidden="true">→</span></a><span>${e(t('learningUi.autosave'))}</span></div></section>`;
 }).join('');
 return shell(courseHead('practicums')+`<section class="studio-course-bridge glass-panel"><div><span class="eyebrow">C++ · CODE STUDIO</span><h2>${e(t('learningUi.practiceTitle'))}</h2><p>${e(t('learningUi.practiceText'))}</p>${learningContentNote()}</div></section><div class="practicum-stack">${cards}</div>`,'academy')
}

function projectsView(){
 const cards=cpp.projectsRu.projects.map(p=>`<article class="project-card-rich glass-panel"><div class="project-icon" aria-hidden="true">${e(p.icon)}</div><div><span class="eyebrow">${e(p.direction)} · ${e(p.level)}</span><h2>${e(p.title)}</h2><p>${e(p.pitch)}</p><details><summary>${e(t('learningUi.projectResult'))}</summary><p>${e(p.result)}</p></details><details><summary>${e(t('learningUi.projectFeatures',{count:p.features.length}))}</summary><ul>${p.features.map(x=>`<li>${e(x)}</li>`).join('')}</ul></details><details><summary>${e(t('learningUi.projectMilestones'))}</summary><ol>${p.milestones.map(x=>`<li><strong>${e(x.t)}</strong> — ${e(x.d)}</li>`).join('')}</ol></details><details><summary>${e(t('learningUi.projectStarter'))}</summary><pre class="solution"><code>${e(p.starter)}</code></pre></details><div class="project-course-actions"><a class="btn primary" href="#view=project-studio&template=${encodeURIComponent('cpp:'+p.id)}">${e(t('learningUi.projectOpen'))} <span aria-hidden="true">↗</span></a><span>${e(t('learningUi.projectCopy'))}</span></div></div></article>`).join('');
 const studio=`<section class="project-studio-teaser glass-panel ready"><span class="eyebrow">C++ · PROJECT STUDIO</span><h2>${e(t('learningUi.projectsTitle'))}</h2><p>${e(t('learningUi.projectsText'))}</p>${learningContentNote()}<div class="hero-actions"><a class="btn primary" href="#view=project-studio">${e(t('learningUi.projectsLibrary'))} <span aria-hidden="true">→</span></a></div></section>`;
 return shell(courseHead('projects')+studio+`<div class="project-stack">${cards}</div>`,'academy')
}


return {nexusSculpture,home,learningSearch,learningEmpty,practicumProgress,learningContentNote,programmingHub,practicumData,practicumView,courseProjectById,projectStudioDashboard,projectStudioProject,courseTabs,courseHead,overview,lessonData,glossaryDrawer,benchmarkView,lessonView,practicums,projectsView};
}
