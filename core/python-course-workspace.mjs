import {accountStoragePrefix, verifiedAccount} from './account-storage.js';
import {bindCodeStudio, codeStudioMarkup} from '../sandbox/code-studio.js';
import {code} from './python-course-view.mjs';
import {saveAcademyWorkProject} from './academy-course-work.mjs';

const prefix = 'akronikl:it-nexus:python-course:v1:';
const entryFile = 'main.py';
const diagnosticNames = /(?:^|\n)([A-Z][A-Za-z]*(?:Error|Exception))(?::|\s*$)/u;

export function pythonCourseStorage() {
  const identity = verifiedAccount();
  const keyPrefix = (identity ? accountStoragePrefix(identity.accountId) : '') + prefix;
  const area = () => {
    if (verifiedAccount() !== identity) throw Error('PYTHON_ACCOUNT_CHANGED');
    return identity ? globalThis.localStorage : globalThis.sessionStorage;
  };
  return {
    getItem:key=>area().getItem(keyPrefix+key),
    setItem:(key,value)=>area().setItem(keyPrefix+key,value),
  };
}

export function readPythonState(storage,key,fallback) {
  try { return JSON.parse(storage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}

export function mountPythonWorkspace({panel,task,lessonId,locale,t,storage,signal,execute,reportRun}) {
  const host = panel.querySelector('[data-python-editor-host]');
  const reference = panel.querySelector('[data-python-reference]');
  const key = 'draft:' + task.id;
  const starter = task.files?.find(item=>item.path===entryFile)?.content ?? task.starter?.source ?? '';
  let baseSnapshot;
  let draft;
  let sealed = false;
  try {
    baseSnapshot=storage.getItem(key);
    draft=JSON.parse(baseSnapshot);
    if (draft!==null && (draft.version!==1||typeof draft.source!=='string'||typeof draft.stdin!=='string')) sealed=true;
  } catch { sealed=true; }
  const files = [{path:entryFile,languageId:'python',content:!sealed&&draft ? draft.source : starter}];
  host.innerHTML = `<section class="sandbox-block" aria-label="Code Studio · Python">
    ${codeStudioMarkup({files,entryFile,locale,languageId:'python'})}
    <label class="stdin-label">${t('Входные данные программы (stdin)','Program input (stdin)')}
      <textarea class="stdin" rows="3" data-python-stdin spellcheck="false" autocapitalize="off"></textarea></label>
    <div class="runrow">
      <button class="btn primary" type="button" data-python-run>${t('Запустить мою работу','Run my code')}</button>
      <button class="btn" type="button" data-python-verify>${t('Проверить по контрольным случаям','Check against test cases')}</button>
      <button class="btn" type="button" data-python-stop hidden>${t('Остановить','Stop')}</button>
      <button class="btn" type="button" data-python-prepare>${t('Подготовить Python для офлайна','Prepare Python for offline use')}</button>
    </div>
    <p role="status" data-python-save></p>
    <p role="status" data-python-run-status></p>
    <h4>${t('Вывод программы (stdout)','Program output (stdout)')}</h4><pre data-python-output></pre>
    <div data-python-error-panel hidden><h4>${t('Диагностика (stderr)','Diagnostics (stderr)')}</h4><pre data-python-errors></pre>
      <button class="btn" type="button" data-python-explain-error hidden>${t('Разобрать ошибку с Akronikl','Discuss the error with Akronikl')}</button></div>
    <div data-python-case-results></div>
    <button class="btn" type="button" data-python-download>${t('Скачать main.py','Download main.py')}</button>
    ${verifiedAccount()?`<button class="btn" type="button" data-python-save-project>${t('Сохранить копию в «Мои проекты»','Save a copy in My projects')}</button><p data-python-project-message aria-live="polite"></p>`:''}
  </section>`;
  const editor = host.querySelector('#editor');
  const input = host.querySelector('[data-python-stdin]');
  const save = host.querySelector('[data-python-save]');
  const resultList = host.querySelector('[data-python-case-results]');
  const diagnostics = host.querySelector('[data-python-errors]');
  const explanation = host.querySelector('[data-python-explain-error]');
  host.querySelector('#codeAddFile').hidden=true;
  host.querySelector('#codeLoadDemo').hidden=true;
  input.value = !sealed && draft ? draft.stdin : task.stdin ?? '';
  let dirty = false;
  let edited = 0;
  let lastDiagnostic = null;
  let sharedDiagnostic = null;
  const setSaveStatus = () => {
    save.textContent = sealed
      ? t('Сохранение недоступно. Скачайте код перед выходом.','Saving is unavailable. Download your code before leaving.')
      : verifiedAccount()
        ? t('Черновик сохранён на этом устройстве.','Draft saved on this device.')
        : t('Черновик восстановится после обновления этой вкладки.','Your draft will return if this tab is reloaded.');
  };
  function flush() {
    if (!dirty) return true;
    if (sealed) return false;
    try {
      if (storage.getItem(key)!==baseSnapshot) throw Error('PYTHON_DRAFT_CHANGED');
      const next = JSON.stringify({version:1,source:editor.value,stdin:input.value});
      storage.setItem(key,next);
      baseSnapshot=next;
      dirty=false;
      setSaveStatus();
      return true;
    } catch {
      save.textContent=t('Не удалось сохранить черновик. Скачайте main.py или вернитесь в другую вкладку, где открыта работа.',
        'The draft could not be saved. Download main.py or return to the other tab where your work is open.');
      return false;
    }
  }
  function markDirty() {
    edited++;
    dirty=true;
    resultList.replaceChildren();
    lastDiagnostic=null;
    sharedDiagnostic=null;
    explanation.hidden=true;
    flush();
  }
  const studio = bindCodeStudio({editor,files,fileName:entryFile,locale,languageId:'python',
    sessionKey:'python:'+task.id,indentWithTab:false,
    onWorkspaceChange:(_snapshot,kind)=>{if(kind==='file-updated') markDirty();}});
  input.addEventListener('input',markDirty,{signal});
  if (draft||sealed) setSaveStatus();

  function displayReference() {
    const container=reference;
    if (container.childElementCount) return;
    container.innerHTML=`<details><summary>${t('Сравнить с эталонным решением','Compare with the reference solution')}</summary>
      <p>${t('Найдите один общий шаг в вашем решении и в эталоне.','Find one step your approach shares with the reference.')}</p>
      <div data-python-reference-code></div></details>`;
    const details=container.querySelector('details'), body=container.querySelector('[data-python-reference-code]');
    let loaded=false, loading=false;
    details.addEventListener('toggle',async()=>{
      if (!details.open||loaded||loading||!/^python\.[a-z-]+$/.test(lessonId)) return;
      loading=true;
      body.textContent=t('Открываем эталон…','Opening the reference…');
      try {
        const path=task.section?.startsWith('python-project-')?'project-solutions.json':'solutions/'+lessonId+'.json';
        const url=new URL('../courses/python/'+path,import.meta.url);
        const response=await fetch(url,{credentials:'omit',redirect:'error',signal});
        if (!response.ok) throw Error('PYTHON_REFERENCE_UNAVAILABLE');
        const data=await response.json();
        const reference=Object.hasOwn(data.solutions,task.id) ? data.solutions[task.id] : null;
        const source=path==='project-solutions.json' ? reference?.lessonId===lessonId&&reference.source :
          data.lessonId===lessonId&&reference;
        if (typeof source!=='string') throw Error('PYTHON_REFERENCE_UNAVAILABLE');
        if (signal.aborted||!details.isConnected) return;
        body.innerHTML=code(source);
        loaded=true;
      } catch {
        if (!signal.aborted) body.textContent=t('Эталон недоступен. Сверните и откройте его снова.',
          'The reference is unavailable. Close it and reopen it to retry.');
      } finally { loading=false; }
    },{signal});
  }
  function renderResult(result) {
    host.querySelector('[data-python-output]').textContent=result.stdout;
    diagnostics.textContent=result.stderr;
    host.querySelector('[data-python-error-panel]').hidden=!result.stderr;
    const name=diagnosticNames.exec(result.stderr)?.[1];
    lastDiagnostic=result.status==='runtime-error'&&name ? name : null;
    sharedDiagnostic=null;
    explanation.hidden=!lastDiagnostic;
  }

  async function run(check) {
    const source=studio.captureForPersistence().workspace.files.find(item=>item.path===entryFile)?.content ?? '';
    const version=edited;
    resultList.replaceChildren();
    await execute(host,async(runtime,progress,active)=>{
      if (!check) {
        const result=await runtime.run({source,stdin:input.value,onProgress:progress});
        if (active()&&edited===version) {
          renderResult(result);
          if (['success','runtime-error'].includes(result.status)) displayReference();
        }
        return active()&&edited!==version?'stale':result.status;
      }
      let passed=0;
      for (const row of task.cases) {
        if (!active()||edited!==version) return 'stale';
        const result=await runtime.run({source,stdin:row.input,onProgress:progress});
        if (!active()||edited!==version) return 'stale';
        renderResult(result);
        if (!['success','runtime-error'].includes(result.status)) return result.status;
        const ok=result.stdout===row.output && result.stderr===(row.stderr??'') && result.exitCode===(row.exitCode??0);
        const entry=document.createElement('p');
        entry.textContent=row.label+' · '+(ok?t('совпало','matched'):t('расхождение','differs'));
        resultList.append(entry);
        passed+=Number(ok);
      }
      if (task.cases.length) displayReference();
      reportRun?.({all:passed===task.cases.length&&passed>0});
      return passed===task.cases.length && passed>0 ? 'verified' : 'different';
    });
  }
  host.querySelector('[data-python-run]').addEventListener('click',()=>void run(false),{signal});
  host.querySelector('[data-python-verify]').addEventListener('click',()=>void run(true),{signal});
  host.querySelector('[data-python-prepare]').addEventListener('click',()=>void execute(host,async(runtime,progress)=>{
    await runtime.prepareOffline({onProgress:progress});
    return 'prepared';
  }),{signal});
  explanation.addEventListener('click',()=>{
    if (!lastDiagnostic) return;
    sharedDiagnostic=lastDiagnostic;
    reportRun?.({diagnostic:lastDiagnostic,button:explanation});
  },{signal});
  host.querySelector('[data-python-download]').addEventListener('click',()=>{
    const url=URL.createObjectURL(new Blob([editor.value],{type:'text/plain;charset=utf-8'}));
    const download=document.createElement('a');
    download.href=url;download.download=entryFile;download.click();
    setTimeout(()=>URL.revokeObjectURL(url),3000);
  },{signal});
  host.querySelector('[data-python-save-project]')?.addEventListener('click',async event=>{
    const button=event.currentTarget, message=host.querySelector('[data-python-project-message]');
    button.disabled=true;
    try {
      const project=await saveAcademyWorkProject({courseId:'python',projectId:task.id,title:task.title,
        description:task.task,languageId:'python',entryFile,
        files:[{path:entryFile,content:editor.value,languageId:'python'}]});
      if (!signal.aborted) {
        const link=document.createElement('a');
        link.href='#view=project-studio&project='+encodeURIComponent(project.id);
        link.textContent=t('Открыть сохранённую копию','Open the saved copy');
        message.replaceChildren(link);
      }
    } catch {
      if (!signal.aborted) message.textContent=t('Не удалось сохранить проект. Повторите попытку.','Could not save the project. Try again.');
    } finally { button.disabled=false; }
  },{signal});
  return {
    flush,isDirty:()=>dirty,
    getDiagnostic:()=>sharedDiagnostic,
    fillInput(value) { input.value=value; markDirty(); input.focus(); },
    recalculate:()=>studio.recalculateEditorHeight(),
    dispose:()=>studio.dispose(),
  };
}
