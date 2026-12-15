import {createLazyAssistantBridge,assistantPageMarkup,setAkroniklContext} from '../akronikl/context.js';
import {cppProgramProgress} from '../core/storage.js';
import {codeStudioHomeMarkup,bindCodeStudioHome} from '../project-studio/code-studio-home.js';
import {accountHomePresentation} from '../core/account-home-presentation.js';
import {blankCppProjectTemplate} from '../project-studio/project-templates.js';
import {blogPreviewMarkup} from '../core/content-public.js';
import {recentProjectListMarkup} from '../core/nexus-learning-discovery.js';
import {bindCppLearningPath} from '../core/learning-path-controls.js';
import {bindGlassSelects} from '../core/glass-select.js';
import {mountInterfaceUpdate,registerUpdateParticipant} from './interface-update.js';
import {createLearningViews} from '../core/learning-views.js';
import {projectStudioDashboardMarkup,projectStudioViewMarkup} from '../project-studio/project-presentation.js';
import {bindLocalEditor} from './local-editor.js';
import {createLearningResume,continuationNote,recentProjectsMarkup} from '../core/nexus-learning-discovery.js';
import {bindNexusOrbit} from '../effects/nexus-solar-system.js';
import {languageLabel} from '../sandbox/languages.js';
import {academyCatalogMarkup,bindAcademyCatalog} from '../core/academy-catalog.js';
import {ENGINEERING_PREVIEW_COURSES,engineeringPreviewHref,isEngineeringPreview,engineeringEnabled,isEngineeringRelease,loadEngineeringPreviewCurriculum} from '../core/engineering-preview-access.mjs';
import {programmingHubMarkup} from '../core/code-hub-presentation.js';
import {bindLanguageJourneys} from '../core/nexus-language-journey.js';
import {bindLearningDiscovery,discoveryPageMarkup,focusLearningSection} from '../core/nexus-learning-discovery.js';
import {bindNexusLearningUi,bindGlossaryDrawer} from '../core/nexus-learning-ui.js';
import {shellMarkup,lockedMarkup,unlockMarkup,homeMarkup,academyMarkup,projectsMarkup,lessonMarkup,editorMarkup,visualIcon} from './offline-presentation.js';
import {blogPageMarkup,blogIndexMarkup,blogArticleMarkup,bindBlogSections} from '../core/blog-presentation.js';
import {BLOG_DRAFTS} from '../core/blog-seeds.js';
import {loadBundle,translator} from '../core/i18n.js';
import {bindNexusShell} from '../core/nexus-shell.js';
import {configureNexusAppearance,bindNexusAppearance} from '../effects/nexus-appearance.js';
import {startParticleField,updateParticleQuality} from '../effects/particles.js';
import {bindNexusStudioUi} from '../core/nexus-studio-ui.js';
import {projectCourseGroups,bindStudioProjectLibrary} from '../core/studio-project-library.mjs';
import {getCppCourse,getCatalog,getProgrammingLanguages,prepareCppGoldLesson} from '../core/course-registry.js';
import {codeStudioMarkup,bindCodeStudio} from '../sandbox/code-studio.js';
import {wasmRuntimeProvider} from '../sandbox/providers/wasm-runtime.js';
import {createVaultStore} from './local-vault.js';
import {runtimeReadiness} from './runtime-prepare.js';
import {ensureVerifiedRuntime} from './client.js';
import {memoryLabMarkup,bindMemoryLab} from '../core/memory-lab.js';
import {oopLabMarkup,bindOopLab} from '../core/oop-lab.js';
import {exerciseCopy,learningState,rememberLearningWorkspace,markTask} from './offline-learning.js';
import {graphicsWorkshopMarkup,bindGraphicsWorkshop} from '../effects/nexus-graphics-workshop.js';
import {localGraphicsAdapter} from './offline-graphics.js';
const host=document.querySelector('#offlineShell'),store=createVaultStore();
const entryURL=new URL(location.href);
if(isEngineeringPreview(entryURL)&&entryURL.searchParams.get('academyPreview')==='engineering'){
 entryURL.searchParams.delete('academyPreview');
 entryURL.hash=engineeringPreviewHref(entryURL.hash.slice(1)||'view=academy');
 history.replaceState(history.state,'',entryURL);
}
const preferenceKey='akronikl:it-nexus:prefs:v1',publicKeys=['uiLocale','courseLocale','mentorLocale','sidebarCollapsed','focusReading','effectsQuality','rightRailCollapsed','nexusAppearance'];
let storedPrefs={};try{storedPrefs=JSON.parse(localStorage.getItem(preferenceKey)||'{}')||{}}catch{}
const prefs={uiLocale:'ru',courseLocale:'ru',mentorLocale:'ru',sidebarCollapsed:false,focusReading:false,effectsQuality:'auto',...Object.fromEntries(publicKeys.filter(k=>Object.hasOwn(storedPrefs,k)).map(k=>[k,storedPrefs[k]]))};
if(!['ru','en'].includes(prefs.uiLocale))prefs.uiLocale='ru';
const savePresentation=()=>{try{localStorage.setItem(preferenceKey,JSON.stringify(Object.fromEntries(publicKeys.filter(k=>Object.hasOwn(prefs,k)).map(k=>[k,prefs[k]]))))}catch{}};
const messages=await loadBundle(prefs.uiLocale).catch(()=>({})),t=translator(messages);document.documentElement.lang=prefs.uiLocale;
host.innerHTML=shellMarkup(t,prefs);
const root=document.querySelector('#offlineApp'),saved=document.querySelector('#saveStatus');
// Здесь сохраняются только публичные настройки оформления, без identity/proof.
try{prefs.nexusAppearance??=JSON.parse(localStorage.getItem('nexus.offline.appearance.v1')||'null')}catch{}
configureNexusAppearance({read:()=>prefs,write:value=>{prefs.nexusAppearance=value;savePresentation()}});
startParticleField(prefs.effectsQuality);bindNexusAppearance(t);bindGlassSelects();
const closeMobile=()=>document.querySelector('#sidebar')?.classList.remove('open');
document.querySelector('#menuBtn').onclick=()=>document.querySelector('#sidebar').classList.toggle('open');
document.querySelector('#sidebarBackdrop').onclick=closeMobile;
document.querySelector('#sidebarCollapse').onclick=()=>{if(matchMedia('(max-width:760px)').matches)return closeMobile();prefs.sidebarCollapsed=!prefs.sidebarCollapsed;savePresentation();document.querySelector('#appShell').classList.toggle('sidebar-collapsed',prefs.sidebarCollapsed)};
bindNexusShell({translate:t,closeMobile,collapsed:()=>prefs.sidebarCollapsed});
document.querySelector('#focusMode').onclick=()=>{prefs.focusReading=!prefs.focusReading;savePresentation();document.querySelector('#appShell').classList.toggle('focus-reading',prefs.focusReading)};
document.querySelector('#uiLocale').value=prefs.uiLocale;
document.querySelector('#uiLocale').onchange=async event=>{const previous=prefs.uiLocale,value=event.target.value;if(clarityController&&!await clarityController.prepareNavigation()){event.target.value=previous;return;}await settled();prefs.uiLocale=value;savePresentation();location.reload()};
document.querySelector('#mentorLocale').value=prefs.mentorLocale;
document.querySelector('#mentorLocale').onchange=event=>{prefs.mentorLocale=event.target.value;savePresentation()};
document.querySelector('#courseLocale').value=prefs.courseLocale;
document.querySelector('#courseLocale').onchange=async event=>{const previous=prefs.courseLocale,value=event.target.value;if(clarityController&&!await clarityController.prepareNavigation()){event.target.value=previous;return;}locale=prefs.courseLocale=value;savePresentation();const p=new URLSearchParams(location.hash.slice(1));p.delete('locale');history.replaceState(null,'','#'+p);await render()};
document.querySelector('#effectsQuality').value=prefs.effectsQuality;
document.querySelector('#effectsQuality').onchange=event=>{prefs.effectsQuality=event.target.value;savePresentation();updateParticleQuality(prefs.effectsQuality)};
document.querySelectorAll('[data-nexus-solar]').forEach(el=>el.onclick=()=>{location.hash='#view=home'});
document.querySelector('.side-nav').addEventListener('click',closeMobile);

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=v=>structuredClone(v),label=v=>typeof v==='string'?v:v?.ru||v?.en||'';
let clarityController=null,disposeTerms=null,disposeOrbit=null,goldPresentation=null,session=null,data=null,course=null,catalog=null,programming=null,studio=null,graphics=null,queue=Promise.resolve(),pending=0,saveFailed=false,renderSequence=0,cppLearningFilter='topics',locale=prefs.courseLocale;
const assistantBridge=createLazyAssistantBridge({root,publicMode:true,readIdentity:()=>session,readReady:()=>root.dataset.akroniklRoute===location.hash,readRoute:()=>{const r=Object.fromEntries(new URLSearchParams(location.hash.slice(1)));if((r.lesson||r.practicum)&&!r.course)r.course='cpp';return r},readLocale:()=>prefs.mentorLocale||prefs.uiLocale,readCourseLocale:()=>['ru','en'].includes(new URLSearchParams(location.hash.slice(1)).get('locale'))?new URLSearchParams(location.hash.slice(1)).get('locale'):locale,readEditor:()=>data?root.querySelector('#editor'):null});
function save(value){
 if(!session)return Promise.reject(Error('Откройте локальную копию.'));
 pending++;saveFailed=false;saved.textContent='Сохраняем изменения на устройстве…';
 const snapshot=clone(value??data),operation=session.save(snapshot);
 queue=operation.then(result=>{
  pending--;if(result.branched)saved.textContent='Другая вкладка изменила копию. Ваши изменения сохранены в отдельной локальной копии '+result.id.slice(0,8)+'.';
  else if(!pending)saved.textContent='Сохранено на устройстве · версия '+result.revision;
  return result;
 }).catch(error=>{pending--;saveFailed=true;saved.textContent='Не удалось сохранить изменения. Не закрывайте редактор; освободите место и нажмите «Сохранить». Проекты не удалены.';throw error});
 queue.catch(()=>{});return queue;
}
async function settled(){while(true){const observed=queue;await observed;if(observed===queue&&pending===0)break}if(saveFailed)throw Error('Сначала сохраните изменения.')}
function needLocal(){if(data)return true;root.innerHTML=lockedMarkup();return false}
async function unlockView(){
 const rows=await store.list(),unlockRoute=new URLSearchParams(location.hash.slice(1)),requested=unlockRoute.get('copy'),returnToStudio=unlockRoute.get('return')==='code-studio';
 root.innerHTML=unlockMarkup(rows,requested);
 root.querySelector('form').onsubmit=async event=>{
  event.preventDefault();const button=event.target.querySelector('button');button.disabled=true;
  try{const previousHash=location.hash;session=await store.unlock(root.querySelector('#localCopy').value,root.querySelector('#localPhrase').value);data=session.read();saved.textContent='Открыта локальная копия · '+data.owner.displayName+'. Облачный вход не подтверждён.';document.querySelector('#lockLocal').hidden=false;document.querySelector('[data-local-name]').textContent=data.owner.displayName;document.querySelector('[data-local-avatar]').textContent=data.owner.displayName.slice(0,1).toLocaleUpperCase();location.hash=!!course?.curriculum?.lessons?.some(t=>t.id===unlockRoute.get('lesson'))&&requested===session.id?'#'+new URLSearchParams({...Object.fromEntries(unlockRoute),stage:unlockRoute.get('stage')||'practice',view:'lesson'}):returnToStudio?'#view=code-studio':'#view=projects';if(location.hash===previousHash&&!!course?.curriculum?.lessons?.some(t=>t.id===unlockRoute.get('lesson')))await render();}
  catch{root.querySelector('#unlockStatus').textContent='Копия не открыта. Проверьте фразу; данные не изменены.'}
  finally{const input=root.querySelector('#localPhrase');if(input)input.value='';button.disabled=false}
 };
}
function views(){
 const state=()=>data?.state||{courses:{},skills:{}},lessons=()=>state().courses?.cpp?.lessons||{},resume=createLearningResume({storage:{getItem:()=>JSON.stringify(data?.state.localResume||null)},principal:()=>data?.owner.accountId||'public-offline'});
 return createLearningViews({academyGoldMarkup:goldPresentation?.academyGoldMarkup,prefs,t,cpp:course,catalog,programming,cppLearningFilter,loadState:state,lessonState:id=>lessons()[id]||{},visualIcon,
  progress:()=>cppProgramProgress(state(),course?.curriculum),
  cppContinuation:()=>resume.continuation(course,lessons()),accountHomeCardMarkup:()=>accountHomePresentation({displayName:data?.owner.displayName,avatar:data?.owner.displayName?.slice(0,1).toLocaleUpperCase(),status:data?'Копия открыта · облачный вход не подтверждён':'Личная копия закрыта'},prefs.uiLocale,{localCopy:true,locked:!data}),shell:body=>'<div class="nexus-learning" data-nexus-learning>'+body+'</div>'});
}
function lessons(){const tab=new URLSearchParams(location.hash.slice(1)).get('tab');return tab==='practicums'?views().practicums():tab==='projects'?views().projectsView():views().overview()}

