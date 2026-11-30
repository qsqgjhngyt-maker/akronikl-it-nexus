import {courseBackMarkup, courseHeroMarkup, courseContinueMarkup} from './academy-course-header.mjs';
import {bindCCourseWorkspace, createCCourseStorage, runCCourseExample} from './c-course-workspace.mjs';
import {courseNavigationMarkup} from './academy-course-navigation.mjs';
import {academyLessonMenuToggle, academyLessonMenuPanel, academyLessonResourcesMarkup, bindAcademyLessonMenu} from './academy-lesson-menu.mjs';
import {academyPracticeHelpMarkup, academyRecallMarkup, academyWorkspaceAction} from './academy-practice-help.mjs';
import {academyAssignmentsMarkup, academyCourseSections, academyCourseWorkMarkup,
  bindAcademyWorkSearch, loadAcademyWork, loadAcademyProjects, loadWorkspaceExercises} from './academy-course-work.mjs';
import {registerUpdateParticipant} from '../pwa/interface-update.js';
import {emitLearningActivity} from './learning-analytics-hooks.mjs';
import {SERVER_ACCOUNT_ORIGIN} from './server-account-origin.js';

const stages = [
  ['explanation', 'Объяснение', 'Explanation'],
  ['selfcheck', 'Самопроверка', 'Self-check'],
  ['practice', 'Практика', 'Practice'],
];
const practiceAnchors = ['academy-lab', 'academy-module-lab', 'academy-assignments'];
const exerciseAnchorPrefix = 'c-exercise-';
const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]));
const localized = (entry, locale) => entry?.[locale] ?? entry?.ru ?? '';
const dataRoot = new URL('../courses/c/', import.meta.url);
const c17Standard = {
  draft:'https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2176.pdf',
  published:'https://webstore.iec.ch/en/publication/63478',
};

let styleReady;
function ensureCCourseStyle() {
  return styleReady ??= new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.dataset.cCourseStyle = '';
    link.href = new URL('./c-course.css', import.meta.url).href;
    link.addEventListener('load', resolve, {once:true});
    link.addEventListener('error', () => {
      link.remove();
      styleReady = undefined;
      reject(new Error('C course styles could not be loaded'));
    }, {once:true});
    document.head.append(link);
  });
}

async function loadJson(path) {
  const response = await fetch(new URL(path, dataRoot));
  if (!response.ok) throw new Error('C course data could not be loaded: ' + response.status);
  return response.json();
}

let course;
async function loadCourse() {
  return course ??= Promise.all([loadJson('manifest.json'), loadJson('curriculum.json')])
    .then(([manifest, curriculum]) => {
      const available = new Set(manifest.availableTopicIds);
      const topics = curriculum.modules
        .filter(module => manifest.availableModuleIds.includes(module.id))
        .flatMap(module => module.topics.filter(topic => available.has(topic.id)));
      return {manifest, curriculum, topics};
    })
    .catch(error => { course = undefined; throw error; });
}

function routeLink(locale, lessonId, stage, moduleId) {
  const params = new URLSearchParams({course:'c'});
  if (lessonId) params.set('lesson', lessonId);
  if (!lessonId && moduleId) params.set('module', moduleId);
  if (lessonId && stage && stage !== 'explanation') params.set('stage', stage);
  params.set('locale', locale);
  return '#' + params.toString();
}

function button(href, text, primary = false) {
  return '<a class="btn' + (primary ? ' primary' : '') + '" href="' + escape(href) + '">' + escape(text) + '</a>';
}

function codeBlock(value, empty) {
  return value === '' && empty ? '<p>' + escape(empty) + '</p>' : '<pre><code>' + escape(value) + '</code></pre>';
}

function list(items) {
  return '<ul>' + items.map(item => '<li>' + escape(item) + '</li>').join('') + '</ul>';
}

function safeRead(storage, key) {
  try { return JSON.parse(storage?.getItem(key) ?? 'null'); }
  catch { return null; }
}

