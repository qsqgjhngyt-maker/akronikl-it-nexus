import {courseBackMarkup, courseHeroMarkup, courseContinueMarkup} from './academy-course-header.mjs';
import {courseNavigationMarkup} from './academy-course-navigation.mjs';
import {academyLessonMenuToggle, academyLessonMenuPanel, academyLessonResourcesMarkup} from './academy-lesson-menu.mjs';
import {academyPracticeHelpMarkup, academyRecallMarkup, academyWorkspaceAction} from './academy-practice-help.mjs';
import {academyCourseSections, academyCourseWorkMarkup} from './academy-course-work.mjs';

export const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]));
export const localize = (value, locale) => typeof value === 'string' ? value : value?.[locale] ?? '';
export const stages = [
  ['explanation', 'Объяснение', 'Explanation'],
  ['selfcheck', 'Самопроверка', 'Self-check'],
  ['practice', 'Практика', 'Practice'],
];
export function pythonHref(locale, fields={}) {
  return '#' + new URLSearchParams({course:'python',locale,...fields});
}

const link = (href,label,primary=false) => `<a class="btn${primary?' primary':''}" href="${escape(href)}">${escape(label)}</a>`;
export const code = source => `<pre><code>${escape(source)}</code></pre>`;
const bullets = entries => entries.length ? `<ul>${entries.map(row=>`<li>${escape(row)}</li>`).join('')}</ul>` : '';

export function pythonOverview({curriculum,manifest,locale,t,selected,tab,path,work,project,resume,studied}) {
  let topicNumber = 0;
  const modules = curriculum.modules.map((module,index)=>({
    id:module.id,title:localize(module.title,locale),number:index+1,
    description:(module.goals?.[locale]??[]).join(' '),criterion:localize(module.completion,locale),
    topics:module.topics.map(topic=>({
      id:topic.id,title:localize(topic.title,locale),number:++topicNumber,
      href:pythonHref(locale,{lesson:topic.id}),completed:studied.has(topic.id),
    })),
  }));
  const outline = courseNavigationMarkup({locale,modules,selectedModule:selected,includeStyles:true,
    overviewHref:pythonHref(locale),moduleHref:module=>pythonHref(locale,{module})});
  if (selected) return outline;
  const topics = modules.flatMap(module=>module.topics);
  const taskCount = topics.reduce((sum,topic)=>sum+(work[topic.id]?.assignments?.length??0),0);
  const labCount = topics.filter(topic=>work[topic.id]?.lab).length;
  const last = topics.find(topic=>topic.id===resume?.lessonId);
  const start = last ?? topics[0];
  const projectRows = Array.isArray(project) ? project : project ? [project] : [];
  const projects = projectRows.map(item=>({
    title:item.title,description:item.task,lesson:item.lessonId??'python.decomposition',
    criterion:item.criterion,section:item.section??'academy-project',stage:'practice',final:item.final??true,
    steps:item.related?.map(step=>({title:step.title,lesson:step.lesson,section:step.section,stage:'explanation'})),
  })).filter(item=>topics.some(topic=>topic.id===item.lesson));
  return courseHeroMarkup({id:'python',locale,title:localize(manifest.title,locale),
    description:localize(manifest.description,locale),symbol:'Py',
    facts:[[topics.length,t('Темы','Lessons')],[labCount,t('Лабораторные','Labs')],
      [manifest.projectCount??Math.max(1,projects.length),t('Учебные проекты','Course projects')]],
    progress:{done:studied.size,total:topics.length}}) +
    academyCourseSections({course:'python',locale,active:tab}) +
    (tab==='overview' ? courseContinueMarkup({locale,title:start.title,visited:Boolean(last),
      href:pythonHref(locale,{lesson:start.id,stage:last?resume.stage:'explanation',
        ...(last&&resume.stage==='practice'&&typeof resume.section==='string'&&resume.section.startsWith('python-project-')
          ? {at:resume.section} : {})}),
      stage:last&&resume.section?t('Учебный проект','Course project'):
        last?stages.find(([id])=>id===resume.stage)?.[locale==='en'?2:1]:''}) : '') +
    academyCourseWorkMarkup({course:'python',locale,modules,outline,work,projects,tab,path,
      counts:{tasks:taskCount,labs:labCount}});
}

const dataPair = (t, input, output) => `<div class="c-case-pair">
  <div><h4>${t('Входные данные','Input')}</h4>${input ? code(input) : `<p>${t('Без ввода','No input')}</p>`}</div>
  <div><h4>${t('Ожидаемый вывод','Expected output')}</h4>${output ? code(output) : `<p>${t('Без вывода','No output')}</p>`}</div>
</div>`;

