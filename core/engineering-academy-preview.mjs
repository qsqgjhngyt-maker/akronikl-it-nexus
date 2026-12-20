import {engineeringDrafts} from './engineering-drafts.mjs';
import {courseBackMarkup, courseContinueMarkup, courseHeroMarkup, courseTabsMarkup} from './academy-course-header.mjs';
import {courseNavigationMarkup} from './academy-course-navigation.mjs';
import {readEngineeringDownload} from './engineering-public-downloads.mjs';
import {academyLessonMenuPanel, academyLessonMenuToggle, academyLessonResourcesMarkup, bindAcademyLessonMenu} from './academy-lesson-menu.mjs';
import {escapeMaterial as esc, engineeringDocumentLinks, engineeringModuleDocuments, engineeringOpenApiMarkup,
  engineeringReleaseButton, engineeringTableMarkup} from './engineering-preview-materials.mjs';
import {ENGINEERING_PREVIEW_COURSE, DESIGN_METHODS_PREVIEW_COURSE, FOUNDATIONS_PREVIEW_COURSE, TOOLS_PREVIEW_COURSE, GIT_PREVIEW_COURSE, engineeringPreviewModules, isEngineeringDocument, engineeringPrototypeFile,
  isEngineeringRelease, engineeringPreviewHref, loadEngineeringPreviewCurriculum} from './engineering-preview-access.mjs';
import {ENGINEERING_FRAME_PERMISSIONS, ENGINEERING_PROTOTYPE_SANDBOX} from '../pwa/engineering-prototype-frame.mjs';

const styles = ['academy-course-navigation.css', 'academy-lesson-appearance.css', 'engineering-academy-preview.css']
  .map(name => new URL('../styles/' + name, import.meta.url).href);
const styleRequests = new Map();
const validAsset = id => /^(?:(?:m[2-6]-)?(?:brief|template|example)|m6-variants(?:-review)?)$/.test(id ?? '');
const validSource = file => /^artifacts\/[a-z0-9][a-z0-9.-]*\.(?:json|mjs|sql)$/.test(file ?? '');
const stages = [['explanation', 'Объяснение', 'Explanation'], ['selfcheck', 'Самопроверка', 'Self-check'], ['practice', 'Практика', 'Practice']];
const protectTableTokens = value => esc(value).replace(/\b(?:[A-Z]{1,4}-?\d{1,6}(?:[–-][A-Z]{1,4}-?\d{1,6})?|(?:ID|PK|FK)(?:\/(?:ID|PK|FK))+)\b/g,
  '<span class="engineering-table-token">$&</span>');

const academyHref = engineeringPreviewHref({view:'academy'});
const closeButton = label => '<form method="dialog"><button class="btn" type="submit">' + label + '</button></form>';

function loadStyles() {
  return Promise.all(styles.map(href => {
    if (!styleRequests.has(href)) {
      const link = Object.assign(document.createElement('link'), {rel:'stylesheet', href});
      styleRequests.set(href, new Promise((resolve, reject) => {
        link.addEventListener('load', resolve, {once:true});
        link.addEventListener('error', () => {
          link.remove();
          styleRequests.delete(href);
          reject(Error('ENGINEERING_STYLES_UNAVAILABLE'));
        }, {once:true});
        document.head.append(link);
      }));
    }
    return styleRequests.get(href);
  }));
}

function renderer({edition, lessonTitle, t, diagrams, topics, courseHref, lessonHref, diagramImage, prototypeAvailable, terminalPractice}) {
  const inline = (tokens, format = esc) => tokens.map(token => {
    const value = format(token.text);
    if (token.kind === 'code') return '<code>' + value + '</code>';
    if (token.kind === 'strong') return '<strong>' + value + '</strong>';
    if (token.kind !== 'link') return value;
    if (validAsset(token.asset)) return '<button type="button" class="engineering-inline-link" data-engineering-asset="' + esc(token.asset) + '" aria-haspopup="dialog">' + value + '</button>';
    if (prototypeAvailable && token.prototype === true)
      return '<button type="button" class="btn" data-engineering-prototype aria-haspopup="dialog">' + value + '</button>';
    if (validSource(token.file)) return '<button type="button" class="engineering-inline-link" data-engineering-source="' + esc(token.file) + '" aria-haspopup="dialog">' + value + '</button>';
    if (token.external) {
      const url = new URL(token.external);
      return url.protocol === 'https:' && !url.username && !url.password
        ? '<a href="' + esc(url.href) + '" target="_blank" rel="noopener noreferrer">' + value + '</a>' : value;
    }
    const href = topics.includes(token.lesson) ? lessonHref(token.lesson) : token.outline ? courseHref() : null;
    return href ? '<a href="' + esc(href) + '">' + value + '</a>' : value;
  }).join('');
  const blocks = items => items.map(block => {
    switch (block.type) {
      case 'paragraph': return '<p>' + inline(block.text) + '</p>';
      case 'code': {
        const markup = '<pre><code>' + esc(block.text) + '</code></pre>';
        if (!terminalPractice || !/^(?:powershell|ps1|cmd|batch|bash|sh)$/.test(block.language)) return markup;
        const multiple = block.text.trim().includes('\n');
        return '<div class="engineering-command"><button type="button" class="btn" data-engineering-copy-command>' +
          (multiple ? t('Скопировать блок команд', 'Copy command block') : t('Скопировать команду', 'Copy command')) +
          '</button>' + markup + '<p role="status" data-engineering-copy-status></p></div>';
      }
      case 'heading': {
        const tag = block.level === 3 ? 'h3' : 'h2';
        return '<' + tag + '>' + inline(block.text) + '</' + tag + '>';
      }
      case 'details': return '<details><summary>' + inline(block.summary) + '</summary>' + blocks(block.blocks) + '</details>';
      case 'list': {
        const tag = block.ordered ? 'ol' : 'ul';
        return '<' + tag + '>' + block.items.map(item => '<li>' + inline(item) + '</li>').join('') + '</' + tag + '>';
      }
      case 'table': {
        const cell = tokens => inline(tokens, protectTableTokens);
        return engineeringTableMarkup(block.header.map(cell), block.rows.map(row => row.map(cell)), t);
      }
      case 'diagram': {
        const workshopId = /^system-context\.(?:ru|en)$/.test(edition) ? edition + '.workshop' : null;
        if (typeof block.id !== 'string' || (block.id !== edition && block.id !== workshopId &&
          !(block.id.startsWith(edition + '.') && /^(?:[2-9]|[1-9][0-9]+)$/.test(block.id.slice(edition.length + 1))))) return '';
        const title = typeof block.title === 'string' && block.title.trim() ? block.title : lessonTitle;
        const description = typeof block.description === 'string' ? block.description : '';
        const source = typeof block.source === 'string' && block.sourceFormat !== 'svg' ? block.source : '';
        const sourceFormat = block.sourceFormat === 'bpmn' ? 'bpmn' : 'mmd';
        const diagram = {id:block.id, title, description, source, sourceFormat};
        diagrams.set(block.id, diagram);
        return '<figure class="engineering-figure">' + diagramImage(diagram, true) + '<figcaption>' +
          (description ? '<p>' + esc(description) + '</p>' : '') +
          '<button type="button" class="btn" data-engineering-diagram="' + esc(block.id) + '" aria-haspopup="dialog">' +
          t('Увеличить схему', 'Enlarge diagram') + '</button></figcaption></figure>';
      }
      default: throw Error('ENGINEERING_INVALID_BLOCK');
    }
  }).join('');
  return blocks;
}

