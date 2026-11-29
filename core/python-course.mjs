import {bindAcademyLessonMenu} from './academy-lesson-menu.mjs';
import {bindAcademyWorkSearch} from './academy-course-work.mjs';
import {registerUpdateParticipant} from '../pwa/interface-update.js';
import {localize, pythonLessonMarkup, pythonOverview, stages} from './python-course-view.mjs';
import {mountPythonWorkspace, pythonCourseStorage, readPythonState} from './python-course-workspace.mjs';

const dataRoot = new URL('../courses/python/',import.meta.url);
const files = new Map();
function loadData(path) {
  if (!files.has(path)) {
    files.set(path,fetch(new URL(path,dataRoot),{credentials:'omit',redirect:'error'}).then(response=>{
      if (!response.ok) throw Error('PYTHON_COURSE_DATA_UNAVAILABLE');
      return response.json();
    }).catch(error=>{files.delete(path);throw error;}));
  }
  return files.get(path);
}

const styles = new URL('./c-course.css', import.meta.url);
const supportedStage = value => stages.some(([id])=>id===value);
const asArray = value => Array.isArray(value) ? value : [];

export async function mountPythonCourse(host,{
  lessonId, stage, locale='ru', isCurrent=()=>true, openAssistant, onDiagnostic,
}={}) {
  if (!host) return null;
  locale=locale==='en'?'en':'ru';
  stage=supportedStage(stage)?stage:'explanation';
  const t=(ru,en)=>locale==='en'?en:ru;
  const routeHash=location.hash;
  const params=new URLSearchParams(routeHash.slice(1));
  const storage=pythonCourseStorage();
  const [manifest,curriculum]=await Promise.all([loadData('manifest.json'),loadData('curriculum.json')]);
  const topics=curriculum.modules.flatMap(module=>module.topics);
  const topic=topics.find(row=>row.id===lessonId);
  const selected=curriculum.modules.find(module=>module.id===params.get('module'))?.id;
  const tab=['practicums','projects','final'].includes(params.get('tab'))?params.get('tab'):'overview';
  const path=['tasks','labs'].includes(params.get('path'))?params.get('path'):'topics';
  const section=params.get('at');
  const requestedProject=topic&&stage==='practice'&&section?.startsWith('python-project-')?section:null;
  const browseProjects=!topic&&!selected&&['projects','final'].includes(tab);
  const [lesson,work,project,courseProjects]=await Promise.all([
    topic?loadData(`lessons/${topic.id}.${locale}.json`):null,
    !topic&&!selected?loadData(`work.${locale}.json`):null,
    browseProjects?loadData(`project.${locale}.json`):null,
    browseProjects||requestedProject?loadData(`projects.${locale}.json`):[],
  ]);
  const selectedProject=courseProjects.find(item=>item.section===requestedProject&&item.lessonId===topic?.id);
  if (!isCurrent()) return null;
  if (lesson && (lesson.id!==topic.id||lesson.locale!==locale||lesson.courseId!=='python')) {
    throw Error('PYTHON_COURSE_DATA_MISMATCH');
  }
  const studied=new Set(asArray(readPythonState(storage,'studied',[])).filter(id=>topics.some(item=>item.id===id)));
  const responsesKey=`responses:${lessonId}:${locale}`;
  const responses=Object.assign(Object.create(null),readPythonState(storage,responsesKey,{}));
  host.lang=locale;
  host.toggleAttribute('data-python-lesson',Boolean(lesson));
  const style=document.createElement('link');
  style.rel='stylesheet';style.href=styles.href;
  let writable=true;
  try { storage.getItem('last-lesson'); } catch { writable=false; }
  host.innerHTML='<p class="c-route-status" role="status" data-python-route-status></p>' +
    (lesson ? pythonLessonMarkup({lesson,topics,module:curriculum.modules.find(item=>item.id===lesson.moduleId),
      locale,stage,t,responses,extraProject:selectedProject,
      assistantEnabled:Boolean(openAssistant),studied,canSave:writable}) :
      (lessonId?`<p>${t('Эта тема недоступна. Откройте программу курса.','This lesson is unavailable. Open the course outline.')}</p>`:'')+
      pythonOverview({curriculum,manifest,locale,t,selected,tab,path,work,
        project:[project,...courseProjects].filter(Boolean),studied,
        resume:readPythonState(storage,'last-lesson',null)}));
  host.prepend(style);
  if (!lesson) {
    bindAcademyWorkSearch(host,locale);
    window.scrollTo(0,0);
    host.querySelector('[data-academy-nav-heading]')?.focus({preventScroll:true});
    return {prepareNavigation:()=>true,dispose(){}};
  }

  const events=new AbortController(), {signal}=events, options={signal};
  const routeStatus=host.querySelector('[data-python-route-status]');
  const active=()=>!signal.aborted&&isCurrent();
  let disposeHelp;
  void import('./reference-learning-help.mjs').then(async({mountReferenceHelp})=>{
    if (!active()) return;
    const dispose=await mountReferenceHelp(host,{lesson,locale,isCurrent:active,courseReference:'python',
      relatedTitles:Object.fromEntries(topics.map(row=>[row.id,localize(row.title,locale)]))});
    if (!active()) dispose();else disposeHelp=dispose;
  }).catch(()=>{
    if (active()) routeStatus.textContent=t('Справочник не загрузился.','Reference did not load.');
  });
  function store(key,value) {
    try { storage.setItem(key,JSON.stringify(value));return true; }
    catch {
      routeStatus.textContent=t('Не удалось сохранить состояние урока.','Lesson state could not be saved.');
      return false;
    }
  }
  if (writable) store('last-lesson',{lessonId,stage,...(selectedProject?{section:selectedProject.section}: {})});
  bindAcademyLessonMenu(host,{locale,courseId:'python',topicId:lesson.id,title:lesson.title,
    signal,isCurrent,openAssistant,showError:message=>{routeStatus.textContent=message;}});

  const labels = {
    starting:t('Подготовка Python…','Preparing Python…'),
    success:t('Программа завершилась.','Program finished.'),
    'runtime-error':t('Python сообщил об ошибке.','Python reported an error.'),
    timeout:t('Достигнут предел времени. Проверьте условие остановки.','Time limit reached. Check your stopping condition.'),
    stopped:t('Выполнение остановлено.','Run stopped.'),
    'output-limit':t('Достигнут предел вывода.','Output limit reached.'),
    'resource-limit':t('Достигнут предел ресурсов.','Resource limit reached.'),
    verified:t('Все контрольные случаи совпали.','All test cases matched.'),
    different:t('Есть расхождения. Сравните ожидаемый и фактический вывод.','Some cases differ. Compare expected and actual output.'),
    prepared:t('Python готов к работе без сети на этом устройстве.','Python is ready for offline use on this device.'),
    stale:t('Код изменился. Запустите текущую версию.','The code changed. Run the current version.'),
  };
  let runtime, running=null;
  async function execute(scope,operation) {
    const status=scope.querySelector('[data-python-run-status]');
    if (!active()) return;
    if (running) {
      status.textContent=t('Дождитесь текущего запуска или остановите его.','Wait for the current run or stop it.');
      return;
    }
    const run={cancelled:false, scope, executing:false};
    running=run;
    const stop=scope.querySelector('[data-python-stop]');
    const buttons=scope.querySelectorAll('[data-python-run], [data-python-verify], [data-python-prepare], [data-python-example]');
    buttons.forEach(button=>button.disabled=true);
    stop.hidden=false;
    status.textContent=labels.starting;
    try {
      if (!runtime) {
        const {createPythonRuntime}=await import('./python-runtime.mjs');
        if (!active()||run.cancelled) { if (active()) status.textContent=labels.stopped;return; }
        runtime=createPythonRuntime();
      }
      const stepActive=()=>active()&&running===run&&!run.cancelled;
      const progress=event=>{
        if (!stepActive()) return;
        if (typeof event?.loadedBytes==='number'&&event.totalBytes>0) {
          status.textContent=labels.starting+' '+Math.floor(100*event.loadedBytes/event.totalBytes)+'%';
        }
      };
      run.executing=true;
      const result=await operation(runtime,progress,stepActive);
      if (active()) status.textContent=labels[run.cancelled?'stopped':result] ??
        t('Выполнение завершено.','Execution ended.');
    } catch (error) {
      const message = error.code==='PYTHON_RUNTIME_OFFLINE_STORAGE'
        ? t('Браузер не сохранил Python для работы без сети. Попробуйте ещё раз после проверки хранилища сайта.',
          'The browser could not store Python for offline use. Check site storage and try again.')
        : t('Не удалось подготовить или запустить Python. Проверьте сеть и повторите попытку.',
          'Python could not be prepared or run. Check your connection and try again.');
      if (active()) status.textContent=run.cancelled?labels.stopped:message;
    } finally {
      if (running===run) running=null;
      buttons.forEach(button=>button.disabled=false);
      stop.hidden=true;
    }
  }

  let workspace, workspacePanel, workWindow, openingWork=false;
  const tasks=new Map([...lesson.practices,lesson.lab,lesson.project,selectedProject]
    .filter(Boolean).map(task=>[task.id,task]));
  function useCaseInput(input) {
    if (typeof input!=='string') return;
    workWindow.showEditor();
    workspace.fillInput(input);
  }
  async function openWorkWindow(panel,button,input) {
    if (!panel||openingWork||!active()) return;
    if (workWindow) {
      if (workspacePanel===panel) useCaseInput(input);
      return;
    }
    const status=panel.querySelector('[data-python-work-status]');
    if (workspacePanel!==panel&&(running||workspace?.flush()===false)) {
      status.textContent=running
        ? t('Дождитесь завершения текущего запуска.','Wait for the current run to finish.')
        : t('Сначала сохраните открытый черновик.','Save the current draft first.');
      return;
    }
    const editorHost=panel.querySelector('[data-python-editor-host]');
    openingWork=button.disabled=true;
    status.textContent='';
    try {
      const {ensureGoldStyles,openGoldWorkspace}=await import('./academy-gold-presentation.js');
      await ensureGoldStyles();
      if (!active()) return;
      if (workspacePanel!==panel) {
        workspace?.dispose();
        workspacePanel?.querySelector('[data-python-editor-host]').replaceChildren();
        workspace=workspacePanel=null;
        workspace=mountPythonWorkspace({panel,task:tasks.get(panel.dataset.pythonWork),lessonId,
          locale,t,storage,signal,execute,reportRun:details=>{
            if (details.diagnostic&&onDiagnostic&&(!workWindow||workWindow.close(false))) {
              onDiagnostic(details.diagnostic,details.button);
            }
          }});
        workspacePanel=panel;
      }
      editorHost.hidden=false;
      workWindow=openGoldWorkspace(host,button,{lessonId,locale},{
        workspace:editorHost,
        task:panel.querySelector('[data-python-work-task]'),
        taskAdditions:[panel.querySelector('[data-python-work-checks]')],
        moveTask:true, mobilePanel:'task', bindTask:null, beforeClose:workspace.flush,
        onShowEditor:workspace.recalculate,
        onClose:()=>{editorHost.hidden=true;workWindow=null;},
      });
      if (workWindow) useCaseInput(input);
    } catch {
      if (active()) status.textContent=t('Не удалось открыть рабочее окно. Повторите попытку.',
        'The work window could not be opened. Try again.');
    } finally {
      if (!workWindow) editorHost.hidden=true;
      openingWork=button.disabled=false;
    }
  }
  let unsavedExample=false;
  host.querySelectorAll('[data-python-experiment]').forEach(experiment=>{
    const panel=experiment.closest('.c-panel');
    const index=Number(panel.querySelector('[data-python-example]').dataset.pythonExample);
    const script=lesson.sections[index].code;
    const key='example:'+lessonId+':'+index;
    const previous=readPythonState(storage,key,null);
    const source=experiment.querySelector('[data-python-example-source]');
    const input=experiment.querySelector('[data-python-example-stdin]');
    if (typeof previous?.source==='string'&&typeof previous?.stdin==='string') {
      source.value=previous.source;input.value=previous.stdin;
    }
    const remember=()=>{
      unsavedExample=!store(key,{source:source.value,stdin:input.value});
    };
    experiment.addEventListener('input',remember,options);
    experiment.querySelector('[data-python-example-reset]').addEventListener('click',()=>{
      source.value=script.source;input.value=script.stdin;
      remember();source.focus();
    },options);
  });
  host.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if (!button) return;
    if (button.matches('[data-python-open-work]')) void openWorkWindow(button.closest('[data-python-work]'),button);
    if (button.matches('[data-python-case]')) {
      const panel=button.closest('[data-python-work]')??workspacePanel;
      const row=tasks.get(panel?.dataset.pythonWork)?.cases[Number(button.dataset.pythonCase)];
      if (row) void openWorkWindow(panel,button,row.input);
    }
    if (button.matches('[data-python-stop]')&&running) {
      running.cancelled=true;
      if (running.executing) runtime?.stop();
    }
    if (button.matches('[data-python-example]')) {
      const script=lesson.sections[Number(button.dataset.pythonExample)]?.code;
      if (!script) return;
      const scope=button.closest('.c-panel');
      const experiment=scope.querySelector('[data-python-experiment]');
      const source=experiment.open?experiment.querySelector('[data-python-example-source]').value:script.source;
      const stdin=experiment.open?experiment.querySelector('[data-python-example-stdin]').value:script.stdin;
      void execute(scope,async(instance,progress,isActive)=>{
        const result=await instance.run({source,stdin,onProgress:progress});
        if (isActive()) {
          const output=scope.querySelector('[data-python-output]'), errors=scope.querySelector('[data-python-errors]');
          output.textContent=result.stdout;output.hidden=false;
          errors.textContent=result.stderr;errors.hidden=!result.stderr;
        }
        return result.status;
      });
    }
    if (button.matches('[data-python-jump]')) moveTo('python-part-'+button.dataset.pythonJump);
    if (button.matches('[data-python-complete]')&&workspace?.flush()!==false) {
      const saved=new Set(asArray(readPythonState(storage,'studied',[])));
      saved.add(lesson.id);
      if (store('studied',[...saved])) {
        button.setAttribute('aria-pressed','true');
        button.textContent=t('Отмечен изученным','Marked as studied');
      }
    }
  },options);
  let unsavedResponses=false;
  host.querySelectorAll('[data-python-question]').forEach(panel=>{
    const item=lesson.selfcheck[Number(panel.dataset.pythonQuestion)];
    function remember(value) {
      responses[item.id]=value;
      unsavedResponses=!store(responsesKey,responses);
    }
    panel.addEventListener('change',event=>{
      if (event.target.type==='radio') remember(Number(event.target.value));
    },options);
    panel.querySelector('[data-python-response]')?.addEventListener('input',event=>remember(event.target.value),options);
    panel.querySelector('[data-python-check]')?.addEventListener('click',()=>{
      const value=responses[item.id];
      panel.querySelector('[data-python-feedback]').textContent=Number.isInteger(value)
        ? (Array.isArray(item.feedback)?item.feedback[value]:item.feedback) ??
          (value===item.correct?t('Верно.','Correct.'):t('Попробуйте ещё раз.','Try again.'))
        : t('Сначала выберите ответ.','Choose an answer first.');
    },options);
  });

  const context=host.querySelector('header.academy-lesson-context');
  const topbar=document.querySelector('.topbar');
  function measure() {
    host.style.setProperty('--c-shell-top',(topbar?.offsetHeight??0)+'px');
    host.style.setProperty('--c-context-height',context.offsetHeight+'px');
  }
  measure();
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;
  observer?.observe(context);if (topbar) observer?.observe(topbar);
  const unreg=registerUpdateParticipant({isDirty:()=>unsavedExample||unsavedResponses||workspace?.isDirty(),flush:()=>workspace?.flush()});
  function moveTo(id) {
    const target=document.getElementById(id);
    if (!target||!host.contains(target)) return false;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'start'});
    return true;
  }
  const anchor=params.get('at');
  if (!anchor||!moveTo(stage==='explanation'?'python-part-'+anchor:anchor)) {
    window.scrollTo(0,0);
    host.querySelector('[data-python-heading]').focus({preventScroll:true});
  }
  return {
    getDiagnostic:()=>active()?workspace?.getDiagnostic():null,
    prepareNavigation() {
      if (workspace?.flush()!==false&&!unsavedExample&&!unsavedResponses) return true;
      history.replaceState(null,'',routeHash);
      routeStatus.textContent=t('Сохранение не удалось. Работа открыта в редакторе.',
        'Saving failed. Your work is still open in the editor.');
      routeStatus.scrollIntoView({block:'center'});
      return false;
    },
    dispose() {
      events.abort();observer?.disconnect();unreg();disposeHelp?.();workWindow?.dispose();workspace?.dispose();runtime?.dispose();
    },
  };
}