async function cppFinalPreview(route,seq){
 const language=(route.get('locale')||locale)==='en'?'en':'ru';
 const say=(ru,en)=>language==='en'?en:ru;
 const hash=location.hash,current=()=>seq===renderSequence&&location.hash===hash;
 root.innerHTML='<p role="status">'+say('Открываем итоговую работу C++…','Opening the C++ final assessment…')+'</p>';
 const [{ensureFinalStyles,documentMarkup},{TRACK_IDS},{SERVER_ACCOUNT_ORIGIN}]=await Promise.all([
  import('../course-final/view.js'),import('../course-final/contract.js'),import('../core/server-account-origin.js')
 ]);
 const [kits]=await Promise.all([
  Promise.allSettled(TRACK_IDS.map(async id=>{
   const response=await fetch(new URL('../courses/cpp/final/projects/'+id+'.json',import.meta.url),{credentials:'omit',cache:'force-cache',redirect:'error'});
   if(!response.ok)throw Error('PUBLIC_FINAL_BRIEF_UNAVAILABLE');
   const kit=await response.json();
   if (![kit.title?.[language],kit.assignment?.[language],kit.defense?.[language]].every(value=>typeof value==='string'&&value.length))throw Error('PUBLIC_FINAL_BRIEF_INVALID');
   return {id,kit};
  })),
  ensureFinalStyles().catch(()=>{})
 ]);
 if(!current())return;
 const onlineUrl=SERVER_ACCOUNT_ORIGIN+'/account/entry/#view=academy&course=cpp';
 const available=kits.filter(result=>result.status==='fulfilled').map(result=>result.value);
 const briefs=available.map(({id,kit})=>`
  <article class="final-card" data-cpp-final-brief>
   <h3>${esc(kit.title[language])}</h3>
   <details><summary>${say('Условие и критерии проекта','Project assignment and criteria')}</summary>
    <div class="final-document">${documentMarkup(kit.assignment[language])}</div>
   </details>
   <details><summary>${say('Задание для защиты','Defense assignment')}</summary>
    <div class="final-document">${documentMarkup(kit.defense[language])}</div>
   </details>
   <div class="final-actions"><button type="button" class="btn" data-cpp-final-download="${id}">${say('Скачать заготовку ZIP','Download starter ZIP')}</button></div>
   <p class="final-note" data-cpp-final-download-status role="status"></p>
  </article>`).join('');
 root.innerHTML=`<section class="final-page" data-cpp-final-preview lang="${language}">
  <a class="back-link" href="#course=cpp&locale=${language}">← ${say('Курс C++','C++ course')}</a>
  <header class="final-hero glass-panel"><h1 tabindex="-1">${say('Итоговая работа','Final assessment')}</h1>
   <p>${say('Экзамен, переносимый проект и практическая защита.','An exam, a portable project, and a practical defense.')}</p>
   <p class="final-scope">${say('Здесь можно прочитать условия и скачать публичную заготовку. Для создания и сохранения попытки, автоматической проверки и получения оценки нужен вход в Nexus при подключении к интернету.','Here you can read the assignments and download a public starter. To create or save an attempt, run assessment checks, and receive a grade, sign in to Nexus with an internet connection.')}</p>
   <div class="final-actions"><a class="btn primary" href="${esc(onlineUrl)}">${say('Войти в Nexus для итоговой работы','Sign in to Nexus for the assessment')}</a></div>
  </header>
  <section class="final-card"><h2>${say('Экзамен','Exam')}</h2>
   <p>${say('Теоретические вопросы и четыре практические работы: разбор данных, индекс и поиск, владение и замена состояния, событийное приложение Qt. Вариант открывается при создании попытки.','Theory questions and four practical tasks cover data parsing, indexing and lookup, ownership and state replacement, and an event-driven Qt application. Your variant opens when you create an attempt.')}</p>
  </section>
  <section aria-labelledby="cpp-final-tracks"><h2 id="cpp-final-tracks">${say('Проект и защита','Project and defense')}</h2>
   <p>${say('Выберите направление, прочитайте условие проекта и отдельное задание по его изменению для защиты.','Choose a track and read the project brief and the separate extension task for the defense.')}</p>
   ${kits.some(result=>result.status==='rejected')?`<p role="status">${say('Часть условий проекта недоступна. Откройте раздел при подключении к интернету, чтобы загрузить их.','Some project briefs are unavailable. Open this section with an internet connection to load them.')}</p>`:''}
   ${briefs}
  </section>
 </section>`;
 for(const {id,kit} of available){
  const button=root.querySelector('[data-cpp-final-download="'+id+'"]');
  const status=button.closest('article').querySelector('[data-cpp-final-download-status]');
  button.addEventListener('click',async()=>{
   button.disabled=true;status.textContent='';
   try{
    const {downloadPortableProject}=await import('../project-studio/portable-archive.js');
    if(current())downloadPortableProject({title:kit.title[language],
     manifest:kit.template,workspace:{entryFile:kit.template.entryFile,files:kit.template.files}});
   }catch{
    if(current())status.textContent=say('Не удалось скачать заготовку. Условие доступно выше.','Could not download the starter. The assignment is available above.');
   }finally{if(current())button.disabled=false;}
  });
 }
 root.querySelector('[data-cpp-final-preview] h1').focus();
}

