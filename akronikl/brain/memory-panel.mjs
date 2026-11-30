import {BRAIN_EXPLANATION_STYLES,BRAIN_MEMORY_GOAL_LENGTH,BRAIN_MEMORY_GOAL_LIMIT} from './memory.mjs';

const COPY={
  ru:{
    title:'Память наставника',
    introduction:'На этом устройстве можно сохранить учебные цели и способ объяснения. Включение памяти добровольное.',
    unavailable:'Войдите в Nexus, чтобы настроить память наставника на этом устройстве.',
    enable:'Включить память',
    disable:'Отключить и удалить записи',
    clear:'Удалить все записи',
    style:'Как объяснять',
    balanced:'Обычно',
    simple:'Простыми словами',
    'step-by-step':'Шаг за шагом',
    concise:'Кратко',
    progress:'Учитывать мои подтверждённые учебные результаты',
    progressHelp:'Akronikl сможет использовать эти результаты для учебных советов на этом устройстве.',
    goals:'Учебные цели',
    goal:'Учебная цель',
    empty:'Целей пока нет.',
    limit:'Добавлено максимальное количество целей.',
    add:'Добавить цель',
    edit:'Изменить',
    save:'Сохранить',
    cancel:'Отмена',
    remove:'Удалить',
    editGoal:'Изменить цель',
    removeGoal:'Удалить цель',
    enabled:'Память включена.',
    disabled:'Память отключена, записи удалены.',
    cleared:'Записи удалены.',
    saved:'Сохранено.',
    invalid:'Укажите учебную цель длиной до 160 символов.',
    rejected:'Изменение не удалось сохранить на этом устройстве.'
  },
  en:{
    title:'Tutor memory',
    introduction:'You can keep learning goals and a preferred explanation style on this device. Enabling memory is optional.',
    unavailable:'Sign in to Nexus to manage tutor memory on this device.',
    enable:'Enable memory',
    disable:'Disable and delete entries',
    clear:'Delete all entries',
    style:'Explanation style',
    balanced:'Standard',
    simple:'In simple terms',
    'step-by-step':'Step by step',
    concise:'Brief',
    progress:'Use my confirmed learning results',
    progressHelp:'Akronikl can use these results for study suggestions on this device.',
    goals:'Learning goals',
    goal:'Learning goal',
    empty:'No goals yet.',
    limit:'You have reached the goal limit.',
    add:'Add goal',
    edit:'Edit',
    save:'Save',
    cancel:'Cancel',
    remove:'Delete',
    editGoal:'Edit goal',
    removeGoal:'Delete goal',
    enabled:'Memory is enabled.',
    disabled:'Memory is disabled and entries were deleted.',
    cleared:'Entries deleted.',
    saved:'Saved.',
    invalid:'Enter a learning goal of up to 160 characters.',
    rejected:'The change could not be saved on this device.'
  }
};

export function ensureBrainMemoryStyles(doc=globalThis.document){
  if(!doc?.head)return null;
  const existing=doc.head.querySelector('link[data-ak-brain-memory-style]');
  if(existing)return existing;
  const link=doc.createElement('link');
  link.rel='stylesheet';
  link.href=new URL('./memory.css',import.meta.url).href;
  link.dataset.akBrainMemoryStyle='';
  doc.head.append(link);
  return link;
}