function overview({data, locale, t, resume, progress, selectedModule, tab, path, work, projects}) {
  const {manifest, curriculum, topics} = data;
  const last = topics.find(topic => topic.id === resume?.lessonId);
  const start = last ?? topics[0];
  const moduleIds = new Set(manifest.availableModuleIds);
  const numbers = new Map(topics.map((topic, index) => [topic.id, index + 1]));
  const modules = curriculum.modules.map((module, index) => ({
    id: module.id,
    title: localized(module.title, locale),
    number: index + 1,
    available: moduleIds.has(module.id),
    description: (module.goals?.[locale] ?? []).join(" "),
    criterion: localized(module.completion, locale),
    topics: module.topics.map(topic => ({
      id: topic.id,
      title: localized(topic.title, locale),
      number: numbers.get(topic.id),
      href: numbers.has(topic.id) ? routeLink(locale, topic.id) : null,
      completed: progress.has(topic.id),
    })),
  }));
  const selected = modules.some(module => module.id === selectedModule);
  const navigation = courseNavigationMarkup({locale, modules, selectedModule, includeStyles: selected,
    overviewHref: routeLink(locale), moduleHref: id => routeLink(locale, null, null, id)});
  if (selected) return '<div class="nexus-learning c-module-view">' + navigation + '</div>';
  const hero = courseHeroMarkup({id: 'c', locale, title: localized(manifest.title, locale),
    description: localized(manifest.description, locale), symbol: 'C', suffix: '17',
    facts: [[topics.length,t('Темы','Lessons')],[manifest.availableModuleIds.length,t('Практикумы','Practicums')],
      [projects.length,t('Учебные проекты','Course projects')]],
    progress: {done:progress.size,total:topics.length}});
  const continuationAnchor = last&&resume.stage==='practice'&&typeof resume.anchor==='string'&&
    (resume.anchor==='academy-module-lab'||resume.anchor.startsWith('c-project-')) ? resume.anchor : '';
  const continuation = start ? courseContinueMarkup({locale,title:localized(start.title, locale),
    href:routeLink(locale,start.id,last ? resume.stage : undefined) +
      (continuationAnchor?'&at='+encodeURIComponent(continuationAnchor):''),
    visited:!!last,
    stage:continuationAnchor==='academy-module-lab'?t('Лабораторная','Lab'):
      continuationAnchor?t('Итоговый проект','Final project'):
      last ? stages.find(([id])=>id===resume.stage)?.[locale==='en' ? 2 : 1] : ''}) : '';
  const sections = academyCourseSections({course:'c',locale,active:tab});
  const content = academyCourseWorkMarkup({course:'c',locale,modules,outline:navigation,work,projects,tab,path,
    counts:{labs:manifest.availableModuleIds.length}});
  return '<div class="nexus-learning">' + hero + sections + (tab==='overview'?continuation:'') + content + '</div>';
}

function renderFiles(files, t, heading) {
  if (!files) return '';
  const items = Object.entries(files);
  return '<div class="c-case-files"><h4>' + heading + '</h4>' +
    (items.length ? items.map(([name, content]) => '<p><code>' + escape(name) + '</code></p>' +
      codeBlock(content, t('Файл без содержимого', 'Empty file'))).join('') :
      '<p>' + t('Файлов нет', 'No files') + '</p>') + '</div>';
}

function renderOutput(code, t) {
  return code.output === undefined ? '' : '<div><h4>' + t('Вывод', 'Output') + '</h4>' +
    codeBlock(code.output, t('Пустой вывод', 'No output')) + '</div>';
}

function renderExecutionDetails(code, t) {
  return renderFiles(code.outputFiles, t, t('Файлы результата', 'Result files')) +
    (code.stderr ? '<div><h4>' + t('Диагностический вывод', 'Diagnostic output') + '</h4>' + codeBlock(code.stderr) + '</div>' : '') +
    (code.exitCode ? '<p>' + t('Код завершения ', 'Exit status ') + escape(code.exitCode) + '</p>' : '');
}

function renderCode(code, t, {focus} = {}) {
  if (!code) return '';
  const input = code.stdin ? '<div><h4>' + t('Ввод', 'Input') + '</h4>' + codeBlock(code.stdin) + '</div>' : '';
  const diagnostic = code.diagnostic ? '<p><strong>' + t('Диагностика', 'Diagnostic') + '</strong> ' +
    escape(code.diagnostic) + '</p>' : '';
  const fullExample = '<div><h4>main.c</h4>' + codeBlock(code.source) + '</div>' +
    renderFiles(code.files, t, t('Файлы примера', 'Example files'));
  return '<div class="c-example"><div>' + (focus
    ? '<h4>' + t('Ключевой фрагмент', 'Key lines') + '</h4>' + codeBlock(focus) +
      '<details class="c-full-example"><summary>' + t('Показать полную программу', 'Show the full program') +
      '</summary>' + fullExample + '</details>'
    : fullExample) + '</div>' +
    (input ? '<div class="c-example-io">' + input + '</div>' : '') +
    diagnostic + '</div>';
}

function reasoning(question, label, t) {
  if (!question) return '';
  return '<aside class="c-reasoning"><h3>' + label + '</h3><p>' + escape(question.prompt) +
    '</p><details><summary>' + t('Сверить рассуждение', 'Compare your reasoning') +
    '</summary><p>' + escape(question.answer) + '</p></details></aside>';
}