async function load(url, signal) {
  const response = await fetch(url, {credentials:'omit', redirect:'error', signal});
  if (!response.ok) throw Error('ENGINEERING_PREVIEW_UNAVAILABLE');
  return response.json();
}

function draftStorageKey(courseId, asset, locale) {
  const scope = courseId === ENGINEERING_PREVIEW_COURSE ? '' : courseId + ':';
  return 'nexus:engineering-preview:' + scope + 'lab:v1:' + asset + ':' + locale;
}

function downloadBlob(blob, filename) {
  const href = URL.createObjectURL(blob);
  Object.assign(document.createElement('a'), {href,download:filename}).click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

function downloadText(text, filename, type = 'text/plain;charset=utf-8') {
  downloadBlob(new Blob([text], {type}), filename);
}

export async function mountEngineeringPreview(root, {route, locale, isCurrent, openAssistant, onLesson}) {
  const courseId = route.get('course');
  const topics = engineeringPreviewModules(courseId).flatMap(module => module.topics);
  const architecture = courseId === ENGINEERING_PREVIEW_COURSE;
  const base = new URL('../courses/' + courseId + '/preview/', import.meta.url);
  const language = isEngineeringRelease() && ['ru','en'].includes(route.get('locale')) ? {locale:route.get('locale')} : {};
  const courseHref = (extra = {}) => engineeringPreviewHref({course:courseId,...language,...extra});
  const lessonHref = (lesson, stage = 'explanation') => courseHref({lesson, stage});
  const diagramURL = id => new URL('diagrams/' + id + '.' +
    (document.documentElement.dataset.nexusTheme === 'day' ? 'day' : 'night') + '.svg', base).href;
  const diagramImage = ({id, title}, lazy = false) => '<img data-engineering-diagram-image="' + esc(id) +
    '" decoding="async"' + (lazy ? ' loading="lazy"' : '') + ' src="' + esc(diagramURL(id)) + '" alt="' + esc(title) + '">';
  const en = locale === 'en';
  locale = en ? 'en' : 'ru';
  const t = (ru, english) => en ? english : ru;
  const foundations = courseId === FOUNDATIONS_PREVIEW_COURSE;
  const developerTools = courseId === TOOLS_PREVIEW_COURSE;
  const gitCollaboration = courseId === GIT_PREVIEW_COURSE;
  const name = foundations ? t('Основы программной инженерии', 'Software engineering foundations') :
    developerTools ? t('Инструменты и среда разработчика', 'Developer tools and environment') :
    gitCollaboration ? t('Git и командная разработка', 'Git and Team Development') :
    architecture ? t('Архитектура информационных систем', 'Information systems architecture') :
    t('Методы и средства проектирования информационных систем и технологий', 'Information Systems Design Methods and Tools');
  const errorMessage = t('Материал не удалось открыть. Обновите страницу и попробуйте снова.', 'This material could not be opened. Refresh and try again.');
  const controller = new AbortController();
  const {signal} = controller;
  const loadMaterial = relative => load(new URL(relative, base), signal);
  const loadDocumentFiles = async () => {
    const documentIndex = await loadMaterial('documents/index.json');
    if (documentIndex.schemaVersion !== 1 || !Array.isArray(documentIndex.files)) throw Error('ENGINEERING_DOCUMENT_INDEX_INVALID');
    return new Set(documentIndex.files.map(record => record.file).filter(isEngineeringDocument));
  };
  const drafts = engineeringDrafts(isEngineeringRelease());
  const pendingDrafts = new Map();
  const dialogs = new Set();
  const resizeTables = new ResizeObserver(entries => {
    for (const {target} of entries) {
      const scroller = target.closest('.engineering-table');
      scroller.previousElementSibling.hidden = scroller.scrollWidth <= scroller.clientWidth + 1;
    }
  });
  const observeTables = (container, action = 'observe') => {
    for (const element of container.querySelectorAll('.engineering-table, .engineering-table > table')) {
      resizeTables[action](element);
    }
  };
  let dialogCount = 0;
  const dispose = () => {
    controller.abort();
    resizeTables.disconnect();
    for (const popup of dialogs) {popup.close(); popup.remove();}
  };
  const heading = route.get('lesson');
  const index = topics.indexOf(heading);
  const stageIndex = Math.max(0, stages.findIndex(([id]) => id === route.get('stage')));
  const [stage] = stages[stageIndex];
  const layout = content => '<section class="engineering-preview" lang="' + locale + '">' + content + '<p role="status" data-engineering-status></p></section>';
  const showError = message => {
    const status = [...dialogs].at(-1)?.querySelector('[data-engineering-status]') ?? root.querySelector('[data-engineering-status]');
    if (status) status.textContent = message;
  };
  root.addEventListener('click', async event => {
    if (isEngineeringRelease()) {
      const button = event.target.closest('button[data-engineering-file]');
      if (!button || button.disabled || event.defaultPrevented || !isCurrent()) return;
      const file = button.dataset.engineeringFile;
      const view = button.dataset.engineeringDocumentAction === 'view';
      if (view && !file.endsWith('.pdf')) return;
      button.disabled = true;
      // Открываем вкладку по действию пользователя до ожидания загрузки.
      const tab = view ? window.open('about:blank', '_blank') : null;
      try {
        if (tab) tab.opener = null;
        const {blob, filename} = await readEngineeringDownload(courseId, file, signal);
        if (!isCurrent() || signal.aborted || !button.isConnected) {
          tab?.close();
          return;
        }
        showError('');
        if (tab && !tab.closed) {
          const href = URL.createObjectURL(blob);
          setTimeout(() => URL.revokeObjectURL(href), 60000);
          tab.location.replace(href);
        } else {
          downloadBlob(blob, filename);
          if (view) showError(t('Вместо новой вкладки PDF сохранён в загрузки.', 'The PDF was downloaded because the new tab was unavailable.'));
        }
      } catch {
        tab?.close();
        if (isCurrent() && !signal.aborted) showError(t('Не удалось загрузить и проверить файл. Повторите загрузку при подключении к сети.',
          'The file could not be downloaded and verified. Try again when connected.'));
      } finally {
        button.disabled = false;
      }
      return;
    }
    if (navigator.onLine || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
      event.shiftKey || event.altKey || !isCurrent()) return;
    const link = event.target.closest('a[download][data-engineering-document-action="download"]');
    if (!link) return;
    const url = new URL(link.href);
    const documents = new URL('documents/', base).href;
    if (!url.href.startsWith(documents)) return;
    const filename = url.href.slice(documents.length);
    if (!isEngineeringDocument(filename)) return;
    event.preventDefault();
    try {
      // Direct browser downloads can bypass the service worker even for prepared files.
      const response = await fetch(url, {credentials:'omit', redirect:'error', signal});
      if (!response.ok) throw Error('ENGINEERING_OFFLINE_DOCUMENT_UNAVAILABLE');
      const blob = await response.blob();
      if (isCurrent() && !signal.aborted) {
        showError('');
        downloadBlob(blob, filename);
      }
    } catch {
      if (isCurrent() && !signal.aborted) showError(t('Файл пока недоступен без сети. Подключитесь и подготовьте курс для офлайна.',
        'This file is unavailable offline. Reconnect and prepare the course for offline use.'));
    }
  }, {signal});
  const saveDrafts = () => {
    try {
      for (const [key, draft] of pendingDrafts) {
        drafts.setItem(key, draft);
        pendingDrafts.delete(key);
      }
      return true;
    } catch {
      showError(t('Браузер не сохранил черновик. Скачайте его или повторите сохранение.', 'The browser could not save the draft. Download it or try saving again.'));
      return false;
    }
  };
  addEventListener('beforeunload', event => {
    if (pendingDrafts.size && !saveDrafts()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }, {signal});
  const result = {prepareNavigation:saveDrafts, restoreRouteOnSaveFailure:true, dispose};
  const showDialog = (title, markup, trigger) => {
    const scroller = trigger.closest('dialog[open]') ?? document.scrollingElement;
    const position = {top:scroller.scrollTop, left:scroller.scrollLeft, behavior:'instant'};
    const current = document.createElement('dialog');
    const labelId = 'engineering-dialog-title-' + ++dialogCount;
    current.className = 'engineering-dialog';
    current.setAttribute('aria-labelledby', labelId);
    current.innerHTML = '<header><h2 id="' + labelId + '">' + esc(title) + '</h2>' +
      closeButton(t('Закрыть', 'Close')) + '</header><div class="engineering-material">' + markup +
      '<p role="status" data-engineering-status></p></div>';
    current.addEventListener('close', () => {
      observeTables(current, 'unobserve');
      dialogs.delete(current);
      current.remove();
      if (isCurrent() && !signal.aborted) {
        trigger.focus({preventScroll:true});
        scroller.scrollTo(position);
      }
    }, {once:true});
    dialogs.add(current);
    root.append(current);
    current.showModal();
    observeTables(current);
    return current;
  };

  try {
    const [{modules}] = await Promise.all([loadEngineeringPreviewCurriculum(courseId), loadStyles()]);
    const flattened = modules.flatMap(module => module.topics);
    const module = modules.find(item => item.topics.some(topic => topic.id === heading));
    const draftNote = drafts.sessionOnly
      ? t('Черновик доступен в этой вкладке. Скачайте работу перед закрытием.', 'Your draft stays in this tab. Download your work before closing it.')
      : t('Черновики лабораторных сохраняются в этом браузере.', 'Lab drafts are saved in this browser.');
    const previewNotice = isEngineeringRelease()
      ? (gitCollaboration ? t('Доступен модуль 1 из 6. Курс развивается. ', 'Module 1 of 6 is available. More modules are in development. ') : '') + draftNote
      : t('Локальный просмотр курса. Черновики лабораторных хранятся в этом браузере.', 'Local course preview. Lab drafts are stored in this browser.');
    const documentTitle = t('Документы и шаблоны', 'Documents and templates');
    const preparationTitle = t('Подготовка к первой разработке', 'Prepare for your first project');
    const preparationHref = courseHref({tab:'prepare'});
    if (!isCurrent()) return result;
    if (heading && index < 0) throw Error('ENGINEERING_TOPIC_UNKNOWN');
    if (index < 0) {
      const selected = modules.find(item => item.id === route.get('module'))?.id;
      const hasCapstone = modules.at(-1).id.endsWith('.m6');
      const sections = hasCapstone ? ['practice','final','documents'] : ['practice','documents'];
      if (foundations) sections.push('prepare');
      const section = sections.includes(route.get('tab')) ? route.get('tab') : 'outline';
      const moduleHref = id => courseHref({module:id});
      const mapped = modules.map(item => ({
        id:item.id, title:item.title[locale], description:item.goals[locale].join(' '), criterion:item.completion[locale],
        topics:item.topics.map(topic => ({id:topic.id, title:topic.title[locale], href:lessonHref(topic.id)})),
      }));
      const labs = hasCapstone ? modules.slice(0,-1) : modules;
      const counts = [topics.length, modules.length, labs.length];
      if (hasCapstone) counts.push(1);
      const labels = en ? [
        topics.length === 1 ? 'lesson' : 'lessons', modules.length === 1 ? 'module' : 'modules',
        labs.length === 1 ? 'lab' : 'labs', 'capstone',
      ] : [
        ({one:'тема',few:'темы'})[new Intl.PluralRules('ru').select(topics.length)] ?? 'тем', modules.length >= 5 ? 'модулей' : modules.length === 1 ? 'модуль' : 'модуля',
        labs.length >= 5 ? 'лабораторных' : labs.length === 1 ? 'лабораторная' : 'лабораторные', 'итоговая работа',
      ];
      const hero = courseHeroMarkup({id:courseId, locale, title:name, symbol:developerTools ? '>_' : gitCollaboration ? 'Git' : t('ИС','IS'), description:previewNotice, includeStyles:false,
        academyHref, facts:counts.map((count, item) => [count, labels[item]])});
      const tabs = courseTabsMarkup(locale, [
        {href:courseHref(),title:t('Учебная траектория','Learning path'),active:section==='outline'},
        ...(foundations ? [{href:preparationHref,title:preparationTitle,active:section==='prepare'}] : []),
        {href:courseHref({tab:'practice'}),title:t('Лабораторные','Labs'),active:section==='practice'},
        ...(hasCapstone ? [{href:courseHref({tab:'final'}),title:t('Итоговая работа','Capstone'),active:section==='final'}] : []),
        {href:courseHref({tab:'documents'}),title:documentTitle,active:section==='documents'},
      ]);
      const navigation = courseNavigationMarkup({locale, selectedModule:selected, overviewHref:courseHref(), moduleHref, includeStyles:false,
        modules:mapped});
      const work = section==='final' ? [modules.at(-1)] : labs;
      const workMarkup = '<div class="engineering-work-grid">' + work.map(item => {
        const assignment = item.topics.at(-1);
        return '<section class="engineering-material"><h2>' + esc(item.title[locale]) +
          '</h2><p>' + esc(item.completion[locale]) + '</p><a class="btn primary" href="' + esc(lessonHref(assignment.id, 'practice')) + '">' +
          esc(assignment.title[locale]) + ' <span aria-hidden="true">→</span></a></section>';
      }).join('') + '</div>';
      const tools = '<div class="engineering-lesson-actions"><button type="button" class="btn" data-engineering-offline>' +
        t('Подготовить курс для офлайна','Prepare course for offline use') + '</button></div>';
      const first = mapped[0].topics[0];
      let sectionContent = workMarkup;
      if (section === 'outline') {
        const start = foundations ? '<section class="academy-course-continue" data-engineering-preparation-card>' +
          '<div><strong>' + preparationTitle + '</strong><p>' +
          t('Откройте учебный архив и запустите Service Desk на своём компьютере.',
            'Open the teaching archive and run Service Desk on your computer.') + '</p></div>' +
          '<div class="engineering-lesson-actions"><a class="btn primary" href="' + esc(preparationHref) + '">' +
          t('Подготовить рабочую среду →', 'Set up my workspace →') + '</a><a class="btn" href="' + esc(first.href) + '">' +
          t('Перейти к первому уроку', 'Go to the first lesson') + '</a></div></section>' :
          courseContinueMarkup({locale,title:first.title,href:first.href,visited:false});
        sectionContent = (selected ? '' : start) + navigation;
      }
      if (section === 'prepare') {
        const {beginnerGuideMarkup,bindBeginnerToolsLink} = await import('./engineering-beginner-guide.mjs');
        if (!isCurrent()) return result;
        root.innerHTML = layout(courseBackMarkup(locale,courseHref()) + tabs +
          beginnerGuideMarkup({locale,base,courseHref,lessonHref}));
        bindBeginnerToolsLink(root,{locale,signal,isCurrent});
        return result;
      }
      if (section === 'documents') {
        const files = await loadDocumentFiles();
        if (!isCurrent()) return result;
        sectionContent = '<section data-engineering-document-catalog><h2>' + documentTitle + '</h2><div class="engineering-work-grid">' +
          modules.map((item, number) => '<article class="engineering-material" data-engineering-document-module="' + esc(item.id) + '"><h3>' +
            t('Модуль ', 'Module ') + (number + 1) + ' · ' + esc(item.title[locale]) + '</h3>' +
            engineeringModuleDocuments(item.id, locale, base, t, files) + '</article>').join('') + '</div></section>';
      }
      root.innerHTML = layout(hero + tools + tabs + sectionContent);
      const prepare = root.querySelector('[data-engineering-offline]');
      prepare.addEventListener('click', async () => {
        prepare.disabled = true;
        try {
          const {prepareEngineeringOfflinePack} = await import('../pwa/engineering-offline-pack.mjs');
          await prepareEngineeringOfflinePack({courseId, signal, onProgress:(done,total) => showError(
            t('Подготовлено файлов ', 'Files prepared ') + done + '/' + total)});
          if (isCurrent()) showError(t('Курс подготовлен. Эту страницу можно снова открыть без сети.',
            'The course is prepared. You can reopen this page without a connection.'));
        } catch { if (isCurrent()) showError(t('Подготовку не удалось завершить. Проверьте подключение и место в браузере.',
          'Preparation could not be completed. Check your connection and browser storage.')); }
        finally { if (isCurrent()) prepare.disabled = false; }
      }, {signal});
      return result;
    }

    const topic = flattened[index];
    const edition = heading.split('.').at(-1) + '.' + locale;
    const material = await loadMaterial('lessons/' + edition + '.json');
    if (!isCurrent()) return result;
    if (material.schemaVersion !== 1 || material.courseId !== courseId || material.lessonId !== heading ||
      material.locale !== locale || material.title !== topic.title[locale] || !Array.isArray(material.stages?.[stage]) ||
      !material.stages[stage].length) throw Error('ENGINEERING_PREVIEW_INVALID');
    const diagrams = new Map();
    const prototypeAvailable = courseId === DESIGN_METHODS_PREVIEW_COURSE && ['is-design-methods.m5', 'is-design-methods.m6'].includes(module.id);
    const ideLab = module.id === TOOLS_PREVIEW_COURSE + '.m3';
    const dependenciesLab = module.id === TOOLS_PREVIEW_COURSE + '.m4';
    const profilingLab = module.id === TOOLS_PREVIEW_COURSE + '.m5';
    const workspaceCapstone = module.id === TOOLS_PREVIEW_COURSE + '.m6';
    const toolsWithStarter = ideLab || dependenciesLab || profilingLab || workspaceCapstone;
    const terminalPractice = module.id === TOOLS_PREVIEW_COURSE + '.m2' || toolsWithStarter;
    const content = renderer({edition, lessonTitle:material.title, t, diagrams, topics, courseHref, lessonHref, diagramImage,
      prototypeAvailable, terminalPractice});
    const link = (href, label, css = 'btn') => '<a class="' + css + '" href="' + esc(href) + '">' + esc(label) + '</a>';
    const topicLink = (position, prefix, css) => link(lessonHref(flattened[position].id), prefix + flattened[position].title[locale], css);
    const neighbours = '<nav class="academy-lesson-neighbours" aria-label="' + t('Соседние темы', 'Adjacent lessons') + '">' +
      (index ? topicLink(index - 1, t('← Предыдущий урок: ', '← Previous lesson: ')) : '') +
      (index + 1 < topics.length ? topicLink(index + 1, t('Следующий урок: ', 'Next lesson: ')) : '') + '</nav>';
    const stageTabs = '<nav class="academy-lesson-stages" aria-label="' + t('Этапы урока', 'Lesson stages') + '">' + stages.map(([id, ru, english]) =>
      '<a href="' + esc(lessonHref(heading, id)) + '"' + (stage === id ? ' aria-current="step"' : '') + '>' + t(ru,english) + '</a>').join('') + '</nav>';
    const continuation = stageIndex === 0 ? link(lessonHref(heading,'selfcheck'),t('Дальше: самопроверка →','Next: self-check →'),'btn primary') :
      stageIndex === 1 ? link(lessonHref(heading,'practice'),t('Перейти к практике →','Go to practice →'),'btn primary') :
      index + 1 < topics.length ? topicLink(index + 1, t('Следующий урок: ', 'Next lesson: '), 'btn primary') :
      link(courseHref(),t('Вернуться к программе курса →','Return to the course outline →'),'btn primary');
    const stageTitle = stage === 'selfcheck' ? t('Самопроверка', 'Self-check') : stage === 'practice' ?
      material.practiceTitle || (material.lab ? t('Лабораторная работа', 'Lab') : t('Практика для портфолио','Portfolio practice')) : '';
    const gitDocuments = gitCollaboration && stage === 'practice' ? await loadDocumentFiles() : undefined;
    if (!isCurrent()) return result;
    const labDocuments = stage === 'practice' && (material.lab || gitCollaboration || module.id === 'is-design-methods.m3') ?
      '<section class="engineering-lab-documents" data-engineering-document-module="' + esc(module.id) + '"><h3>' + documentTitle + '</h3>' +
      (workspaceCapstone ? '<div class="engineering-lesson-actions"><button class="btn" type="button" data-engineering-asset="m6-template" aria-haspopup="dialog">' +
        t('Заполнить паспорт в браузере', 'Fill in the workspace record in the browser') + '</button></div>' : '') +
      engineeringModuleDocuments(module.id, locale, base, t, gitDocuments, material.lab ? undefined : heading.split('.').at(-1)) + '</section>' : '';
    const toolsStarter = toolsWithStarter && !material.lab && stage !== 'selfcheck' ?
      engineeringDocumentLinks(module.id, locale, base, t).starter : '';
    const studioExercise = '#' + new URLSearchParams({course:'python',
      lesson:profilingLab ? 'python.iteration-value-position' : dependenciesLab ? 'python.stdlib-imports' : 'python.first-program',stage:'practice',locale});
    const practiceEnvironment = stage !== 'practice' ? '' : gitCollaboration ? '<p class="engineering-lesson-actions">' +
      t('Выполните команды Git в PowerShell на своём компьютере, в отдельной учебной папке из задания.',
        'Run the Git commands in PowerShell on your computer, in the separate training folder described in the exercise.') + '</p>' :
      foundations ? '<p class="engineering-lesson-actions">' +
      link(preparationHref,t('Где выполнять практику и запускать код', 'Where to do the practice and run code')) + '</p>' :
      ideLab ? '<div class="engineering-lesson-actions"><p>' +
        t('Практику Service Desk выполняйте в VS Code и Python на своём компьютере. В Code Studio можно отдельно запустить короткий пример на Python.',
          'Use VS Code and Python on your computer for Service Desk. You can run a separate short Python exercise in Code Studio.') +
        '</p>' + link(studioExercise,t('Открыть упражнение в Code Studio', 'Open the exercise in Code Studio')) + '</div>' :
      dependenciesLab ? '<div class="engineering-lesson-actions"><p>' +
        t('Окружения и пакеты подготовьте в PowerShell на своём компьютере. В Code Studio можно отдельно потренироваться с импортами стандартной библиотеки.',
          'Prepare environments and packages in PowerShell on your computer. Use Code Studio for a separate standard-library import exercise.') +
        '</p>' + link(studioExercise,t('Открыть упражнение в Code Studio', 'Open the exercise in Code Studio')) + '</div>' :
      profilingLab ? '<div class="engineering-lesson-actions"><p>' +
        t('Лабораторную с pdb и cProfile выполняйте в локальном Python. В Code Studio можно отдельно потренироваться с циклом на коротком входе.',
          'Use local Python for the lab with pdb and cProfile. Code Studio provides a separate loop exercise with short input.') +
        '</p>' + link(studioExercise,t('Открыть упражнение в Code Studio', 'Open the exercise in Code Studio')) + '</div>' :
      workspaceCapstone ? '<p class="engineering-lesson-actions">' +
        t('Для этой работы нужны PowerShell и локальный Python. Откройте папку проекта в VS Code или работайте из терминала.',
          'Use PowerShell and local Python for this work. Open the project folder in VS Code or work from the terminal.') + '</p>' : '';
    const stageBlocks = material.stages[stage];
    let stageContent;
    const workspaceSetup = heading === TOOLS_PREVIEW_COURSE + '.local-workspace-and-versions';
    const terminalSetup = heading === TOOLS_PREVIEW_COURSE + '.terminal-first-commands';
    const ideWorkspace = heading === TOOLS_PREVIEW_COURSE + '.ide-first-workspace';
    const ideSearch = heading === TOOLS_PREVIEW_COURSE + '.ide-code-navigation';
    const dependencyOutput = heading === TOOLS_PREVIEW_COURSE + '.python-virtual-environments';
    const debuggerOutput = heading === TOOLS_PREVIEW_COURSE + '.debugger-first-steps';
    const performanceOutput = heading === TOOLS_PREVIEW_COURSE + '.python-performance-measurement';
    if ((workspaceSetup || terminalSetup) && stage === 'explanation') {
      const screenshot = esc(new URL('beginner/vscode-workspace.png',base).href);
      const phase = stageBlocks.findIndex(block => block.type === 'heading');
      const guideImage = '<figure class="engineering-beginner-figure" data-engineering-workspace-photo>' +
        '<a class="engineering-beginner-screenshot" href="' + screenshot + '" target="_blank" rel="noopener noreferrer">' +
        '<img src="' + screenshot + '" loading="lazy" decoding="async" width="1442" height="901" alt="' +
        t('Верхнее меню VS Code с выделенными File и Terminal. Слева учебные папки.', 'VS Code menu with File and Terminal marked. Training folders on the left.') +
        '"></a><figcaption>' + (terminalSetup ?
          t('В реальном окне VS Code меню Terminal находится в верхней строке. Выберите Terminal → New Terminal.',
            'In the real VS Code window, the menu bar contains Terminal. Choose Terminal → New Terminal.') :
          t('Фактическое окно VS Code после запуска примера. File открывает папку, Terminal открывает меню терминала.',
            'A real VS Code window after running the example. Use File to open the folder and Terminal to open the terminal menu.')) +
        '</figcaption></figure>' + (workspaceSetup ? '<p>' + link(studioExercise,t('Попробовать первую программу в Code Studio',
          'Try your first program in Code Studio')) + '</p>' : '');
      stageContent = content(stageBlocks.slice(0, phase + 1)) + guideImage + content(stageBlocks.slice(phase + 1));
    } else if ((ideWorkspace || ideSearch || dependencyOutput) && stage === 'explanation') {
      const screenshot = esc(new URL(dependencyOutput ? 'dependencies/local-run.' + locale + '.png' :
        ideWorkspace ? 'ide/workspace.png' : 'ide/search.png', base).href);
      const caption = ideWorkspace ?
        t('Слева Explorer с папкой workspace и исходниками. Справа редактор с открытым __main__.py.',
          'Explorer on the left shows the workspace folder and sources. The editor on the right shows __main__.py.') :
        ideSearch ? t('Слева поиск store.register и единственный результат в __main__.py. Справа открыт найденный вызов в строке 63.',
          'Search on the left shows one result for store.register in __main__.py. The editor shows the matching call at line 63.')
          : t('Записанный вывод двух запусков. Проект A импортировал версию 1.0.0 и вернул 2500 мм. Проект B импортировал 2.0.0 и вернул 250 мм.',
            'Recorded output from two runs. Project A imported 1.0.0 and returned 2500 mm. Project B imported 2.0.0 and returned 250 mm.');
      const phase = stageBlocks.findIndex(block => block.type === 'heading');
      stageContent = content(stageBlocks.slice(0, phase + 1)) +
        '<figure class="engineering-figure" ' + (dependencyOutput ? 'data-engineering-runtime-evidence' : 'data-engineering-ide-photo') +
        '><img src="' + screenshot + '" loading="lazy" decoding="async"' +
        (dependencyOutput ? ' width="1160" height="470"' : ' width="1202" height="801"') +
        ' alt="' + esc(caption) + '"><figcaption><p>' +
        esc(caption) + '</p><a class="btn" href="' + screenshot + '" target="_blank" rel="noopener noreferrer">' +
        t('Открыть снимок в полном размере', 'Open the full-size screenshot') + '</a></figcaption></figure>' +
        content(stageBlocks.slice(phase + 1));
    } else if ((debuggerOutput || performanceOutput) && stage === 'explanation') {
      const visual = (file, caption, width, height) => {
        const url = esc(new URL('debug-profile/' + file, base).href);
        return '<figure class="engineering-figure" data-engineering-debug-evidence><img src="' + url +
          '" loading="lazy" decoding="async" width="' + width + '" height="' + height + '" alt="' + esc(caption) +
          '"><figcaption><p>' + esc(caption) + '</p><a class="btn" href="' + url + '" target="_blank" rel="noopener noreferrer">' +
          t('Открыть иллюстрацию в полном размере', 'Open the full-size illustration') + '</a></figcaption></figure>';
      };
      const phase = stageBlocks.findIndex(block => block.type === 'heading');
      const observed = debuggerOutput ?
        visual('breakpoint.' + locale + '.png', t('Записанный сеанс pdb. Стек ведёт в normalize_status, значение после вызова сохраняет пробелы, результат review.',
          'Recorded pdb session. The stack leads to normalize_status, its returned value retains spaces, and the report selects review.'), 1160, 470) +
        visual('vscode-restricted.png', t('Фактический экран VS Code. Ограниченный режим запросил доверие к папке при запуске. Практический сеанс выполнен в pdb.',
          'Actual VS Code window. Restricted Mode requested workspace trust at launch. The hands-on session ran in pdb.'), 1202, 801) :
        visual('performance.' + locale + '.png', t('Медианы девяти замеров на вариант. При 4000 записях 18,31 и 0,47 мс, при 16 000 записях 79,83 и 1,86 мс.',
          'Medians from nine runs per implementation. At 4,000 records 18.31 and 0.47 ms, and at 16,000 records 79.83 and 1.86 ms.'), 1160, 470);
      stageContent = content(stageBlocks.slice(0, phase + 1)) + observed + content(stageBlocks.slice(phase + 1));
    } else stageContent = content(stageBlocks);
    root.innerHTML = layout(courseBackMarkup(locale,courseHref()) +
      '<p class="engineering-module-link"><a href="' + esc(courseHref({module:module.id})) + '">' + esc(module.title[locale]) + '</a></p>' +
      '<header class="academy-lesson-context engineering-lesson-header"><div><span>' + t('Тема','Lesson') + ' ' + (index + 1) + '/' + topics.length +
      '</span><strong>' + esc(material.title) + '</strong>' + academyLessonMenuToggle(locale) + '</div>' + stageTabs +
      academyLessonMenuPanel({locale, programHref:courseHref(), assistantEnabled:true}) + '</header>' +
      neighbours + '<div class="engineering-lesson-actions"><button type="button" class="btn" data-akronikl-open>' +
      t('Разобрать с Akronikl','Discuss with Akronikl') + '</button></div>' +
      '<article class="engineering-material" data-engineering-lesson="' + esc(heading) + '" data-stage="' + stage + '"><h1>' + esc(material.title) +
      '</h1>' + (stageTitle ? '<h2>' + esc(stageTitle) + '</h2>' : '') + practiceEnvironment + labDocuments + toolsStarter +
      stageContent + '</article>' +
      (stage === 'explanation' ? academyLessonResourcesMarkup(locale) : '') +
      '<nav class="academy-lesson-continuation" aria-label="' + t('Продолжить обучение', 'Continue learning') + '">' + continuation + '</nav>');
    observeTables(root);
    onLesson({courseId,lessonId:heading,sectionId:stage,taskId:null,code:null,stdin:null,stdout:null,stderr:null,attempts:[]});
    bindAcademyLessonMenu(root, {locale,courseId,topicId:heading,title:material.title,offline:true,signal,isCurrent,openAssistant,showError});
    document.addEventListener('nexus-appearance-change', () => {
      for (const image of root.querySelectorAll('[data-engineering-diagram-image]')) {
        const next = diagramURL(image.dataset.engineeringDiagramImage);
        if (image.src !== next) image.src = next;
      }
      for (const svg of root.querySelectorAll('[data-engineering-diagram-svg]')) svg.href = diagramURL(svg.dataset.engineeringDiagramSvg);
    }, {signal});
    root.addEventListener('click', async event => {
      const copy = event.target.closest('[data-engineering-copy-command]');
      if (copy && terminalPractice && isCurrent()) {
        const command = copy.closest('.engineering-command');
        const status = command.querySelector('[data-engineering-copy-status]');
        try {
          await navigator.clipboard.writeText(command.querySelector('code').textContent);
          if (isCurrent()) status.textContent = t('Скопировано.', 'Copied.');
        } catch {
          if (isCurrent()) status.textContent = t('Выделите и скопируйте текст вручную.', 'Select and copy the text directly.');
        }
        return;
      }
      const routeLink = event.target.closest('dialog[open] a[href^="#"]');
      if (routeLink && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        const destination = new URLSearchParams(routeLink.hash.slice(1));
        const current = new URLSearchParams(location.hash.slice(1));
        destination.sort();
        current.sort();
        if (destination.toString() === current.toString()) {
          event.preventDefault();
          for (const popup of [...dialogs].reverse()) popup.close();
          return;
        }
      }
      const trigger = event.target.closest('[data-engineering-asset],[data-engineering-source],[data-engineering-diagram],[data-engineering-prototype]');
      if (!trigger || trigger.disabled || !isCurrent()) return;
      if (prototypeAvailable && trigger.hasAttribute('data-engineering-prototype')) {
        const title = t('Учебный прототип Nexus Service Desk', 'Nexus Service Desk teaching prototype');
        const href = new URL(engineeringPrototypeFile(locale), base);
        const release = isEngineeringRelease();
        let html;
        trigger.disabled = true;
        try {
          if (release) {
            const {blob} = await readEngineeringDownload(courseId, engineeringPrototypeFile(locale), signal);
            html = await blob.text();
          } else {
            const response = await fetch(href,{credentials:'omit',redirect:'error',signal});
            await response.body?.cancel();
            if (!response.ok || response.headers.get('content-security-policy') !== ENGINEERING_PROTOTYPE_SANDBOX) {
              throw Error('ENGINEERING_PROTOTYPE_UNAVAILABLE');
            }
          }
        } catch {
          if (isCurrent() && !signal.aborted) showError(t('Не удалось открыть учебный прототип.', 'The teaching prototype could not be opened.'));
          return;
        } finally { trigger.disabled = false; }
        if (!isCurrent() || signal.aborted) return;
        const url = esc(href.href);
        const label = t('Скачать прототип (HTML)', 'Download prototype (HTML)');
        const download = release ? engineeringReleaseButton(engineeringPrototypeFile(locale), label) :
          '<a class="btn" href="' + url + '" download>' + label + '</a>';
        const source = release ? 'sandbox="' + ENGINEERING_FRAME_PERMISSIONS + '"' : 'src="' + url + '"';
        const opened = showDialog(title, '<div class="engineering-lesson-actions">' + download + '</div>' +
          '<iframe data-engineering-prototype-frame referrerpolicy="no-referrer" title="' +
          esc(title) + '" ' + source + '></iframe>', trigger);
        opened.classList.add('engineering-prototype-dialog');
        const frame = opened.querySelector('iframe');
        if (release) frame.srcdoc = html;
        const closeFromPreview = message => {
          if (message.source === frame.contentWindow && message.origin === 'null' &&
              message.data === 'nexus-service-desk:escape' && opened.open) opened.close();
        };
        window.addEventListener('message', closeFromPreview, {signal});
        opened.addEventListener('close', () => window.removeEventListener('message', closeFromPreview), {once:true});
        return;
      }
      if (trigger.hasAttribute('data-engineering-diagram')) {
        const diagram = diagrams.get(trigger.dataset.engineeringDiagram);
        if (!diagram) return;
        const overviewFirst = foundations || courseId === DESIGN_METHODS_PREVIEW_COURSE && /\.m[3-6]$/.test(module.id);
        const opened = showDialog(diagram.title, (diagram.description ? '<p>' + esc(diagram.description) + '</p>' : '') +
          '<div class="engineering-diagram-tools"><label for="engineering-diagram-scale">' + t('Масштаб','Zoom') + '</label>' +
          '<select id="engineering-diagram-scale"><option value="fit"' + (overviewFirst ? ' selected' : '') + '>' + t('Целиком','Fit') + '</option>' +
          '<option value="detail"' + (overviewFirst ? '' : ' selected') + '>' + t('Детали','Detail') + '</option><option value="large">' + t('Крупно','Large') + '</option></select>' +
          '<a class="btn" data-engineering-diagram-svg="' + esc(diagram.id) + '" href="' + esc(diagramURL(diagram.id)) + '" download>' +
          t('Скачать SVG','Download SVG') + '</a>' + (diagram.source ? '<button type="button" class="btn" data-engineering-diagram-source>' +
          (diagram.sourceFormat === 'bpmn' ? t('Скачать исходник BPMN','Download BPMN source') :
            t('Скачать исходник Mermaid','Download Mermaid source')) + '</button>' : '') + '</div>' +
          '<div class="engineering-diagram-scroll" tabindex="0" role="region" aria-label="' +
          t('Прокручиваемая область схемы','Scrollable diagram area') + '" data-scale="' + (overviewFirst ? 'fit' : 'detail') + '">' + diagramImage(diagram) + '</div>', trigger);
        opened.classList.add('engineering-diagram-dialog');
        const viewport = opened.querySelector('.engineering-diagram-scroll');
        opened.querySelector('select').onchange = event => {viewport.dataset.scale = event.target.value;};
        const sourceDownload = opened.querySelector('[data-engineering-diagram-source]');
        if (sourceDownload) sourceDownload.onclick = () => downloadText(diagram.source, diagram.id + '.' + diagram.sourceFormat,
          diagram.sourceFormat === 'bpmn' ? 'application/xml;charset=utf-8' : undefined);
        return;
      }
      const asset = trigger.dataset.engineeringAsset;
      const source = trigger.dataset.engineeringSource;
      if (source ? !validSource(source) : !validAsset(asset)) return;
      trigger.disabled = true;
      showError('');
      try {
        if (source) {
          const url = new URL('../' + source, base);
          const response = await fetch(url,{credentials:'omit',redirect:'error',signal});
          if (!response.ok) throw Error('ENGINEERING_SOURCE_UNAVAILABLE');
          const payload = await response.text();
          if (!isCurrent() || signal.aborted) return;
          const filename = source.split('/').at(-1);
          const openapi = filename.endsWith('.openapi.json');
          const opened = showDialog(openapi ? t('Спецификация OpenAPI М3', 'Module 3 OpenAPI specification') : filename,
            openapi ? engineeringOpenApiMarkup(payload, t) : '<pre><code>' + esc(payload) + '</code></pre>' +
            '<button class="btn" type="button" data-engineering-download>' + t('Скачать файл','Download file') + '</button>', trigger);
          opened.querySelector('[data-engineering-download]').onclick = () => downloadText(payload, filename,
            filename.endsWith('.json') ? 'application/json;charset=utf-8' : undefined);
          return;
        }
        const doc = await loadMaterial('artifacts/' + asset + '.' + locale + '.json');
        if (!isCurrent() || signal.aborted) return;
        if (doc.schemaVersion !== 1 || doc.id !== asset || doc.locale !== locale || !Array.isArray(doc.blocks)) throw Error('ENGINEERING_PREVIEW_INVALID');
        const editable = asset.endsWith('template');
        const docs = engineeringDocumentLinks(courseId + '.' + (asset.match(/^m[2-6]/)?.[0] ?? 'm1'), locale, base, t);
        const documents = editable ? docs.starter : asset.endsWith('example') ? docs.example : '';
        const key = draftStorageKey(courseId,asset,locale);
        let previous;
        if (editable) {
          if (typeof doc.markdown !== 'string') throw Error('ENGINEERING_PREVIEW_INVALID');
          try { previous = pendingDrafts.get(key) ?? drafts.getItem(key); }
          catch { previous = pendingDrafts.get(key); }
        }
        const markup = editable
          ? '<label for="engineering-lab-work">' + t('Ваша работа', 'Your work') + '</label><textarea id="engineering-lab-work" rows="12" spellcheck="false" aria-describedby="engineering-draft-note">' +
            esc(previous ?? doc.markdown) + '</textarea><p id="engineering-draft-note" role="status">' +
            (previous == null ? draftNote
              : t('Черновик восстановлен.', 'Draft restored.')) +
            '</p><div class="engineering-lesson-actions"><button type="button" class="btn primary" data-engineering-download>' +
            t('Скачать мою работу','Download my work') + '</button><button type="button" class="btn" data-engineering-retry hidden>' +
            t('Повторить сохранение','Retry saving') + '</button></div>'
          : content(doc.blocks);
        const opened = showDialog(doc.title, documents + markup, trigger);
        if (!editable) return;
        const field = opened.querySelector('textarea');
        const note = opened.querySelector('#engineering-draft-note');
        const retry = opened.querySelector('[data-engineering-retry]');
        const save = () => {
          const saved = saveDrafts();
          retry.hidden = saved;
          note.textContent = saved ? (drafts.sessionOnly ? draftNote : t('Черновик сохранён в этом браузере.', 'Draft saved in this browser.'))
            : t('Черновик не сохранился. Повторите сохранение или скачайте работу.',
              'The draft was not saved. Try saving again or download your work.');
          if (saved) showError('');
        };
        if (pendingDrafts.has(key)) save();
        field.oninput = () => {
          pendingDrafts.set(key,field.value);
          save();
        };
        retry.onclick = save;
        opened.querySelector('[data-engineering-download]').onclick = () => {
          const suffix = asset === 'template' ? '' : '-' + asset.split('-')[0];
          downloadText(field.value, (architecture ? 'architecture-lab' : 'requirements-lab') + suffix + '.' + locale + '.md');
          if (pendingDrafts.delete(key)) {
            retry.hidden = true;
            showError('');
            note.textContent = t('Начато скачивание последней редакции. В браузере она не сохранена.',
              'Download started. The latest revision was not saved in this browser.');
          }
        };
      } catch { if (isCurrent() && !signal.aborted) showError(errorMessage); }
      finally { trigger.disabled = false; }
    }, {signal});
    return result;
  } catch {
    if (isCurrent()) root.innerHTML = layout(courseBackMarkup(locale, academyHref, 'academy') + '<p role="alert">' + errorMessage + '</p>');
    return result;
  }
}