function projectTemplate(title,source,id=crypto.randomUUID(),provided=null){
 const template=provided||blankCppProjectTemplate(title),stamp=new Date().toISOString();
 if(source!==undefined)template.files[0].content=source;
 return {id,title,description:template.description,languageId:'cpp',createdAt:stamp,updatedAt:stamp,origin:template.origin,manifest:{schemaVersion:1,entryFile:template.entryFile,sourceRoots:template.sourceRoots||['src'],includeRoots:template.includeRoots||['include'],testRoots:template.testRoots||['tests'],build:{profile:'wasm-debug',standard:'c++20',runtime:'auto'}},workspace:{languageId:'cpp',entryFile:template.entryFile,activeFile:template.activeFile||template.entryFile,revision:0,files:template.files},progress:{},checkpoints:[]};
}

function standaloneStudio(){
 const unlocked=data,boundSession=session;
 const assertLocal=()=>{if(!unlocked||data!==unlocked||session!==boundSession)throw Error('LOCAL_COPY_LOCKED')};
 root.innerHTML=codeStudioHomeMarkup({projects:Object.values(data?.projects||{}),recentIds:data?.state.codeStudioRecent||[],t,localMode:true,locked:!data});
 bindCodeStudioHome({mount:root,t,localMode:true,locked:!data,findProject:id=>data?.projects[id],
  onCreate:async input=>{assertLocal();const p=projectTemplate(input.title,undefined,crypto.randomUUID(),input);data.projects[p.id]=p;await save();return p},
  onOpen:async id=>{assertLocal();if(!data.projects[id])throw Error('PROJECT_NOT_FOUND');data.state.codeStudioRecent=[id,...(data.state.codeStudioRecent||[]).filter(v=>v!==id)].slice(0,10);await save();await settled();assertLocal();location.hash='#view=code-studio&project='+encodeURIComponent(id)}});
}