function explanation(lesson, t, readonly) {
  const teaching = lesson.teaching;
  const workedExample = lesson.sections.find(section => section.code);
  const contents = '<details class="c-panel c-contents" open><summary>' + t('В этом уроке', 'In this lesson') +
    '</summary><nav aria-label="' + t('Содержание объяснения', 'Explanation contents') +
    '"><ol>' + lesson.sections.map(section =>
      '<li><button type="button" class="c-section-link" data-c-jump="' + escape(section.id) + '">' +
      escape(section.title) + '</button></li>').join('') + '</ol></nav></details>';
  const traceLabels = [t('Шаг', 'Step'),t('Данные или состояние', 'Data or state'),t('Наблюдение', 'Observation'),t('Почему', 'Why')];
  const sections = lesson.sections.map((section,index) => {
    const isWorkedExample = section === workedExample;
    const prediction = isWorkedExample ? teaching?.predict : undefined;
    const steps = section.steps?.length ? '<ol>' + section.steps.map(step => '<li>' + escape(step) + '</li>').join('') + '</ol>' : '';
    const trace = section.trace?.length ? '<ol class="c-trace">' + section.trace.map(row => '<li><dl>' +
      row.map((cell, index) => '<div>' + (traceLabels[index] ? '<dt>' + traceLabels[index] + '</dt>' : '') +
        '<dd>' + escape(cell) + '</dd></div>').join('') + '</dl></li>').join('') + '</ol>' : '';
    const walkthrough = section.code ? '<details data-c-worked-result><summary>' +
      t('Сверить вывод и ход программы', 'Check the output and program trace') + '</summary>' +
      renderOutput(section.code, t) + renderExecutionDetails(section.code, t) + steps + trace + '</details>' : steps + trace;
    const runnable = section.code && !readonly ? '<div class="c-example-run"><button type="button" class="btn" data-c-run-example="' + index + '">' +
      t('Запустить пример', 'Run example') + '</button><p role="status" data-c-example-status></p>' +
      '<div data-c-example-result hidden></div></div>' : '';
    return '<section class="c-panel" data-c-section="' + escape(section.id) + '" tabindex="-1"><p class="c-step-count">' +
      t('Шаг ', 'Step ') + (index+1) + ' / ' + lesson.sections.length + '</p><h2>' + escape(section.title) + '</h2>' +
      (section.paragraphs ?? []).map(paragraph => '<p>' + escape(paragraph) + '</p>').join('') +
      reasoning(prediction, t('Предскажите результат', 'Predict the result'), t) +
      renderCode(section.code, t, {focus:isWorkedExample ? teaching?.focus : undefined}) +
      runnable + walkthrough + '</section>';
  }).join('');
  const prerequisites = lesson.prerequisites.map(item => item.text ?? item).filter(Boolean);
  const bibliography = (lesson.reading ?? []).map(item => {
    const links = item.id === 'c17' ? '<p><a href="' + c17Standard.draft + '" target="_blank" rel="noopener noreferrer">' +
      t('Проект C17 от WG14 (PDF, бесплатно)', 'WG14 C17 draft (PDF, free)') + '</a> · <a href="' +
      c17Standard.published + '" target="_blank" rel="noopener noreferrer">' +
      t('Издание 2018 года в каталоге IEC (платно)', '2018 edition in the IEC catalogue (paid)') + '</a></p>' : '';
    return '<li><strong>' + escape(item.title) + '</strong> ' +
      escape([item.edition, item.section].filter(Boolean).join(' · ')) + '<p>' + escape(item.purpose) + '</p>' + links + '</li>';
  }).join('');
  const diagnostics = (lesson.diagnosticExercises ?? []).map(item =>
    '<section class="c-panel"><h2>' + (item.phase === 'link' ? t('Разбор ошибки компоновки', 'Read a linker diagnostic') : t('Разбор ошибки компиляции', 'Read a compiler diagnostic')) + '</h2>' +
    '<p>' + t('Найдите место ошибки в программе и сравните его с сообщением компилятора.', 'Find the error in the program and compare its location with the compiler message.') +
    '</p>' + codeBlock(item.source) + renderFiles(item.files, t, t('Файлы проекта', 'Project files')) + '<h3>' + t('Фрагмент сообщения Clang', 'Excerpt from the Clang diagnostic') +
    '</h3>' + codeBlock(Array.isArray(item.stderrIncludes) ? item.stderrIncludes.join(' · ') : item.stderrIncludes) + '</section>').join('');
  return '<div class="c-reading">' + contents + '<div><header class="c-intro"><h2>' + escape(lesson.title) +
    '</h2>' + (teaching?.scene ? '<p class="c-intro-scene">' + escape(teaching.scene) + '</p>' : '') +
    '<p>' + escape(lesson.goal) + '</p>' + (prerequisites.length ? '<h3>' +
      t('Что пригодится', 'What you will use') + '</h3>' + list(prerequisites) : '') + '</header>' + sections + diagnostics +
    academyLessonResourcesMarkup(lesson.locale,{sources:bibliography?'<ul>'+bibliography+'</ul>':''}) + '</div></div>';
}

function selfcheck(lesson, t, responses) {
  return lesson.selfcheck.map((item, index) => {
    const response = responses[item.id];
    const rule = lesson.sections.find(section => section.id === item.recall);
    const answer = item.kind === 'choice' ? '<fieldset><legend>' + t('Выберите ответ', 'Choose an answer') +
      '</legend>' + item.options.map((option, optionIndex) => '<label class="c-option"><input type="radio" name="c-question-' +
        index + '" value="' + optionIndex + '"' + (response === optionIndex ? ' checked' : '') + '> ' + escape(option) + '</label>').join('') +
      '</fieldset><button class="btn" type="button" data-c-check>' + t('Проверить ответ', 'Check answer') +
      '</button><p role="status" data-c-feedback></p>' : '<label class="c-written-answer">' + t('Ваше объяснение', 'Your explanation') +
      '<textarea data-c-explanation rows="4">' + escape(response ?? '') + '</textarea></label>' +
      '<details><summary>' + t('Сверить объяснение', 'Compare your explanation') + '</summary><p>' +
      escape(item.feedback) + '</p></details>';
    return '<section class="c-panel" data-c-question="' + index + '"><h2>' + escape(item.prompt) + '</h2>' +
      renderCode(item.code, t) + (rule ? academyRecallMarkup({
        locale:lesson.locale, title:rule.title, rule:rule.paragraphs?.[0] ?? lesson.goal,
        explanationUrl:routeLink(lesson.locale, lesson.id) + '&at=' + encodeURIComponent(rule.id),
      }) : '') + answer + '</section>';
  }).join('') + (lesson.teaching?.apply ? '<section class="c-panel" data-c-transfer>' +
    reasoning(lesson.teaching.apply,t('Примените к новой ситуации','Apply it to a new case'),t) + '</section>' : '');
}