export function mountBrainMemory(container,{memory,locale='ru',onChange=()=>{}}={}){
  const doc=container.ownerDocument,win=doc.defaultView;
  ensureBrainMemoryStyles(doc);
  let language=locale==='en'?'en':'ru',editing=null,disposed=false;
  const translate=key=>COPY[language][key];
  const captions=[];
  function add(tag,parent,cls=''){
    const node=doc.createElement(tag);
    if(cls)node.className=cls;
    parent.append(node);
    return node;
  }
  function label(node,key){
    captions.push({node,key});
    node.textContent=translate(key);
    return node;
  }
  function button(parent,key){
    const node=label(add('button',parent,'ak-btn'),key);
    node.type='button';
    return node;
  }
  const root=add('section',container,'ak-brain-memory');
  root.dataset.akBrainMemory='';
  label(add('h4',root),'title');
  label(add('p',root,'ak-muted'),'introduction');
  const unavailable=label(add('p',root,'ak-muted'),'unavailable');
  const enable=button(root,'enable');
  enable.dataset.akBrainMemoryEnable='';
  const body=add('div',root,'ak-brain-memory-body');
  const styleLabel=add('label',body,'ak-setting-label');
  label(add('span',styleLabel),'style');
  const style=add('select',styleLabel);
  style.dataset.akBrainExplanation='';
  for(const value of BRAIN_EXPLANATION_STYLES)label(add('option',style),value).value=value;
  const progressLabel=add('label',body,'ak-check');
  const progress=add('input',progressLabel);
  progress.type='checkbox';
  progress.dataset.akBrainUseProgress='';
  label(add('span',progressLabel),'progress');
  label(add('p',body,'ak-muted'),'progressHelp');
  label(add('h5',body),'goals');
  const empty=label(add('p',body,'ak-muted'),'empty');
  const list=add('ul',body,'ak-brain-goals');
  list.dataset.akBrainGoals='';
  const editor=add('form',body,'ak-brain-goal-editor');
  const goalLabel=add('label',editor,'ak-setting-label');
  label(add('span',goalLabel),'goal');
  const input=add('input',goalLabel,'ak-brain-goal-input');
  input.type='text';
  input.required=true;
  input.maxLength=BRAIN_MEMORY_GOAL_LENGTH;
  input.autocomplete='off';
  input.dataset.akBrainGoalInput='';
  const editorActions=add('div',editor,'ak-brain-memory-actions');
  const submit=button(editorActions,'add');
  submit.type='submit';
  const cancel=button(editorActions,'cancel');
  const limit=label(add('p',body,'ak-muted'),'limit');
  const actions=add('div',body,'ak-brain-memory-actions');
  const clear=button(actions,'clear'),disable=button(actions,'disable');
  clear.dataset.akBrainMemoryClear='';
  disable.dataset.akBrainMemoryDisable='';
  const status=add('p',root,'ak-muted');
  status.setAttribute('role','status');
  status.dataset.akBrainMemoryStatus='';

  function resetEditor(){
    editing=null;
    input.value='';
  }
  function refresh(){
    if(disposed)return;
    const current=memory.snapshot();
    root.setAttribute('aria-label',translate('title'));
    unavailable.hidden=current.available;
    enable.hidden=!current.available||current.enabled;
    body.hidden=!current.available||!current.enabled;
    if(body.hidden){
      resetEditor();
      list.replaceChildren();
      progress.checked=false;
      style.value='balanced';
      return;
    }
    if(editing&&!current.goals.some(row=>row.id===editing))resetEditor();
    style.value=current.explanation;
    progress.checked=current.useProgress;
    const full=current.goals.length>=BRAIN_MEMORY_GOAL_LIMIT;
    empty.hidden=current.goals.length>0;
    list.hidden=current.goals.length===0;
    limit.hidden=!full||Boolean(editing);
    editor.hidden=full&&!editing;
    submit.textContent=translate(editing?'save':'add');
    cancel.hidden=!editing;
    clear.disabled=!current.goals.length&&current.explanation==='balanced'&&!current.useProgress;
    list.replaceChildren();
    current.goals.forEach((goal,index)=>{
      const row=add('li',list);
      add('p',row,'ak-brain-goal-text').textContent=goal.text;
      const buttons=add('div',row,'ak-brain-memory-actions');
      const edit=add('button',buttons,'ak-btn'),remove=add('button',buttons,'ak-btn');
      edit.type=remove.type='button';
      edit.textContent=translate('edit');
      remove.textContent=translate('remove');
      edit.setAttribute('aria-label',translate('editGoal')+' '+(index+1));
      remove.setAttribute('aria-label',translate('removeGoal')+' '+(index+1));
      edit.addEventListener('click',()=>{
        editing=goal.id;
        input.value=goal.text;
        refresh();
        input.focus();
      });
      remove.addEventListener('click',()=>apply(()=>{
        memory.removeGoal(goal.id);
        if(editing===goal.id)resetEditor();
      },'saved',input));
    });
  }
  function notify(){
    try{onChange(memory.snapshot())}catch{}
  }
  function apply(operation,message,next){
    if(disposed)return;
    try{
      operation();
    }catch(error){
      refresh();
      status.textContent=translate(error?.code==='BRAIN_MEMORY_GOAL_INVALID'?'invalid':'rejected');
      return;
    }
    refresh();
    status.textContent=translate(message);
    next?.focus();
    notify();
  }
  enable.addEventListener('click',()=>apply(()=>memory.enable(),'enabled',style));
  disable.addEventListener('click',()=>apply(()=>memory.disable(),'disabled',enable));
  clear.addEventListener('click',()=>apply(()=>{memory.clear();resetEditor()},'cleared',input));
  style.addEventListener('change',()=>apply(()=>memory.setExplanation(style.value),'saved'));
  progress.addEventListener('change',()=>apply(()=>memory.setUseProgress(progress.checked),'saved'));
  cancel.addEventListener('click',()=>{resetEditor();refresh();(editor.hidden?style:input).focus()});
  editor.addEventListener('submit',event=>{
    event.preventDefault();
    apply(()=>{
      if(editing)memory.editGoal(editing,input.value);
      else memory.addGoal(input.value);
      resetEditor();
    },'saved');
    (editor.hidden?style:input).focus();
  });
  function storageChanged(event){
    if(!memory.acceptsStorageEvent(event.key))return;
    refresh();
    notify();
  }
  win?.addEventListener('storage',storageChanged);
  refresh();
  return Object.freeze({
    refresh,
    setLocale(value){
      if(disposed)return;
      language=value==='en'?'en':'ru';
      for(const {node,key} of captions)node.textContent=translate(key);
      status.textContent='';
      refresh();
    },
    dispose(){
      if(disposed)return;
      disposed=true;
      win?.removeEventListener('storage',storageChanged);
      resetEditor();
      root.remove();
    }
  });
}