function explanation({lesson,t}) {
  const teaching = lesson.teaching ?? {};
  const sections = lesson.sections;
  const firstExample = sections.find(item=>item.code);
  const contents = `<details class="c-panel c-contents" open><summary>${t('В этом уроке','In this lesson')}</summary>
    <nav aria-label="${t('Содержание объяснения','Explanation contents')}"><ol>${sections.map(item=>
      `<li><button class="c-section-link" type="button" data-python-jump="${escape(item.id)}">${escape(item.title)}</button></li>`).join('')}</ol></nav></details>`;
  const prediction = question => question?.prompt ? `<div class="c-reasoning"><h3>${t('Сначала предскажите','Predict first')}</h3>
    <p>${escape(question.prompt)}</p></div>` : '';
  const label = [t('Шаг','Step'),t('Состояние','State'),t('Наблюдение','Observation'),t('Причина','Reason')];
  const rendered = sections.map((item,index)=>{
    const script = item.code;
    const trace = item.trace?.length ? `<ol class="c-trace">${item.trace.map(row=>`<li><dl>${row.map((cell,i)=>
      `<div><dt>${label[i]??''}</dt><dd>${escape(cell)}</dd></div>`).join('')}</dl></li>`).join('')}</ol>` : '';
    const steps = item.steps?.length ? `<ol>${item.steps.map(step=>`<li>${escape(step)}</li>`).join('')}</ol>` : '';
    return `<section class="c-panel" id="python-part-${escape(item.id)}" tabindex="-1">
      <p class="c-step-count">${t('Шаг','Step')} ${index+1} / ${sections.length}</p><h2>${escape(item.title)}</h2>
      ${item.id==='transfer'
        ? `<p>${escape(item.paragraphs[0])}</p><details><summary>${t('Сверить наблюдение','Compare your observation')}</summary>
            <p>${escape(item.paragraphs[1])}</p></details>`
        : item.paragraphs.map(paragraph=>`<p>${escape(paragraph)}</p>`).join('')}
      ${script ? `${item===firstExample?prediction(teaching.predict):''}
        ${code(script.source)}
        ${script.stdin ? `<p>${t('Ввод примера','Example input')}</p>${code(script.stdin)}` : ''}
        <details data-python-experiment>
          <summary>${t('Изменить пример','Edit the example')}</summary>
          <label>${t('Код примера (main.py)','Example code (main.py)')}
            <textarea rows="7" spellcheck="false" autocapitalize="off" data-python-example-source>${escape(script.source)}</textarea></label>
          <label>${t('Ввод примера (stdin)','Example input (stdin)')}
            <textarea rows="2" spellcheck="false" autocapitalize="off" data-python-example-stdin>${escape(script.stdin)}</textarea></label>
          <button type="button" class="btn" data-python-example-reset>${t('Вернуть исходный пример','Restore the original example')}</button>
        </details>
        <button type="button" class="btn" data-python-example="${index}">${t('Запустить пример','Run example')}</button>
        <button class="btn" type="button" data-python-stop hidden>${t('Остановить','Stop')}</button>
        <p role="status" data-python-run-status></p><pre data-python-output hidden></pre><pre data-python-errors hidden></pre>
        <details><summary>${t('Сверить результат и разобрать шаги','Compare the result and trace the steps')}</summary>
          ${dataPair(t,script.stdin,script.output)}${script.stderr?code(script.stderr):''}${steps}${trace}
          ${item===firstExample&&teaching.predict?.answer ? `<p>${escape(teaching.predict.answer)}</p>` : ''}
        </details>` : steps+trace}</section>`;
  }).join('');
  const prerequisites=lesson.prerequisites.map(value=>value.text??value);
  const sources = new Map();
  for (const term of lesson.terms ?? []) {
    const {url, section} = term.source ?? {};
    if (section && /^https:\/\//.test(url) && !sources.has(url)) sources.set(url, section);
  }
  const bibliography = [...sources].map(([url, section]) =>
    `<li><a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(section)}</a></li>`).join('');
  return `<div class="c-reading">${contents}<div><header class="c-intro"><h2>${escape(lesson.title)}</h2>
    ${teaching.scene?`<p class="c-intro-scene">${escape(teaching.scene)}</p>`:''}<p>${escape(lesson.goal)}</p>
    ${prerequisites.length?`<h3>${t('Что пригодится','What you will use')}</h3>${bullets(prerequisites)}`:''}</header>${rendered}
    ${(lesson.diagnosticExercises??[]).map(item=>`<section class="c-panel"><h2>${t('Прочитайте сообщение об ошибке','Read the error message')}</h2>
      ${item.prompt?`<p>${escape(item.prompt)}</p>`:''}${code(item.source)}
      <details><summary>${t('Сверить диагностику','Compare the diagnostic')}</summary>
      ${code(Array.isArray(item.stderrIncludes)?item.stderrIncludes.join('\n'):item.stderrIncludes)}
      ${item.explanation?`<p>${escape(item.explanation)}</p>`:''}</details></section>`).join('')}
    ${academyLessonResourcesMarkup(lesson.locale,{sources:bibliography?`<ul>${bibliography}</ul>`:''})}
  </div></div>`;
}

function selfcheck({lesson,locale,t,responses}) {
  return lesson.selfcheck.map((item,index)=>{
    const rule = lesson.sections.find(section=>section.id===item.recall);
    const response = responses[item.id];
    return `<section class="c-panel" data-python-question="${index}"><h2>${escape(item.prompt)}</h2>
      ${item.code?code(item.code.source??item.code):''}
      ${rule?academyRecallMarkup({locale,title:rule.title,rule:rule.paragraphs[0],
        explanationUrl:pythonHref(locale,{lesson:lesson.id,at:rule.id})}):''}
      ${item.options?.length?`<fieldset><legend>${t('Выберите ответ','Choose an answer')}</legend>
        ${item.options.map((option,position)=>`<label class="c-option"><input type="radio" name="python-choice-${index}" value="${position}"${position===response?' checked':''}> ${escape(option)}</label>`).join('')}
        </fieldset><button type="button" class="btn" data-python-check>${t('Проверить ответ','Check answer')}</button><p role="status" data-python-feedback></p>`
        : `<label class="c-written-answer">${t('Ваше объяснение','Your explanation')}<textarea rows="4" data-python-response>${escape(response)}</textarea></label>
          <details><summary>${t('Сверить объяснение','Compare explanations')}</summary><p>${escape(item.feedback)}</p></details>`}</section>`;
  }).join('');
}

function workMarkup({task,lesson,locale,t,anchor,project}) {
  const theory = lesson.sections.find(item=>item.id===task.returnAnchor) ?? lesson.sections[0];
  const hints = task.hints ?? [];
  return `<article class="c-panel python-work" id="${anchor}" data-python-work="${escape(task.id)}" tabindex="-1">
    <section data-python-work-task>
    <h2>${escape(task.title)}</h2><p>${escape(task.task)}</p>
    <dl class="c-task-contract">${[
      [t('Ввод','Input'),task.input??task.passport?.input],
      [t('Вывод','Output'),task.output??task.passport?.output],
      [t('Ограничения','Constraints'),task.constraints??task.passport?.constraints],
    ].filter(([,value])=>value).map(([label,value])=>`<dt>${label}</dt><dd>${escape(value)}</dd>`).join('')}</dl>
    ${bullets(task.criteria??[])}
    ${task.steps?.length?`<details><summary>${t('Порядок работы','Work plan')}</summary>
      ${bullets(task.steps.map(step=>step.action??step))}</details>`:''}
    ${academyPracticeHelpMarkup({locale,title:theory.title,rule:theory.paragraphs[0],
      explanationUrl:pythonHref(locale,{lesson:lesson.id,at:theory.id}),
      start:hints[0]??task.hint,hint:hints[1],diagnosis:hints[2]??task.passport?.errors})}
    </section>
    ${academyWorkspaceAction({locale,id:anchor+'-work-description',title:task.title,action:'data-python-open-work'})}
    <p class="c-route-status" role="status" data-python-work-status></p>
    <div data-python-editor-host hidden></div>
    <section data-python-work-checks>
    <h3>${t('Как проверить свою работу','How to check your work')}</h3>
    ${task.cases.map((row,index)=>`<details class="c-test"><summary>${escape(row.label)}</summary>
      ${dataPair(t,row.input,row.output)}
      <button class="btn" type="button" data-python-case="${index}">${t('Подставить этот ввод','Use this input')}</button></details>`).join('')}
    <div data-python-reference></div>
    ${project&&task.id==='python.foundation-task-manager'?`<p>${t('В проекте задачи хранятся до завершения программы.','Tasks are kept until the program exits.')}</p>`:''}
    </section>
  </article>`;
}

function localWorkMarkup(work,t) {
  if(!work)return '';
  return `<section class="c-panel" data-python-local-work>
    <h2>${escape(work.title)}</h2>
    <p>${t('Эту дополнительную работу выполняют в локальном Python.','Complete this optional assignment in a local Python installation.')}</p>
    ${bullets(work.requirements??[])}
    <ol>${(work.steps??[]).map(step=>`<li>${escape(step)}</li>`).join('')}</ol>
    ${work.source?code(work.source):''}
    <details><summary>${t('Как проверить','How to check')}</summary><p>${escape(work.expected)}</p></details>
  </section>`;
}

export function pythonLessonMarkup({lesson,topics,module,stage,locale,t,responses,extraProject,assistantEnabled,studied,canSave}) {
  const index = topics.findIndex(topic=>topic.id===lesson.id);
  const previous = topics[index-1], next = topics[index+1];
  const href = (id,stage,at) => pythonHref(locale,{lesson:id,stage,...(at?{at}:{})});
  const nextLabel = next ? t('Следующий урок: ','Next lesson: ') + localize(next.title,locale) + ' →' : '';
  const readArgs = {lesson,locale,t,responses};
  const tabs = stages.map(([id,ru,en])=>`<a class="btn" href="${escape(href(lesson.id,id))}"${id===stage?' aria-current="step"':''}>${t(ru,en)}</a>`).join('');
  const contents = stage==='explanation' ? explanation(readArgs) : stage==='selfcheck' ? selfcheck(readArgs) :
    [...(extraProject?[{task:extraProject,anchor:extraProject.section,project:true}]:[]),
      ...lesson.practices.map((task,i)=>({task,anchor:i===0?'academy-assignments':'python-assignment-'+(i+1)})),
      ...(lesson.lab?[{task:lesson.lab,anchor:'academy-lab'}]:[]),...(lesson.project?[{task:lesson.project,anchor:'academy-project',project:true}]:[])]
      .map(row=>workMarkup({...readArgs,...row})).join('')+localWorkMarkup(lesson.localWork,t);
  const action = stage==='explanation' ? link(href(lesson.id,'selfcheck'),t('Дальше: самопроверка →','Next: Self-check →'),true) :
    stage==='selfcheck' ? link(href(lesson.id,'practice'),t('Перейти к практике →','Go to practice →'),true) :
    next ? link(href(next.id,'explanation'),nextLabel,true) :
    `<p>${t('Вы дошли до последней доступной темы. Проекты и итоговые работы можно открыть из программы курса.',
      'You have reached the last available lesson. You can open projects and final work from the course outline.')}</p>
      ${link(pythonHref(locale),t('Вернуться к программе →','Back to the course outline →'),true)}`;
  return courseBackMarkup(locale,pythonHref(locale)) +
    `<nav class="c-breadcrumbs" aria-label="${t('Место в Академии','Location in the Academy')}"><ol>
      <li><a href="#view=academy">${t('Академия','Academy')}</a></li><li><a href="${pythonHref(locale)}">Python</a></li>
      <li><a href="${pythonHref(locale,{module:module.id})}">${escape(localize(module.title,locale))}</a></li></ol></nav>
    <header class="c-lesson-header academy-lesson-context"><div class="c-context-row"><span class="c-topic-marker">${t('Тема','Lesson')} ${index+1}/${topics.length}</span>
      <h1 tabindex="-1" data-python-heading>${escape(lesson.title)}</h1>${academyLessonMenuToggle(locale)}</div>
      <nav class="c-stages academy-lesson-stages" aria-label="${t('Этапы урока','Lesson stages')}">${tabs}</nav>
      ${academyLessonMenuPanel({locale,programHref:pythonHref(locale),assistantEnabled})}</header>
    <nav class="c-neighbors academy-lesson-neighbours" aria-label="${t('Уроки','Lessons')}">
      ${previous?link(href(previous.id,'explanation'),t('← Предыдущий урок: ','← Previous lesson: ')+localize(previous.title,locale)):''}
      ${next?link(href(next.id,'explanation'),nextLabel):''}</nav>
    <div data-reference-help></div>
    <div class="c-main">${contents}<footer class="c-panel c-actions academy-lesson-continuation">
      ${stage==='practice'&&canSave?`<button class="btn" type="button" data-python-complete aria-pressed="${studied.has(lesson.id)}">${studied.has(lesson.id)?t('Отмечен изученным','Marked as studied'):t('Отметить изученным','Mark as studied')}</button>`:''}
      ${action}</footer></div>`;
}