function practiceFile(name, source, t) {
  return '<div class="c-practice-file"><h4>' + escape(name) + '</h4>' + codeBlock(source) +
    '<button type="button" class="btn" data-c-copy-source>' + t('Скопировать код', 'Copy code') + '</button></div>';
}

function practice(lesson, t, readonly, extraWork, anchor, workspaceExercises) {
  const locale = lesson.locale;
  const lab = lesson.practice.lab;
  const labRoute = routeLink(locale, lesson.id, 'practice') + '&at=academy-module-lab';
  const work = extraWork ?? lesson.practice;
  const steps = (work.steps ?? []).map(step => '<li><strong>' + escape(step.action??step) + '</strong>' +
    (step.where && step.where !== 'Code Studio' ? ' <small>' + escape(step.where) + '</small>' : '') +
    (step.why ? '<p>' + escape(step.why) + '</p>' : '') +
    (step.expected ? '<p>' + escape(step.expected) + '</p>' : '') + '</li>').join('');
  const cases = work.cases.map((test, index) => '<details class="c-test"' + (index === 0 ? ' open' : '') +
    '><summary>' + escape(test.label) + '</summary>' +
    '<div class="c-case-pair"><div><h4>' + t('Ввод', 'Input') + '</h4>' + codeBlock(test.input, t('Ввод не нужен', 'No input')) +
    renderFiles(test.inputFiles, t, t('Входные файлы', 'Input files')) + '</div><details data-academy-expected><summary>' +
    t('Ожидаемый вывод', 'Expected output') + '</summary>' + codeBlock(test.output, t('Пустой вывод', 'No output')) +
    renderFiles(test.outputFiles, t, t('Изменённые и созданные файлы', 'Changed and created files')) +
    (test.stderr ? '<div><h4>' + t('Диагностический вывод', 'Diagnostic output') + '</h4>' + codeBlock(test.stderr) + '</div>' : '') +
    (test.exitCode ? '<p>' + t('Код завершения ', 'Exit status ') + escape(test.exitCode) + '</p>' : '') +
    '</details></div>' + (!readonly ? (test.input.includes('\r')
      ? '<p>' + t('Этот случай проверяет символ CR. В редакторе браузер заменяет его на LF.',
        'This case checks the CR character. The browser converts it to LF in the editor.') + '</p>'
      : '<button type="button" class="btn" data-c-case-input="' + index + '">' +
        t('Подставить этот ввод', 'Use this input') + '</button>') : '') + '</details>').join('');
  const reference = work.referenceSolution;
  const starter = work.files.map(file => practiceFile(file.path, file.content ?? file.source, t)).join('');
  const referenceFiles = Object.entries(reference?.files ?? {}).map(([name, source]) =>
    practiceFile(name, typeof source === 'string' ? source : source.content ?? source.source, t)).join('');
  const rule = lesson.sections.find(section => section.id === 'idea') ?? lesson.sections[0];
  const help = academyPracticeHelpMarkup({
    locale, title:rule.title, rule:lesson.teaching?.syntax?.explanation ?? rule.paragraphs?.[0] ?? lesson.goal,
    explanationUrl:routeLink(locale, lesson.id) + '&at=' + encodeURIComponent(work.returnAnchor??rule.id),
    start:extraWork ? undefined : lesson.teaching?.practice?.strategy, hint:work.hint,
    diagnosis:extraWork ? undefined : lesson.teaching?.practice?.diagnosis,
  });
  const onlineWork = at => SERVER_ACCOUNT_ORIGIN + '/' + routeLink(locale, lesson.id, 'practice') +
    (at ? '&at=' + encodeURIComponent(at) : '');
  const workAnchor = extraWork?.section ?? (practiceAnchors.includes(anchor) ? anchor : null);
  const workspace = '<section class="c-panel" data-c-work-launch>' + academyWorkspaceAction({
    locale,id:'c-main-work-description',action:'data-c-open-work-window',
    href:readonly?onlineWork(workAnchor):undefined,mode:readonly?'online':'code',
  }) + (readonly ? '' : '<p class="c-route-status" role="status" data-c-work-status></p>') + '</section>';
  const workspaceAction = (item,index) => workspaceExercises.includes(index)
    ? academyWorkspaceAction({locale,id:exerciseAnchorPrefix+index+'-description',title:item.title,
      action:'data-c-open-exercise',href:readonly?onlineWork(exerciseAnchorPrefix+index):undefined,
      mode:readonly?'online':'exercise'}) : '';
  return workspace + '<section class="c-panel c-practice-task" id="' + escape(extraWork?.section??'academy-lab') +
    '" tabindex="-1" data-c-work-task>' +
    (extraWork?.section==='academy-module-lab'
      ? button(routeLink(locale, lesson.id, 'practice'),t('К обычной практике урока','Back to lesson practice'))
      : extraWork?button(routeLink(locale)+'&tab=final',t('К выбору итоговой работы','Back to final projects')):'') +
    '<h2>' + escape(work.title) + '</h2><p>' +
    escape(work.task) + '</p><h3>' + t('Паспорт задачи', 'Task contract') + '</h3><dl class="c-task-contract">' +
    '<dt>' + t('Среда', 'Environment') + '</dt><dd>' + escape(work.environment) + '</dd><dt>' +
    t('Точка входа', 'Entry point') + '</dt><dd><code>' + escape(work.metadata.entryFile) + '</code></dd>' +
    [[t('Ввод','Input'),work.input],[t('Вывод','Output'),work.output],[t('Ограничения','Constraints'),work.constraints]]
      .filter(([,value])=>value).map(([label,value])=>'<dt>'+label+'</dt><dd>'+escape(value)+'</dd>').join('') +
    '</dl>' + help +
    '<details class="c-practice-disclosure" data-c-starter-preview><summary>' + t('Посмотреть заготовку', 'View starter') +
    '</summary>' + starter + (work.stdin ? '<h4>' + t('Начальный ввод', 'Starter input') + '</h4>' +
      codeBlock(work.stdin) : '') + '</details>' +
    (steps ? '<h3>' + t('Порядок работы', 'Work steps') + '</h3><ol class="c-practice-steps">' + steps + '</ol>' : '') +
    (extraWork?.evidence?.length ? '<h3>' + t('Что сохранить','What to save') + '</h3>' + list(extraWork.evidence) : '') +
    '</section>' +
    (readonly ? '' : '<div class="c-workspace" data-c-workspace hidden></div>') +
    '<section class="c-panel" data-c-work-cases><h2>' + t('Как проверить свою работу', 'How to check your work') + '</h2>' +
    '<p>' + t('Выберите случай и запишите свой прогноз. После запуска раскройте ожидаемый вывод и сравните его со своим.',
      'Choose a case and write down your prediction. After running, reveal the expected output and compare it with yours.') + '</p>' +
    cases + list(work.criteria) + (extraWork?.check?'<p>' + escape(extraWork.check) + '</p>':'') + '</section>' +
    academyAssignmentsMarkup(work.exercises, locale, {workspaceAction:extraWork?undefined:workspaceAction,anchorPrefix:exerciseAnchorPrefix}) +
    (!extraWork && lab?.files?.length ? '<section class="c-panel"><h2>' + escape(lab.title) + '</h2><p>' +
      escape(lab.goal) + '</p>' + button(labRoute,t('Открыть лабораторную модуля','Open module lab')) + '</section>' : '') +
    (work.lab && !work.lab.files?.length ? '<section class="c-panel" id="academy-module-lab" tabindex="-1" data-c-module-lab><h2>' + escape(work.lab.title) + '</h2><p>' +
      escape(work.lab.goal) + '</p><h3>' + t('Порядок работы','Work plan') + '</h3><ol>' +
      work.lab.steps.map(step=>'<li>'+escape(step)+'</li>').join('') + '</ol><h3>' +
      t('Что сохранить','What to save') + '</h3>' + list(work.lab.evidence) +
      '<h3>' + t('Как проверить','How to check') + '</h3><p>' + escape(work.lab.check) + '</p></section>' : '') +
    (reference ? '<details class="c-panel c-practice-disclosure" data-c-reference-solution><summary>' +
      t('Посмотреть эталонное решение', 'View reference solution') +
      '</summary><p>' + t('Откройте после своей попытки и сравните с вашим решением.', 'Open after your attempt and compare with your solution.') +
      '</p>' + practiceFile(reference.metadata?.entryFile ?? work.metadata.entryFile, reference.source, t) + referenceFiles +
      '</details>' : '');
}