function projectList(){
 if(!needLocal())return;
 const projects=Object.values(data.projects),courseProjects=course.projectsRu.projects;
 root.innerHTML='<div class="nexus-project-studio" data-nexus-project-studio data-studio-project-courses="'+projectCourseGroups(projects,courseProjects)+'">'+projectStudioDashboardMarkup({projects,courseProjects,locale:prefs.uiLocale,localMode:true})+'</div>';
 root.querySelector('#psNewProject').onclick=async()=>{const title=prompt('Название проекта','Мой C++ проект');if(!title?.trim())return;const p=projectTemplate(title.trim());data.projects[p.id]=p;await save();location.hash='#view=project-studio&project='+encodeURIComponent(p.id)};
 bindStudioProjectLibrary(root.querySelector('[data-studio-library]'),prefs.uiLocale);
 bindNexusStudioUi(prefs.uiLocale);
}
async function editor(p){
 if(!needLocal())return;if(!p){root.innerHTML='<h1>Проект не найден в этой копии</h1>';return}
 const project={...p,manifest:{...p.manifest,entryFile:p.workspace.entryFile||p.workspace.files[0]?.path}};
 const definition=course.projectsRu.projects.find(x=>x.id===p.origin?.projectId);
 root.innerHTML='<div class="nexus-project-studio" data-nexus-project-studio>'+projectStudioViewMarkup({project,courseProject:definition,locale:prefs.uiLocale,localMode:true,audit:p.audit||[],...(new URLSearchParams(location.hash.slice(1)).get('view')==='code-studio'?{backHref:'#view=code-studio',backLabel:'Code Studio'}:{})})+'</div>';
 bindEditor(p);
}
function bindEditor(p,starter){studio=bindLocalEditor({root,project:p,data,save,settled,render,starter,locale:prefs.uiLocale,onDelete:()=>{location.hash=new URLSearchParams(location.hash.slice(1)).get('view')==='code-studio'?'#view=code-studio':'#view=project-studio'}});bindNexusStudioUi(prefs.uiLocale);assistantBridge.bindEditor()}
function bindLocalClarity(item,exercise,state){
 const unlocked=data,boundSession=session,editor=root.querySelector('#editor'),boundStudio=studio;
 const current=()=>data===unlocked&&session===boundSession&&editor?.isConnected&&root.querySelector('#editor')===editor;
 goldPresentation.bindClarityEditor(root,item.gold,{studio:boundStudio,isCurrent:current,
  createCopy:async(files,title,entryFile)=>{
   if(!current())throw Error('LOCAL_COPY_LOCKED');
   const p=projectTemplate(title,undefined,crypto.randomUUID(),{files,entryFile,sourceRoots:['.']});
   data.projects[p.id]=p;
   try{await save();if(!current())throw Error('LOCAL_COPY_LOCKED');return p}catch(error){if(data===unlocked)delete data.projects[p.id];throw error}
  },
  persist:async patch=>{
   if(!current())throw Error('LOCAL_COPY_LOCKED');
   const previous=clone(exercise),previousState=clone(state);
   exercise.workspace=clone(patch.workspace);exercise.stdin=patch.stdin;rememberLearningWorkspace(data,exercise);
   try{await save()}catch(error){if(data===unlocked){Object.assign(exercise,previous);for(const k of Object.keys(state))delete state[k];Object.assign(state,previousState)}throw error}
  }
 });
}
async function compiler(){
 root.innerHTML='<section class="ps-hero glass-panel"><div><span class="eyebrow">NEXUS RUNTIME</span><h1>Компилятор C++</h1><p>Подготовка загружает около 106 МБ, проверяет SHA256 всех 7 файлов и сохраняет их в IndexedDB. Готовность проверяется заново после запуска. Браузер может освободить хранилище; проекты при этом не удаляются.</p></div><span class="visual-cpp-symbol">C++</span></section><section class="block glass-panel"><h2>Подготовка к работе без сети</h2><button class="btn primary" id="prepareCompiler">Подготовить компилятор при наличии сети</button><p id="runtimeStatus" role="status">Проверяем сохранённые файлы…</p></section>';
 const status=root.querySelector('#runtimeStatus'),button=root.querySelector('button');button.disabled=true;
 const show=value=>{status.textContent=value.ready?'Компилятор полностью проверен и готов к офлайн-работе.':'Компилятор не подготовлен полностью. Нужна подготовка при наличии сети.'};
 try{show(await runtimeReadiness())}catch{status.textContent='Проверка хранилища недоступна. Готовность компилятора не подтверждена.'}
 button.onclick=async()=>{if(button.disabled)return;button.disabled=true;try{show(await runtimeReadiness({prepare:true,onProgress:p=>{status.textContent='Проверено и сохранено '+p.completed+' из '+p.total+' файлов.'}}))}catch(error){status.textContent=error.message}finally{button.disabled=false}};
 button.disabled=false;
}
async function render(){
 if(!course)return; // Bootstrap renders the current route once the shell is ready.
 const requestedCopy=new URLSearchParams(location.hash.slice(1)).get('copy');
 if((requestedCopy===null||requestedCopy===session?.id)&&await clarityController?.handleRoute?.(location.hash,locale))return;
 if(clarityController&&!await clarityController.prepareNavigation()){
  if(clarityController.restoreRouteOnSaveFailure&&root.dataset.akroniklRoute)history.replaceState(null,'',root.dataset.akroniklRoute);
  return;
 }
 clarityController?.dispose();clarityController=null;
 const route=new URLSearchParams(location.hash.slice(1));
 if(isEngineeringPreview()&&ENGINEERING_PREVIEW_COURSES.includes(route.get('course'))&&route.has('locale')){
  route.delete('locale');history.replaceState(history.state,'',engineeringPreviewHref(route));
 }
 const renderHash=location.hash,seq=++renderSequence;delete root.dataset.akroniklRoute;assistantBridge.invalidate();
 await renderCurrent(seq);
 if(seq===renderSequence&&renderHash===location.hash){root.dataset.akroniklRoute=renderHash;if(!root.querySelector('[data-akronikl-open],#askAkronikl')){const b=document.createElement('button');b.type='button';b.className='btn';b.dataset.akroniklOpen='';b.textContent='Akronikl';root.prepend(b);}}
}
async function renderCurrent(seq){
 await graphics?.flush();graphics=null;await settled();if(seq!==renderSequence)return;studio=null;const route=new URLSearchParams(location.hash.slice(1));
 disposeTerms?.();disposeTerms=null;disposeOrbit?.();disposeOrbit=null;
 updateChrome(route);
 const preview=isEngineeringPreview();
 if(preview){
  for(const link of document.querySelectorAll('#appShell a[href="#view=academy"]'))link.href=engineeringPreviewHref({view:'academy'});
 }
 if(route.get('view')==='course-final')return cppFinalPreview(route,seq);
 if(['labs','practices'].includes(route.get('view'))){root.innerHTML=discoveryPageMarkup({kind:route.get('view'),course,contentFor:id=>(locale==='en'?course.lessonsEn:course.lessonsRu).lessons.find(l=>l.id===id),projects:Object.values(data?.projects||{}),state:data?.state.courses?.cpp||{},t,locale:prefs.uiLocale,materialLocale:locale});bindLearningDiscovery(t);return}
 if(route.get('view')==='programming'){
  root.innerHTML=views().programmingHub();
  bindLanguageJourneys({tracks:programming.tracks,course,t,locale:prefs.uiLocale});const recent=root.querySelector('[data-recent-list]');if(recent){recent.removeAttribute('role');recent.innerHTML=recentProjectListMarkup(Object.values(data?.projects||{}).sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||''))).slice(0,3),t,prefs.uiLocale)}bindLearningDiscovery(t);bindNexusLearningUi(t);return;
 }
 if(route.get('view')==='academy'&&!route.has('focus')&&!route.has('tab')){
  const hash=location.hash;
  const previewModules=preview?new Map((await Promise.all(ENGINEERING_PREVIEW_COURSES.map(id=>
   loadEngineeringPreviewCurriculum(id).then(result=>[id,result.modules],()=>null)))).filter(Boolean)):undefined;
  if(seq!==renderSequence||hash!==location.hash)return;
  const academyViewFilter={category:'all',availability:'all',query:''};
  root.innerHTML=academyCatalogMarkup({catalog,cpp:course,prefs,t,academyViewFilter,visualIcon,previewModules});
  bindAcademyCatalog({prefs,t,academyViewFilter});return;
 }
 if(engineeringEnabled()&&ENGINEERING_PREVIEW_COURSES.includes(route.get('course'))){
  const hash=location.hash,active=()=>seq===renderSequence&&hash===location.hash;
  const {mountEngineeringPreview}=await import('../core/engineering-academy-preview.mjs');
  if(!active())return;
  const mounted=await mountEngineeringPreview(root,{route,locale:isEngineeringRelease()&&['ru','en'].includes(route.get('locale'))?route.get('locale'):locale,isCurrent:active,
    onLesson:setAkroniklContext,openAssistant:button=>assistantBridge.open(button)});
  if(!active()){mounted.dispose();return;}
  clarityController=mounted;return;
 }
 if(route.get('view')==='home'){root.innerHTML=views().home();const section=document.createElement('section');section.className='visual-section blog-preview';section.dataset.blogPreview='';section.innerHTML=blogPreviewMarkup(BLOG_DRAFTS);root.querySelector('.visual-account-area')?.before(section);disposeOrbit=bindNexusOrbit({catalog,locale:prefs.uiLocale,translate:t,languageCatalog:getProgrammingLanguages,languageName:id=>languageLabel(id,prefs.uiLocale),quality:()=>prefs.effectsQuality,openCategory:()=>{location.hash='#view=academy'}});return}
 if(route.get('view')==='blog'){root.innerHTML=blogPageMarkup({article:route.has('article')});const feed=root.querySelector('[data-blog-feed]'),slug=route.get('article'),post=BLOG_DRAFTS.find(p=>p.slug===slug);feed.innerHTML=slug?(post?blogArticleMarkup(post,{snapshot:true}):'<p>Статья не входит в подготовленные публичные материалы.</p>'):blogIndexMarkup(BLOG_DRAFTS,{snapshot:true});bindBlogSections(feed);return}
 if(route.get('view')==='akronikl'){root.innerHTML=assistantPageMarkup(prefs.mentorLocale||prefs.uiLocale);return}
 if(['account','feedback','admin'].includes(route.get('view'))){root.innerHTML=serverView(route.get('view'));return}
 if(route.get('view')==='offline'){root.innerHTML='<section class="ps-hero glass-panel"><div><span class="eyebrow">NEXUS · БЕЗ ИНТЕРНЕТА</span><h1>Всё для вашей работы</h1><p>Академия, редактор и личные проекты доступны на устройстве. Возвращение сети не меняет ваши файлы автоматически.</p><div class="hero-actions"><a class="btn primary" href="#view=unlock">Личная копия</a><a class="btn" href="#view=compiler">Компилятор C++</a><a class="btn" href="/account/entry/#view=offline">Подготовка и перенос в аккаунт</a></div></div></section>';return}
 if((route.has('copy')&&!(!!course?.curriculum?.lessons?.some(t=>t.id===route.get('lesson'))&&session?.id===route.get('copy')))||route.get('view')==='unlock')return unlockView();
 if(route.get('view')==='compiler')return compiler();
 if(route.get('view')==='computer-graphics'||route.get('course')==='computer-graphics'||data?.projects[route.get('project')]?.origin?.kind==='graphics-lab'){
  if(!needLocal())return;
  root.innerHTML=graphicsWorkshopMarkup(t);graphics=bindGraphicsWorkshop(t,()=>prefs.effectsQuality||'auto',localGraphicsAdapter({read:()=>data,save,settled,root}));return;
 }
 if(route.get('view')==='code-studio'&&!route.has('project'))return standaloneStudio();
 if(route.get('template')){if(!needLocal())return;const [kind,id]=route.get('template').split(':');const item=kind==='cpp'&&course.projectsRu.projects.find(p=>p.id===id);if(item){const p=exerciseCopy(data,'exercise',item);await save();location.hash='#view=project-studio&project='+encodeURIComponent(p.id);return}}
 if(route.has('project'))return editor(data?.projects[route.get('project')]);
 if(['projects','project-studio'].includes(route.get('view')))return projectList();
 const kind=route.has('lesson')?'lesson':route.has('practicum')?'practicum':'exercise';
 const lessonId=route.get('lesson');
 if(route.get('course')==='python'){
  const {mountPythonCourse}=await import('../core/python-course.mjs');
  const active=()=>seq===renderSequence;
  if(!active())return;
  root.innerHTML='<section data-python-course></section>';
  const mounted=await mountPythonCourse(root.querySelector('[data-python-course]'),{
   lessonId,stage:route.get('stage'),locale:route.get('locale')||locale,isCurrent:active,
   openAssistant:button=>assistantBridge.open(button),
  });
  if(!active()){mounted?.dispose();return;}
  clarityController=mounted;return;
 }
 if(route.get('course')==='c'){
  const {mountCCourse}=await import('../core/c-course.mjs');
  const active=()=>seq===renderSequence;
  if(!active())return;
  root.innerHTML='<section data-c-course></section>';
  const mounted=await mountCCourse(root.querySelector('[data-c-course]'),{lessonId,stage:route.get('stage'),locale:route.get('locale')||locale,readonly:true,isCurrent:active});
  if(!active()){mounted?.dispose();return;}
  clarityController=mounted;return;
 }
 if(!lessonId&&['onec','1c-enterprise'].includes(route.get('course'))){
  const courseId=route.get('course'),language=(route.get('locale')||locale)==='en'?'en':'ru';
  const final=route.get('assessment')==='final';
  const tab=final?'final':['practicums','projects'].includes(route.get('tab'))?route.get('tab'):'overview';
  const material=['tasks','labs'].includes(route.get('path'))?route.get('path'):'topics';
  const [{onecAcademyOverview},workUI,response]=await Promise.all([
   import('../courses/onec-education/candidate.mjs'),
   import('../core/academy-course-work.mjs'),
   fetch(new URL('../courses/'+courseId+'/curriculum.json',import.meta.url),{credentials:'omit'}),
  ]);
  if(!response.ok)throw Error('ONEC_CURRICULUM_UNAVAILABLE');
  const curriculum=await response.json();
  const module=final?null:route.get('module');
  const selected=curriculum.modules.some(item=>item.moduleId===module);
  const [projects,work,finalHTML]=await Promise.all([
   selected?[]:workUI.loadAcademyProjects(courseId,language),
   !selected&&(tab==='practicums'||tab==='overview'&&material!=='topics')?workUI.loadAcademyWork(courseId,language):null,
   final?(async()=>{
    const [{onecFinalReadOnlyMarkup},spec]=await Promise.all([
     import('../courses/onec-education/final-assessment.mjs'),
     fetch(new URL('../courses/'+courseId+'/final-assessment.json',import.meta.url),{credentials:'omit'}),
    ]);
    if(!spec.ok)throw Error('ONEC_FINAL_UNAVAILABLE');
    return onecFinalReadOnlyMarkup(await spec.json(),language);
   })():'',
  ]);
  if(seq!==renderSequence)return;
  const overview=document.createElement('section');overview.lang=language;
  overview.innerHTML=onecAcademyOverview(curriculum,{locale:language,module,tab,path:material,projects,work})+finalHTML;
  root.replaceChildren(overview);
  workUI.bindAcademyWorkSearch(overview,language);
  return;
 }
 // Публичное чтение 1С без подключения её личного хранилища к C++ vault.
 if(lessonId&&['onec','1c-enterprise'].includes(route.get('course'))){
  const [{CLARITY_COURSES},ui]=await Promise.all([import('../core/clarity-course-registry.mjs'),import('../core/cpp-clarity-r3-renderer.mjs')]);if(seq!==renderSequence)return;
  if(CLARITY_COURSES[lessonId]?.courseId===route.get('course')){
   const active=()=>seq===renderSequence;
   const mounted=await ui.mountClarityLesson(root,{topicId:lessonId,locale:route.get('locale')||locale,offline:true,isCurrent:active,onViewChange:view=>{if(active())root.dataset.akroniklRoute=view.hash;}});
   if(!active()){mounted?.dispose();return;}clarityController=mounted;return;
  }
 }
 if(course.curriculum.lessons.some(t=>t.id===lessonId)&&(!route.get('course')||route.get('course')==='cpp')){
  const [ui,state]=await Promise.all([import('../core/cpp-clarity-r3-renderer.mjs'),import('../core/cpp-clarity-r3-session.mjs')]);if(seq!==renderSequence)return;
  const boundSession=session,active=()=>seq===renderSequence&&session===boundSession&&(!boundSession||!!data);
  const adapter=boundSession?state.createCppVaultAdapter({topicId:lessonId,readData:()=>data,isCurrent:active,commit:async next=>{if(!active())throw Error('LOCAL_COPY_LOCKED');while(pending>0)await queue.catch(()=>{});if(!active())throw Error('LOCAL_COPY_LOCKED');const receipt=await save(next);if(!active())throw Error('LOCAL_COPY_LOCKED');data=next;if(receipt.branched){const p=new URLSearchParams(location.hash.slice(1));p.set('copy',receipt.id);history.replaceState(null,'','#'+p);}return receipt;}}):null;
  const mountedController=await ui.mountClarityLesson(root,{topicId:lessonId,locale:route.get('locale')||locale,adapter,offline:true,isCurrent:active,onViewChange:view=>{if(!active())return;assistantBridge.invalidate();root.dataset.akroniklRoute=view.hash;assistantBridge.bindEditor();},openAssistant:button=>{if(active())void assistantBridge.open(button);}});if(!active()){mountedController?.dispose();return;}clarityController=mountedController;return;
 }

 if(lessonId){await prepareCppGoldLesson(course,lessonId,locale,async()=>{goldPresentation??=await import('../core/academy-gold-presentation.js');await goldPresentation.ensureGoldStyles()});if(seq!==renderSequence)return;}
 const item=route.has('lesson')?views().lessonData(lessonId):route.has('practicum')?course.practicumsRu.practicums.find(p=>p.id===route.get('practicum')):route.has('exercise')?course.projectsRu.projects.find(p=>p.id===route.get('exercise')):null;
 if(seq!==renderSequence)return;
 if(!item){const page=await lessons();if(seq!==renderSequence)return;root.innerHTML=page;bindNexusLearningUi(t);bindLearningDiscovery(t);bindReadOnlyLearning();return}
 if(kind==='exercise'){if(!needLocal())return;const p=exerciseCopy(data,kind,item);await save();return editor(p)}
 const state=data?learningState(data,kind,item.id):{},exercise=data&&item.gold?.runtimeTarget!=='qt-wasm'?exerciseCopy(data,kind,item):null;
 root.innerHTML=kind==='lesson'?views().lessonView(item.id):views().practicumView(item.id);
 if(item.gold?.runtimeTarget==='qt-wasm'){/* GUI target requires the online Project Studio; no console workspace is created. */}else if(exercise)bindEditor(exercise,item.code||item.starter);else for(const node of root.querySelectorAll('#editor,#stdin,#runCode,#testRuntime,#resetCode,#completeLesson,[data-task]'))node.disabled=true;
 bindKnowledge(item,state);if(item.gold){goldPresentation.bindAcademyGold(root,item.gold);if(exercise)bindLocalClarity(item,exercise,state)}bindMemoryLab(item.benchmark?.interactiveMemory,locale);bindOopLab(item.benchmark?.interactiveOop,locale);
 const mark=root.querySelector('#completeLesson');if(mark&&data)mark.onclick=async()=>{state.completed=!state.completed;await save();await render()};
 for(const input of root.querySelectorAll('[data-task]'))input.onchange=()=>{if(!data)return;markTask(data,kind,item,Number(input.dataset.task),input.checked);void save().catch(()=>{})};
 bindNexusLearningUi(t);bindReadOnlyLearning();
 focusLearningSection(route.get('focus'));

}

