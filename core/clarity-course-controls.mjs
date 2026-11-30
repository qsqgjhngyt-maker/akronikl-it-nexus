// Явные действия ученика используют существующие отметки/попытки.
// Смена раздела, runtime PASS и самоотчёт не создают завершение автоматически.
import {REFERENCE_IDS} from './reference-course-routes.mjs';
import {answerIsChecked} from './cpp-clarity-r3-state.mjs';
export function mountCourseControls(root,{lesson,adapter,session,isCurrent,onSaved=()=>{},onLearningActivity=()=>{}}){
 const en=lesson.locale==='en',say=(ru,enText)=>en?enText:ru,control=new AbortController();
 const host=root.querySelector('[data-course-progress]'),check=root.querySelector('[data-course-checkpoint]');
 if(!host||!adapter)return()=>{};
 const entry=()=>adapter.read().entry||{},cpp=lesson.courseId==='cpp';
 const button=(parent,text,run)=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=text;parent.append(b);b.addEventListener('click',async()=>{if(!isCurrent())return;b.disabled=true;try{await session.flush();if(!isCurrent())return;await run();if(!isCurrent())return;render();onSaved();}catch{if(isCurrent())status.textContent=say('Отметка не сохранена. Проверьте ответы и подтверждение практики; ваша работа остаётся открытой.','The mark was not saved. Check your answers and practice confirmation; your work remains open.');}finally{if(isCurrent())b.disabled=false;}},{signal:control.signal});return b;};
 const status=document.createElement('p');status.setAttribute('role','status');host.append(status);
 function render(){if(!isCurrent())return;const value=entry();status.textContent=(value.completed?say('Сохранённая отметка прохождения есть. ','A saved completion mark exists. '):say('Урок ещё не отмечен пройденным. ','No completion mark yet. '))+(Array.isArray(value.attempts)?say('Сохранённых попыток: ','Saved attempts: ')+value.attempts.length+'. ':'')+say('Это ваш учёт работы, а не подтверждение понимания преподавателем.','This records your work; it is not a teacher’s assessment of understanding.');}
 render();
 if(REFERENCE_IDS.includes(lesson.id)){
  const note=document.createElement('p');note.dataset.referencePriorProgress='';note.textContent=say('Прежние попытки и личные отметки сохранены. Они не являются проверкой нового задания этой редакции.','Earlier attempts and personal marks are retained. They do not verify the new task in this edition.');host.prepend(note);
 }
 if(cpp&&adapter.progress){
  button(host,say('Изменить мою отметку прохождения','Change my completion mark'),async()=>{
   let marked=false;
   await adapter.progress(old=>{marked=!old.completed;return {completed:marked};});
   if(marked&&isCurrent())onLearningActivity('completion','practice','studied');
  });
 }
 if(!cpp&&lesson.assessment&&adapter.recordAttempt&&adapter.complete){
  const qs=lesson.selfcheck.filter(q=>q.kind!=='free');
  button(check||host,say('Сохранить попытку самопроверки','Save self-check attempt'),async()=>{
   const selected=qs.map(q=>session.draft.answers[q.id]);
   const answers=selected.map(answer=>answer?.value);
   if(answers.some((a,i)=>!Number.isInteger(a)||a<0||a>=qs[i].options.length))throw Error('ANSWERS_REQUIRED');
   const {contentRevision,sharedRefs}=lesson.assessment;
   const separatelyChecked=selected.every(answer=>answerIsChecked(answer,contentRevision));
   const saved=await adapter.recordAttempt(lesson.assessment.quiz,answers,{contentRevision,sharedRefs});
   const passed=saved?.lessons?.[lesson.id]?.attempts?.at(-1)?.grade?.passed;
   if(!separatelyChecked&&typeof passed==='boolean'&&isCurrent())onLearningActivity('selfcheck','selfcheck',passed?'pass':'fail');
  });
  const label=document.createElement('label'),attest=document.createElement('input');attest.type='checkbox';label.append(attest,document.createTextNode(say(' Я выполнил практику в своей учебной среде и сохранил результат.',' I completed the practice in my learning environment and saved the result.')));host.append(label);
  button(host,say('Отметить выполненным по самоотчёту','Mark complete by self-report'),async()=>{
   await adapter.complete(attest.checked,lesson.assessment.contentRevision);
   if(isCurrent())onLearningActivity('completion','practice','studied');
  });
 }
 return()=>control.abort();
}