function lessonMarkup({lesson, data, locale, t, stage, progress, responses, canSave, readonly, extraWork, anchor, workspaceExercises, assistantEnabled}) {
  const index = data.topics.findIndex(topic => topic.id === lesson.id);
  const previous = data.topics[index - 1], next = data.topics[index + 1];
  const module = data.curriculum.modules.find(item => item.id === lesson.moduleId);
  const overviewHref = routeLink(locale);
  const moduleHref = routeLink(locale, null, null, module?.id);
  const moduleTitle = localized(module?.title, locale);
  const titleOf = topic => localized(topic.title, locale);
  const nextLabel = next ? t('Следующий урок: ', 'Next lesson: ') + titleOf(next) + ' →' : '';
  const contents = stage === 'explanation' ? explanation(lesson, t, readonly) :
    stage === 'selfcheck' ? selfcheck(lesson, t, responses) : practice(lesson, t, readonly, extraWork, anchor, workspaceExercises);
  const tabs = stages.map(([id, ru, en]) =>
    '<a class="btn" href="' + escape(routeLink(locale, lesson.id, id)) + '"' +
    (id === stage ? ' aria-current="step"' : '') + '>' + t(ru, en) +
    (id === stage ? '<span class="c-current-marker" aria-hidden="true"></span>' : '') + '</a>').join('');
  const action = stage === 'explanation'
    ? button(routeLink(locale, lesson.id, 'selfcheck'), t('Дальше: самопроверка →', 'Next: self-check →'), true)
    : stage === 'selfcheck'
      ? button(routeLink(locale, lesson.id, 'practice'), t('Перейти к практике →', 'Go to practice →'), true)
      : next ? button(routeLink(locale, next.id), nextLabel, true)
        : '<p>' + t('Вы дошли до конца доступных уроков курса C17.', 'You have reached the end of the available C17 lessons.') + '</p>' +
          button(routeLink(locale), t('Вернуться к программе →', 'Back to the course outline →'), true);
  return courseBackMarkup(locale, overviewHref) + '<nav class="c-breadcrumbs" aria-label="' + t('Место в Академии', 'Location in the Academy') +
    '"><ol><li><a href="#view=academy">' + t('Академия', 'Academy') + '</a></li><li><a href="' +
    escape(overviewHref) + '">C17</a></li>' + (module ? '<li><a href="' +
      escape(moduleHref) + '">' + escape(moduleTitle) + '</a></li>' : '') + '</ol></nav>' +
    '<header class="c-lesson-header academy-lesson-context"><div class="c-context-row"><span class="c-topic-marker">' +
    t('Тема ', 'Lesson ') + (index + 1) + '/' + data.topics.length + '</span><h1 tabindex="-1" data-c-heading>' +
    escape(lesson.title) + '</h1>' + academyLessonMenuToggle(locale) + '</div>' +
    academyLessonMenuPanel({locale,programHref:overviewHref,assistantEnabled}) +
    '<nav class="c-stages academy-lesson-stages" aria-label="' + t('Этапы урока', 'Lesson stages') + '">' + tabs + '</nav></header>' +
    '<nav class="c-neighbors academy-lesson-neighbours" aria-label="' + t('Уроки', 'Lessons') + '">' +
    (previous ? button(routeLink(locale, previous.id), t('← Предыдущий урок: ', '← Previous lesson: ') + titleOf(previous)) : '') +
    (next ? button(routeLink(locale, next.id), nextLabel) : '') + '</nav>' +
    '<div data-reference-help></div><p data-academy-library-status role="status"></p>' +
    '<div class="c-main">' + contents + '<footer class="c-panel c-actions academy-lesson-continuation">' +
    (stage === 'practice' && canSave && !extraWork ? '<button class="btn" type="button" data-c-complete aria-pressed="' + progress.has(lesson.id) +
      '">' + (progress.has(lesson.id) ? t('Отмечен изученным', 'Marked as studied') : t('Отметить изученным', 'Mark as studied')) +
    '</button>' : '') + action + '</footer></div>';
}

