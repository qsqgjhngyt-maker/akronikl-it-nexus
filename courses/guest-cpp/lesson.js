import {bindCodeStudio,codeStudioMarkup} from '../../sandbox/code-studio.js';
import {parseRuntimeError} from '../../sandbox/diagnostics.js';

const $=selector=>document.querySelector(selector);
const output=$('[data-guest-output]');
const feedback=$('[data-guest-feedback]');
const loading=$('[data-guest-loading]');
const taskButtons=[...document.querySelectorAll('[data-guest-task]')];
const run=$('[data-guest-run]');
const fileName='main.cpp';
const initialOutput='Здесь появится фактический вывод.';

async function openLesson(){
 const response=await fetch('../cpp-clarity-r3/lessons/cpp.programming-process.ru.json',{credentials:'omit'});
 if(!response.ok)throw Error('LESSON_UNAVAILABLE');
 const lesson=await response.json();
 const sections=lesson.sections;
 const example=sections.find(section=>section.id==='first-program')?.code;
 const practice=lesson.practice;
 const starter=practice.files.find(file=>file.path===fileName)?.content;
 const broken=starter?.replace(/(std::cout[^\n]*);(?=\n)/,'$1');
 if(lesson.id!=='cpp.programming-process'||!example?.source||!example.output||!starter||broken===starter||!practice.cases[0]?.output)throw Error('LESSON_INVALID');

 $('h1').textContent=lesson.title;
 const orientation=sections.find(section=>section.id==='orientation');
 $('[data-guest-explanation]').textContent=orientation.paragraphs[0];
 const tasks={
  predict:{
   title:'Предскажите вывод',
   text:'Прочитайте main.cpp. Выберите ожидаемую строку, затем запустите пример и сравните её с фактическим выводом.',
   hint:'Посмотрите, какой текст в двойных кавычках передаёт std::cout. Служебный код завершения программы находится отдельно от вывода.',
   draft:example.source,expected:example.output,
  },
  write:{
   title:practice.title,text:practice.task,hint:practice.hint,
   draft:starter,expected:practice.cases[0].output,
  },
  fix:{
   title:'Исправьте одну ошибку',
   text:'Запустите повреждённый пример. Прочитайте сообщение компилятора и поправьте одну инструкцию, чтобы снова появилось исходное приветствие.',
   hint:'Найдите строку std::cout. Точка с запятой завершает инструкцию. Иногда компилятор указывает сразу на следующую строку.',
   draft:broken,expected:example.output,
  },
 };

 const panel=$('[data-guest-content]');
 const mount=$('[data-guest-editor]');
 mount.innerHTML=codeStudioMarkup({source:example.source,entryFile:fileName});
 mount.querySelector('#codeAddFile').remove();
 mount.querySelector('#codeLoadDemo').remove();
 panel.hidden=false;
 loading.remove();
 const editor=mount.querySelector('#editor');
 const studio=bindCodeStudio({editor,fileName,indentWithTab:false});
 let active='predict';
 let onActivePage=true;
 let provider;

 function showTask(name){
  if(name!==active){
   tasks[active].draft=editor.value;
   studio.setWorkspace([{path:fileName,content:tasks[name].draft}],fileName);
   active=name;
  }
  const task=tasks[active];
  $('[data-guest-task-title]').textContent=task.title;
  $('[data-guest-task-text]').textContent=task.text;
  $('[data-guest-hint]').textContent=task.hint;
  $('[data-guest-prediction]').hidden=active!=='predict';
  $('.guest-hint').open=false;
  feedback.textContent='';
  output.textContent=initialOutput;
  taskButtons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.guestTask===active)));
 }
 taskButtons.forEach(button=>button.addEventListener('click',()=>showTask(button.dataset.guestTask)));
 showTask(active);
 addEventListener('pagehide',()=>{
  onActivePage=false;
  provider?.shutdown();
 });
 addEventListener('pageshow',()=>{onActivePage=true});

 run.addEventListener('click',async()=>{
  const prediction=$('[name=prediction]:checked')?.value;
  if(active==='predict'&&!prediction){
   feedback.textContent='Сначала выберите, что, по вашему мнению, напечатает программа.';
   $('[name=prediction]').focus();
   return;
  }
  if(!editor.value.trim()){
   feedback.textContent='В main.cpp пока нет кода.';
   editor.focus();
   return;
  }
  run.disabled=true;
  taskButtons.forEach(button=>{button.disabled=true});
  studio.clearRuntimeDiagnostics();
  feedback.textContent='';
  output.textContent='Готовим браузерную среду C++…';
  const task=tasks[active];
  const source=editor.value;
  let unsubscribe;
  try{
   if(!provider)({wasmRuntimeProvider:provider}=await import('../../sandbox/providers/wasm-runtime.js'));
   if(!onActivePage)return;
   unsubscribe=provider.subscribe(({phase,percent})=>{
    if(!onActivePage)return;
    if(phase==='toolchain')output.textContent=Number.isFinite(percent)?'Загружаем компилятор · '+Math.round(percent)+'%':'Готовим компилятор…';
    if(phase==='runner')output.textContent='Готовим среду выполнения…';
    if(phase==='compile')output.textContent='Компилируем main.cpp…';
    if(phase==='run')output.textContent='Выполняем программу…';
   });
   const result=await provider.run({languageId:'cpp',entryFile:fileName,source,stdin:''});
   if(!onActivePage)return;
   const stdout=result.stdout??'';
   output.textContent=(stdout||'Программа ничего не напечатала.\n')+
    (result.stderr?'\n'+result.stderr:'')+'\nКод завершения: '+result.exitCode;
   if(source!==editor.value){feedback.textContent='Вывод относится к коду до последних правок. Запустите новую версию.';return}
   const matches=result.exitCode===0&&stdout===task.expected;
   feedback.textContent=active==='predict'&&matches
    ?(prediction==='hello'?'Прогноз совпал с выводом. Можно перейти к своему тексту.':'Сравните выбор с выводом. Кавычки и код завершения не входят в напечатанную строку.')
    :(matches?'Вывод совпал с заданием.':'Вывод пока не совпадает с заданием. Сверьте текст, регистр и перевод строки.');
  }catch(error){
   if(!onActivePage)return;
   if(String(error?.message).startsWith('PWA_')||error.message==='VERIFIED_RUNTIME_CONTROLLER_REQUIRED'){
    output.textContent='Среда C++ ещё не готова. Проверьте подключение и попробуйте запустить код снова.';
    return;
   }
   const diagnostic=parseRuntimeError(error,source,{locale:'ru'});
   if(source===editor.value)studio.setRuntimeDiagnostics([diagnostic]);
   output.textContent=[diagnostic.title,diagnostic.explanation,diagnostic.raw].filter(Boolean).join('\n\n');
  }finally{
   unsubscribe?.();
   run.disabled=false;
   taskButtons.forEach(button=>{button.disabled=false});
  }
 });
}

openLesson().catch(()=>{
 if(loading.isConnected)loading.textContent='Урок не загрузился. Обновите страницу, чтобы попробовать снова.';
});