function bindReadOnlyLearning(){
 bindCppLearningPath({root,onSelect:value=>{cppLearningFilter=value}});
 for(const button of root.querySelectorAll('[data-clarity-open]')){button.disabled=!data;if(!data)button.title=locale==='en'?'Open your local copy to edit; the lesson is available for reading.':'Откройте свою локальную копию для редактирования. Урок доступен для чтения.'}
 for(const input of root.querySelectorAll('[data-practicum][data-task]')){input.disabled=!data;if(data)input.onchange=()=>{const p=course.practicumsRu.practicums.find(x=>x.id===input.dataset.practicum);if(p){markTask(data,'practicum',p,Number(input.dataset.task),input.checked);void save().catch(()=>{})}}}
 disposeTerms=bindGlossaryDrawer(root);
}
function bindSearch(inputSelector,rowSelector,statusSelector){
 const input=root.querySelector(inputSelector);if(!input)return;
 input.oninput=()=>{const query=input.value.trim().toLocaleLowerCase('ru'),rows=[...root.querySelectorAll(rowSelector)];let visible=0;for(const row of rows){row.hidden=!row.textContent.toLocaleLowerCase('ru').includes(query);if(!row.hidden)visible++}root.querySelector(statusSelector).textContent=query?'Найдено: '+visible+' из '+rows.length:''};
}
function updateChrome(route){
 const view=route.get('view'),active=view==='code-studio'?'code-studio':view==='home'?'home':view==='projects'||route.has('project')?'projects':view==='offline'||view==='compiler'||view==='unlock'||route.has('copy')?'offline':['blog','akronikl','skills'].includes(view)?view:'academy';
 document.querySelectorAll('.side-nav a').forEach(a=>{const current=new URLSearchParams(a.hash.slice(1)).get('view')===active;a.classList.toggle('active',current);current?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
 document.querySelector('.top-title strong').textContent=t('nav.'+active);document.querySelector('#appShell').dataset.nexusRoute=location.hash;closeMobile();
}
function serverView(view){
 const name={account:'Аккаунт',blog:'Блог',feedback:'Обратная связь',admin:'Администрирование',akronikl:'Akronikl'}[view];
 return '<section class="ps-hero glass-panel"><div><span class="eyebrow">NEXUS</span><h1>'+name+'</h1><p>'+(view==='akronikl'?'AI-помощник пока не реализован. Локальный помощник также не подключён. Учебные подсказки доступны в уроках.':'Этот раздел требует подключения и проверки серверного доступа. Ваши локальные проекты и Академия доступны независимо от него.')+'</p><div class="hero-actions"><a class="btn primary" href="#view=academy&focus=cpp">Академия</a><a class="btn" href="/account/entry/">Открыть обычный Nexus</a></div></div></section>';
}
function bindKnowledge(item,state){
 const check=root.querySelector('#checkQuiz,#checkAnswer');if(check)check.onclick=()=>{const chosen=root.querySelector('input[name="quiz"]:checked'),fb=root.querySelector('#quizFeedback');if(!chosen){fb.textContent='Выберите вариант.';return}const value=Number(chosen.value),ok=value===item.quiz.correctIndex;fb.className='quiz-feedback '+(ok?'ok':'bad');fb.textContent=ok?'Верно. Основная идея понята.':'Пока нет. Вернитесь к объяснению и попробуйте ещё раз.';if(data){state.quiz=value;void save().catch(()=>{})}};
 root.querySelectorAll('.benchmark-check').forEach(button=>button.onclick=()=>{const card=button.closest('.knowledge-card'),picked=card.querySelector('input:checked'),fb=card.querySelector('.knowledge-feedback');if(!picked){fb.textContent='Выберите вариант.';return}const ok=Number(picked.value)===Number(button.dataset.answer);fb.className='knowledge-feedback '+(ok?'ok':'bad');fb.textContent=(ok?'Верно. ':'Пока нет. ')+(button.dataset.explain||'')});
}

document.querySelector('#lockLocal').onclick=async()=>{if(clarityController&&!await clarityController.prepareNavigation())return;clarityController?.dispose();clarityController=null;delete root.dataset.akroniklRoute;assistantBridge.invalidate();await graphics?.flush();graphics=null;await settled();await session?.lock();session=null;data=null;saved.textContent=t('offline.copyClosed');document.querySelector('#lockLocal').hidden=true;document.querySelector('[data-local-name]').textContent=t('offline.openCopy');document.querySelector('[data-local-avatar]').textContent=t('offline.avatar');location.hash='#view=unlock'};
function connection(){document.querySelector('#connection').textContent=t(navigator.onLine?'offline.connectionOnline':'offline.connectionOffline')}
addEventListener('online',connection);addEventListener('offline',connection);connection();
addEventListener('hashchange',()=>{void render().catch(error=>{saved.textContent=error.message})});
addEventListener('beforeunload',event=>{if(pending||saveFailed){event.preventDefault();event.returnValue=''}});
addEventListener('pagehide',()=>{clarityController?.dispose();clarityController=null;disposeTerms?.();disposeTerms=null;document.querySelector('[data-local-name]').textContent=t('offline.openCopy');document.querySelector('[data-local-avatar]').textContent=t('offline.avatar');root.replaceChildren();data=null;void session?.lock();session=null});
addEventListener('pageshow',event=>{if(event.persisted)location.reload()});
registerUpdateParticipant({isDirty:()=>saveFailed,isPending:()=>pending>0,flush:async()=>{if(clarityController&&!await clarityController.prepareNavigation())throw Error('R3_SAVE_REQUIRED');await graphics?.flush();await settled()}});
mountInterfaceUpdate();
root.innerHTML='<p role="status">'+(prefs.uiLocale==='en'?'Preparing the lesson materials…':'Подготавливаем учебные материалы…')+'</p>';

const shellReloadAttempt='nexus.offline.shell-reload-attempt.v1';
async function recoverUncontrolledReload(){
 const worker=navigator.serviceWorker;
 const navigation=performance.getEntriesByType('navigation')[0];
 if(!worker||worker.controller||navigation?.type!=='reload')return false;
 const registration=await worker.getRegistration().catch(()=>null);
 if(worker.controller||registration?.active?.state!=='activated')return false;

 // A hard refresh can bypass a registered worker for this document.
 // Reload once in the ordinary mode to rejoin its scope and run the existing proof.
 const status=document.createElement('p');
 status.setAttribute('role','status');
 status.textContent=t('offline.reloadRecovery');
 const button=document.createElement('button');
 button.type='button';
 button.className='btn primary';
 button.textContent=t('offline.reloadPage');
 button.onclick=()=>location.reload();
 root.replaceChildren(status,button);

 if(navigator.onLine){
  try{
   if(!sessionStorage.getItem(shellReloadAttempt)){
    sessionStorage.setItem(shellReloadAttempt,'pending');
    if(sessionStorage.getItem(shellReloadAttempt)==='pending')location.reload();
   }
  }catch{} // The explicit button remains available if session storage is blocked.
 }
 return true;
}

try{
 if(!await recoverUncontrolledReload()){
  await ensureVerifiedRuntime();
  try{sessionStorage.removeItem(shellReloadAttempt)}catch{}
  [course,catalog,programming]=await Promise.all([getCppCourse(),getCatalog(),getProgrammingLanguages()]);
  await render();
 }
}catch{root.textContent=prefs.uiLocale==='en'?'The lesson files could not be prepared. Check your connection and reload the page.':'Не удалось подготовить учебные материалы. Проверьте подключение и обновите страницу.'}