export async function mountCCourse(host, {lessonId, stage, locale = 'ru', readonly = false,
  isCurrent = () => true, openAssistant = null, workspaceStorage} = {}) {
  if (!host) return null;
  locale = locale === 'en' ? 'en' : 'ru';
  stage = stages.some(([id]) => id === stage) ? stage : 'explanation';
  const t = (ru, en) => locale === 'en' ? en : ru;
  const lessonData = loadCourse().then(async data => {
    const topic = data.topics.find(item => item.id === lessonId);
    const lesson = topic ? await loadJson('lessons/' + topic.id + '.' + locale + '.json') : null;
    return {data, lesson};
  });
  const [{data, lesson}] = await Promise.all([lessonData, ensureCCourseStyle()]);
  if (!isCurrent()) return null;
  const hash = location.hash;
  const params = new URLSearchParams(hash.slice(1));
  const selectedModule = data.curriculum.modules.find(module=>module.id===params.get('module'))?.id;
  const requestedTab = params.get('tab');
  const requestedPath = params.get('path');
  const tab = ['practicums','projects','final'].includes(requestedTab) ? requestedTab : 'overview';
  const path = ['tasks','labs'].includes(requestedPath) ? requestedPath : 'topics';
  const anchor=params.get('at');
  const projectRoute=lesson&&stage==='practice'&&anchor?.startsWith('c-project-');
  const courseOverview=!lesson&&!selectedModule;
  const [work,projects,extraProjects,workspaceExercises] = await Promise.all([
    courseOverview&&(tab==='practicums'||(tab==='overview'&&path!=='topics'))?loadAcademyWork('c',locale):null,
    courseOverview?loadAcademyProjects('c',locale):[],
    projectRoute?loadJson('projects.'+locale+'.json'):[],
    stage==='practice'&&lesson?.practice.exercises?.length?loadWorkspaceExercises('c',lesson.id).catch(()=>[]):[],
  ]);
  const lab=lesson?.practice.lab;
  const extraWork=stage==='practice'&&anchor==='academy-module-lab'&&lab?.files?.length
    ? {...lab,section:anchor,task:lab.goal,environment:lesson.practice.environment}
    : extraProjects.find(item=>item.section===anchor&&item.lessonId===lesson?.id);
  if (!isCurrent()) return null;
  const storage = readonly ? null : createCCourseStorage();
  const resume = safeRead(storage, 'last-lesson');
  const storedProgress = safeRead(storage, 'studied');
  const progress = new Set(Array.isArray(storedProgress) ? data.topics.filter(item => storedProgress.includes(item.id)).map(item => item.id) : []);
  const responseKey = 'responses:' + lessonId + ':' + locale;
  const storedResponses = safeRead(storage, responseKey);
  const responses = storedResponses && typeof storedResponses === 'object' && !Array.isArray(storedResponses) ? storedResponses : {};
  const events = new AbortController();
  const options = {signal:events.signal};
  host.lang = locale;
  host.toggleAttribute('data-c-lesson', Boolean(lesson));
  host.innerHTML = '<p class="c-route-status" role="status" data-c-status></p>' +
    (lesson ? lessonMarkup({lesson, data, locale, t, stage, progress, responses, canSave:Boolean(storage), readonly,extraWork,anchor,workspaceExercises,
      assistantEnabled:Boolean(openAssistant)}) :
      (lessonId ? '<p role="status">' + t('Эта тема пока недоступна.', 'This lesson is not available yet.') + '</p>' : '') +
      overview({data,locale,t,resume,progress,selectedModule,tab,path,work,projects}));
  if (!lesson) bindAcademyWorkSearch(host,locale);

  const status = host.querySelector('[data-c-status]');
  function reportLearningActivity(kind, outcome) {
    if (lesson && storage && !events.signal.aborted && isCurrent()) {
      emitLearningActivity({courseId:'c', lessonId:lesson.id, stage, locale, kind, outcome});
    }
  }
  let disposeReference;
  if (lesson) {
    const active = () => !events.signal.aborted && isCurrent();
    import('./reference-learning-help.mjs').then(async ({mountReferenceHelp}) => {
      if (active()) disposeReference = await mountReferenceHelp(host,{lesson,locale,isCurrent:active,c17:true,
        relatedTitles:Object.fromEntries(data.topics.map(topic=>[topic.id,localized(topic.title,locale)]))});
    }).catch(() => {
      if (active()) host.querySelector('[data-reference-help]').textContent =
        t('Справка не загрузилась. Попробуйте ещё раз.', 'Help did not load. Please try again.');
    });
  }
  const context = host.querySelector('.c-lesson-header');
  const topbar = document.querySelector('.topbar');
  const measureContext = () => {
    host.style.setProperty('--c-shell-top', (topbar?.getBoundingClientRect().height ?? 0) + 'px');
    host.style.setProperty('--c-context-height', context.getBoundingClientRect().height + 'px');
  };
  let contextObserver;
  if (context) {
    measureContext();
    if (typeof ResizeObserver !== 'undefined') {
      contextObserver = new ResizeObserver(measureContext);
      contextObserver.observe(context);
      if (topbar) contextObserver.observe(topbar);
    }
    const libraryStatus = host.querySelector('[data-academy-library-status]');
    bindAcademyLessonMenu(host, {
      locale, courseId:'c', topicId:lesson.id, title:lesson.title, offline:readonly, signal:events.signal, isCurrent,
      openAssistant, showError:message => { libraryStatus.textContent = message; },
    });
  }
  function store(key, value) {
    if (!storage) return false;
    try { storage.setItem(key, JSON.stringify(value)); return true; }
    catch {
      status.textContent = t('Не удалось сохранить состояние урока на этом устройстве.', 'Lesson state could not be saved on this device.');
      return false;
    }
  }

  if (lesson) store('last-lesson', {lessonId,stage,...(extraWork?{anchor}: {})});
  let workspace;
  if (lesson && stage === 'practice' && !readonly) {
    const workLesson = extraWork ? {...lesson,practice:extraWork} : lesson;
    workspace = bindCCourseWorkspace({host:host.querySelector('[data-c-workspace]'), locale, lesson:workLesson,
      storageScope:extraWork?.section==='academy-module-lab'?'module-lab':extraWork?.id??'',
      storage:workspaceStorage,
      onLearningOutcome:extraWork?undefined:outcome => reportLearningActivity('practice-run', outcome)});
  }
  let unsavedResponse = false;
  function saveResponse(question, value) {
    responses[question.id] = value;
    if (storage) unsavedResponse = !store(responseKey, responses);
  }

  const contents = host.querySelector('.c-contents');
  let readingFrame = 0;
  if (contents) {
    if (matchMedia('(max-width: 760px)').matches) contents.open = false;
    const sections = [...host.querySelectorAll('[data-c-section]')];
    const jumps = [...contents.querySelectorAll('[data-c-jump]')];
    function markSection(id) {
      for (const jump of jumps) {
        if (jump.dataset.cJump === id) jump.setAttribute('aria-current', 'location');
        else jump.removeAttribute('aria-current');
      }
    }
    function trackReading() {
      if (readingFrame) return;
      readingFrame = requestAnimationFrame(() => {
        readingFrame = 0;
        const top = context.getBoundingClientRect().bottom + 24;
        const current = sections.findLast(section => section.getBoundingClientRect().top <= top) ?? sections[0];
        if (current) markSection(current.dataset.cSection);
      });
    }
    for (const [index, jump] of jumps.entries()) jump.addEventListener('click', () => {
      const section = sections[index];
      if (!section) return;
      markSection(section.dataset.cSection);
      section.focus({preventScroll:true});
      section.scrollIntoView({block:'start'});
    }, options);
    window.addEventListener('scroll', trackReading, {passive:true, ...options});
    trackReading();
  }
  const exampleButtons = [...host.querySelectorAll('[data-c-run-example]')];
  for (const runButton of exampleButtons) runButton.addEventListener('click', async () => {
    const panel = runButton.closest('.c-example-run');
    const runStatus = panel.querySelector('[data-c-example-status]');
    const output = panel.querySelector('[data-c-example-result]');
    const example = lesson.sections[Number(runButton.dataset.cRunExample)].code;
    const active = () => !events.signal.aborted && isCurrent();
    exampleButtons.forEach(button=>{button.disabled=true;});
    output.hidden = true;
    runStatus.textContent = t('Компилируем и запускаем пример C17…', 'Compiling and running the C17 example…');
    try {
      const result = await runCCourseExample(example);
      if (!active()) return;
      output.innerHTML = '<h4>' + t('Фактический результат', 'Actual result') + '</h4>' +
        renderOutput({output:result.stdout??''}, t) + renderExecutionDetails(result, t);
      output.hidden = false;
      runStatus.textContent = t('Пример выполнен. Код выхода ', 'Example finished. Exit code ') + result.exitCode;
    } catch {
      if (active()) runStatus.textContent = t('Не удалось запустить пример. Можно сверить разбор ниже.',
        'The example failed to run. You can still open the walkthrough below.');
    } finally {
      if (active()) exampleButtons.forEach(button=>{button.disabled=false;});
    }
  }, options);
  host.addEventListener('click', async event => {
    const copy = event.target.closest('[data-c-copy-source]');
    if (!copy) return;
    const code = copy.closest('.c-practice-file')?.querySelector('pre');
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code.textContent);
      if (!events.signal.aborted) copy.textContent = t('Скопировано', 'Copied');
    } catch {
      if (events.signal.aborted) return;
      const selection = getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(code);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      copy.textContent = t('Скопируйте выделенный код', 'Copy the selected code');
    }
  }, options);
  host.querySelectorAll('[data-c-question]').forEach(panel => {
    const question = lesson.selfcheck[Number(panel.dataset.cQuestion)];
    panel.querySelectorAll('input[type="radio"]').forEach(radio =>
      radio.addEventListener('change', () => saveResponse(question, Number(radio.value)), options));
    panel.querySelector('[data-c-explanation]')?.addEventListener('input', event =>
      saveResponse(question, event.target.value), options);
    panel.querySelector('[data-c-check]')?.addEventListener('click', () => {
      const answer = responses[question.id];
      panel.querySelector('[data-c-feedback]').textContent = question.feedback[answer] ??
        t('Сначала выберите ответ.', 'Choose an answer first.');
      if (!unsavedResponse && Number.isInteger(answer) && Number.isInteger(question.correct) &&
          answer >= 0 && answer < question.options.length) {
        reportLearningActivity('selfcheck', answer === question.correct ? 'correct' : 'incorrect');
      }
    }, options);
  });
  host.querySelector('[data-c-complete]')?.addEventListener('click', event => {
    if (progress.has(lesson.id) || workspace?.flush() === false) return;
    const next = new Set(safeRead(storage, 'studied')?.filter?.(id => data.topics.some(topic => topic.id === id)) ?? []);
    next.add(lesson.id);
    if (!store('studied', [...next])) return;
    progress.add(lesson.id);
    event.currentTarget.setAttribute('aria-pressed', 'true');
    event.currentTarget.textContent = t('Отмечен изученным', 'Marked as studied');
    reportLearningActivity('completion', 'studied');
  }, options);

  const heading = host.querySelector('[data-c-heading], [data-academy-course-navigation="topics"] [data-academy-nav-heading]');
  heading?.focus({preventScroll:true});
  const target = stage === 'explanation' && anchor
    ? [...host.querySelectorAll('[data-c-section]')].find(section => section.dataset.cSection === anchor)
    : stage === 'practice' && (anchor===extraWork?.section||practiceAnchors.includes(anchor)||
        workspaceExercises.some(index=>anchor===exerciseAnchorPrefix+index))
      ? document.getElementById(anchor) : null;
  if (target) {
    requestAnimationFrame(()=>{
      if (events.signal.aborted||!isCurrent()) return;
      target?.focus({preventScroll:true});
      const scrollTarget = target.matches('[data-c-work-task]') ? host.querySelector('[data-c-work-launch]') : target;
      scrollTarget.scrollIntoView({block:'start'});
    });
  }
  function flush() {
    const saved = (workspace?.flush() ?? true) && (!unsavedResponse || store(responseKey, responses));
    if (saved) unsavedResponse = false;
    return saved;
  }
  const unregisterUpdate = registerUpdateParticipant({
    flush() {
      if (!flush()) throw Error(t('Сначала сохраните работу в уроке C.', 'Save your work in the C lesson first.'));
    },
  });
  if (lesson && stage === 'selfcheck' && storage) {
    window.addEventListener('beforeunload', event => {
      if (!unsavedResponse || flush()) return;
      event.preventDefault();
      event.returnValue = true;
    }, options);
  }
  reportLearningActivity('stage-open');
  return {
    prepareNavigation() {
      if (!flush()) {
        if (location.hash !== hash) history.replaceState(null, '', hash);
        status.textContent = t('Переход остановлен. Проверьте сохранение работы.', 'Navigation stopped. Check that your work can be saved.');
        (workspace ? host.querySelector('[data-c-work-launch]') : status)?.scrollIntoView({block:'start'});
        return false;
      }
      return true;
    },
    dispose() {
      events.abort();
      cancelAnimationFrame(readingFrame);
      contextObserver?.disconnect();
      disposeReference?.();
      unregisterUpdate();
      workspace?.dispose();
    },
  };
}
