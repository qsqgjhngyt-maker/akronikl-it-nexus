import {courseBackMarkup, courseContinueMarkup, courseHeroMarkup, courseTabsMarkup} from './academy-course-header.mjs';
import {courseNavigationMarkup} from './academy-course-navigation.mjs';
import {academyLessonMenuPanel, academyLessonMenuToggle, academyLessonResourcesMarkup, bindAcademyLessonMenu} from './academy-lesson-menu.mjs';
import {ENGINEERING_PREVIEW_COURSE as courseId, ENGINEERING_PREVIEW_TOPICS as topics,
  engineeringPreviewHref, loadEngineeringPreviewCurriculum} from './engineering-preview-access.mjs';

const base = new URL('../courses/is-architecture/preview/', import.meta.url);
const styles = ['academy-lesson-appearance.css', 'engineering-academy-preview.css']
  .map(name => new URL('../styles/' + name, import.meta.url).href);
const validAsset = id => /^(?:m[2-6]-)?(?:brief|template|example)$/.test(id ?? '');
const validSource = file => /^artifacts\/[a-z0-9-]+\.(?:json|mjs|sql)$/.test(file ?? '');
const stages = [['explanation', 'Объяснение', 'Explanation'], ['selfcheck', 'Самопроверка', 'Self-check'], ['practice', 'Практика', 'Practice']];
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
}[char]));

const academyHref = engineeringPreviewHref({view:'academy'});
const courseHref = (locale, extra = {}) => engineeringPreviewHref({course:courseId, locale, ...extra});
const lessonHref = (locale, lesson, stage = 'explanation') => courseHref(locale, {lesson, stage});
const stylesheet = styles.map(url => '<link rel="stylesheet" href="' + esc(url) + '">').join('');
const closeButton = label => '<form method="dialog"><button class="btn" type="submit">' + label + '</button></form>';

function renderer(locale, edition, t) {
  const inline = tokens => tokens.map(token => {
    const value = esc(token.text);
    if (token.kind === 'code') return '<code>' + value + '</code>';
    if (token.kind === 'strong') return '<strong>' + value + '</strong>';
    if (token.kind !== 'link') return value;
    if (validAsset(token.asset)) return '<button type="button" class="engineering-inline-link" data-engineering-asset="' + esc(token.asset) + '" aria-haspopup="dialog">' + value + '</button>';
    if (validSource(token.file)) return '<button type="button" class="engineering-inline-link" data-engineering-source="' + esc(token.file) + '" aria-haspopup="dialog">' + value + '</button>';
    if (token.external) {
      const url = new URL(token.external);
      return url.protocol === 'https:' && !url.username && !url.password
        ? '<a href="' + esc(url.href) + '" target="_blank" rel="noopener noreferrer">' + value + '</a>' : value;
    }
    const href = topics.includes(token.lesson) ? lessonHref(locale, token.lesson) : courseHref(locale);
    return '<a href="' + esc(href) + '">' + value + '</a>';
  }).join('');
  const blocks = items => items.map(block => {
    switch (block.type) {
      case 'paragraph': return '<p>' + inline(block.text) + '</p>';
      case 'code': return '<pre><code>' + esc(block.text) + '</code></pre>';
      case 'heading': {
        const tag = block.level === 3 ? 'h3' : 'h2';
        return '<' + tag + '>' + inline(block.text) + '</' + tag + '>';
      }
      case 'details': return '<details><summary>' + inline(block.summary) + '</summary>' + blocks(block.blocks) + '</details>';
      case 'list': {
        const tag = block.ordered ? 'ol' : 'ul';
        return '<' + tag + '>' + block.items.map(item => '<li>' + inline(item) + '</li>').join('') + '</' + tag + '>';
      }
      case 'table': return '<div class="engineering-table"><table><thead><tr>' +
        block.header.map(cell => '<th scope="col">' + inline(cell) + '</th>').join('') +
        '</tr></thead><tbody>' + block.rows.map(row => '<tr>' + row.map(cell => '<td>' + inline(cell) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
      case 'diagram': {
        if (typeof block.id !== 'string' || (block.id !== edition &&
          !(block.id.startsWith(edition + '.') && /^(?:[2-9]|[1-9][0-9]+)$/.test(block.id.slice(edition.length + 1))))) return '';
        const alt = t('Схема учебного сервиса заявок. Связи также описаны в тексте урока.', 'Workshop request service diagram. Relationships are also described in the lesson text.');
        return '<figure>' + ['night', 'day'].map(theme => '<img data-diagram-theme="' + theme + '" decoding="async" loading="lazy" src="' +
          esc(new URL('diagrams/' + block.id + '.' + theme + '.svg', base).href) + '" alt="' + alt + '">').join('') +
          '<figcaption><button type="button" class="btn" data-engineering-diagram aria-haspopup="dialog">' + t('Увеличить схему', 'Enlarge diagram') + '</button></figcaption></figure>';
      }
      default: throw Error('ENGINEERING_INVALID_BLOCK');
    }
  }).join('');
  return blocks;
}

async function load(relative, signal) {
  const response = await fetch(new URL(relative, base), {credentials:'omit', redirect:'error', signal});
  if (!response.ok) throw Error('ENGINEERING_PREVIEW_UNAVAILABLE');
  return response.json();
}

function draftStorageKey(asset, locale) {
  return 'nexus:engineering-preview:lab:v1:' + asset + ':' + locale;
}

function downloadText(text, filename) {
  const href = URL.createObjectURL(new Blob([text], {type:'text/plain;charset=utf-8'}));
  Object.assign(document.createElement('a'), {href,download:filename}).click();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export async function mountEngineeringPreview(root, {route, locale, isCurrent, openAssistant, onLesson}) {
  const en = locale === 'en';
  locale = en ? 'en' : 'ru';
  const t = (ru, english) => en ? english : ru;
  const name = t('Архитектура информационных систем', 'Information systems architecture');
  const errorMessage = t('Материал не удалось открыть. Обновите страницу и попробуйте снова.', 'This material could not be opened. Refresh and try again.');
  const controller = new AbortController();
  const {signal} = controller;
  const pendingDrafts = new Map();
  let dialog;
  const dispose = () => {controller.abort(); dialog?.close(); dialog?.remove();};
  const heading = route.get('lesson');
  const index = topics.indexOf(heading);
  const stageIndex = Math.max(0, stages.findIndex(([id]) => id === route.get('stage')));
  const [stage] = stages[stageIndex];
  const layout = content => stylesheet + '<section class="engineering-preview" lang="' + locale + '">' + content + '<p role="status" data-engineering-status></p></section>';
  const showError = message => {
    const status = root.querySelector('[data-engineering-status]');
    if (status) status.textContent = message;
  };
  const saveDrafts = () => {
    try {
      for (const [key, draft] of pendingDrafts) {
        localStorage.setItem(key, draft);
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
    dialog?.close();
    dialog?.remove();
    dialog = document.createElement('dialog');
    dialog.className = 'engineering-dialog';
    dialog.setAttribute('aria-labelledby', 'engineering-dialog-title');
    dialog.innerHTML = '<header><h2 id="engineering-dialog-title">' + esc(title) + '</h2>' +
      closeButton(t('Закрыть', 'Close')) + '</header><div class="engineering-material">' + markup + '</div>';
    const current = dialog;
    current.addEventListener('close', () => {
      current.remove();
      if (isCurrent() && !signal.aborted) trigger.focus({preventScroll:true});
    }, {once:true});
    root.append(current);
    current.showModal();
    return current;
  };

  try {
    const {modules} = await loadEngineeringPreviewCurriculum();
    const flattened = modules.flatMap(module => module.topics);
    const module = modules.find(item => item.topics.some(topic => topic.id === heading));
    const alternate = en ? 'ru' : 'en';
    const languageLink = href => '<a class="btn engineering-language" lang="' + alternate + '" href="' + esc(href) + '">' +
      t('English', 'Русский') + '</a>';
    const previewNotice = t('Локальный просмотр курса. Черновики лабораторных хранятся в этом браузере.', 'Local course preview. Lab drafts are stored in this browser.');
    if (!isCurrent()) return result;
    if (index < 0) {
      const selected = modules.find(item => item.id === route.get('module'))?.id;
      const section = ['practice','final'].includes(route.get('tab')) ? route.get('tab') : 'outline';
      const moduleHref = id => courseHref(locale, {module:id});
      const mapped = modules.map(item => ({
        id:item.id, title:item.title[locale], description:item.goals[locale].join(' '), criterion:item.completion[locale],
        topics:item.topics.map(topic => ({id:topic.id, title:topic.title[locale], href:lessonHref(locale, topic.id)})),
      }));
      const labels = en ? ['lessons','modules','labs','capstone'] : ['тем','модулей','лабораторных','итоговая работа'];
      const hero = courseHeroMarkup({id:courseId, locale, title:name, symbol:t('ИС','IS'), description:previewNotice,
        academyHref, facts:[topics.length, modules.length, modules.length - 1, 1].map((count, item) => [count, labels[item]])});
      const tabs = courseTabsMarkup(locale, [
        {href:courseHref(locale),title:t('Учебная траектория','Learning path'),active:section==='outline'},
        {href:courseHref(locale,{tab:'practice'}),title:t('Лабораторные','Labs'),active:section==='practice'},
        {href:courseHref(locale,{tab:'final'}),title:t('Итоговая работа','Capstone'),active:section==='final'},
      ]);
      const navigation = courseNavigationMarkup({locale, selectedModule:selected, overviewHref:courseHref(locale), moduleHref, includeStyles:false,
        modules:mapped});
      const last = modules.at(-1);
      const work = section==='final' ? [last] : modules.slice(0,-1);
      const workMarkup = '<div class="engineering-work-grid">' + work.map(item => {
        const assignment = item.topics.at(-1);
        return '<section class="engineering-material"><h2>' + esc(item.title[locale]) +
          '</h2><p>' + esc(item.completion[locale]) + '</p><a class="btn primary" href="' + esc(lessonHref(locale, assignment.id, 'practice')) + '">' +
          esc(assignment.title[locale]) + ' <span aria-hidden="true">→</span></a></section>';
      }).join('') + '</div>';
      const tools = '<div class="engineering-lesson-actions">' + languageLink(courseHref(alternate,
        section!=='outline' ? {tab:section} : selected ? {module:selected} : {})) +
        '<button type="button" class="btn" data-engineering-offline>' + t('Подготовить курс для офлайна','Prepare course for offline use') + '</button></div>';
      const first = mapped[0].topics[0];
      root.innerHTML = layout(hero + tools + tabs + (section==='outline'
        ? (selected ? '' : courseContinueMarkup({locale,title:first.title,href:first.href,visited:false})) + navigation : workMarkup));
      const prepare = root.querySelector('[data-engineering-offline]');
      prepare.addEventListener('click', async () => {
        prepare.disabled = true;
        try {
          const {prepareEngineeringOfflinePack} = await import('../pwa/engineering-offline-pack.mjs');
          await prepareEngineeringOfflinePack({signal, onProgress:(done,total) => showError(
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
    const material = await load('lessons/' + edition + '.json', signal);
    if (!isCurrent()) return result;
    if (material.schemaVersion !== 1 || material.courseId !== courseId || material.lessonId !== heading ||
      material.locale !== locale || material.title !== topic.title[locale] || !Array.isArray(material.stages?.[stage])) throw Error('ENGINEERING_PREVIEW_INVALID');
    const content = renderer(locale, edition, t);
    const link = (href, label, css = 'btn') => '<a class="' + css + '" href="' + esc(href) + '">' + esc(label) + '</a>';
    const topicLink = (position, prefix, css) => link(lessonHref(locale, flattened[position].id), prefix + flattened[position].title[locale], css);
    const neighbours = '<nav class="academy-lesson-neighbours" aria-label="' + t('Соседние темы', 'Adjacent lessons') + '">' +
      (index ? topicLink(index - 1, t('← Предыдущий урок: ', '← Previous lesson: ')) : '') +
      (index + 1 < topics.length ? topicLink(index + 1, t('Следующий урок: ', 'Next lesson: ')) : '') + '</nav>';
    const stageTabs = '<nav class="academy-lesson-stages" aria-label="' + t('Этапы урока', 'Lesson stages') + '">' + stages.map(([id, ru, english]) =>
      '<a href="' + esc(lessonHref(locale, heading, id)) + '"' + (stage === id ? ' aria-current="step"' : '') + '>' + t(ru,english) + '</a>').join('') + '</nav>';
    const continuation = stageIndex === 0 ? link(lessonHref(locale,heading,'selfcheck'),t('Дальше: самопроверка →','Next: self-check →'),'btn primary') :
      stageIndex === 1 ? link(lessonHref(locale,heading,'practice'),t('Перейти к практике →','Go to practice →'),'btn primary') :
      index + 1 < topics.length ? topicLink(index + 1, t('Следующий урок: ', 'Next lesson: '), 'btn primary') :
      link(courseHref(locale),t('Вернуться к программе курса →','Return to the course outline →'),'btn primary');
    const practiceTitle = stage === 'practice' ? '<h2>' + esc(material.practiceTitle ||
      (material.lab ? t('Лабораторная работа', 'Lab') : t('Практика для портфолио','Portfolio practice'))) + '</h2>' : '';
    root.innerHTML = layout(courseBackMarkup(locale,courseHref(locale)) +
      '<p class="engineering-module-link"><a href="' + esc(courseHref(locale,{module:module.id})) + '">' + esc(module.title[locale]) + '</a></p>' +
      '<header class="academy-lesson-context engineering-lesson-header"><div><span>' + t('Тема','Lesson') + ' ' + (index + 1) + '/' + topics.length +
      '</span><strong>' + esc(material.title) + '</strong>' + academyLessonMenuToggle(locale) + '</div>' + stageTabs +
      academyLessonMenuPanel({locale, programHref:courseHref(locale), assistantEnabled:true}) + '</header>' +
      neighbours + '<div class="engineering-lesson-actions"><button type="button" class="btn" data-akronikl-open>' +
      t('Разобрать с Akronikl','Discuss with Akronikl') + '</button>' + languageLink(lessonHref(alternate,heading,stage)) + '</div>' +
      '<article class="engineering-material" data-engineering-lesson="' + esc(heading) + '" data-stage="' + stage + '"><h1>' + esc(material.title) +
      '</h1>' + practiceTitle + content(material.stages[stage]) + '</article>' +
      (stage === 'explanation' ? academyLessonResourcesMarkup(locale) : '') +
      '<nav class="academy-lesson-continuation" aria-label="' + t('Продолжить обучение', 'Continue learning') + '">' + continuation + '</nav>');
    onLesson({courseId,lessonId:heading,sectionId:stage,taskId:null,code:null,stdin:null,stdout:null,stderr:null,attempts:[]});
    bindAcademyLessonMenu(root, {locale,courseId,topicId:heading,title:material.title,offline:true,signal,isCurrent,openAssistant,showError});
    root.addEventListener('click', async event => {
      const trigger = event.target.closest('[data-engineering-asset],[data-engineering-source],[data-engineering-diagram]');
      if (!trigger || trigger.disabled || !isCurrent()) return;
      if (trigger.hasAttribute('data-engineering-diagram')) {
        const image = [...trigger.closest('figure').querySelectorAll('img')].find(item => getComputedStyle(item).display !== 'none');
        if (image) showDialog(t('Схема сервиса заявок','Request service diagram'), '<div class="engineering-diagram-scroll"><img src="' + esc(image.src) + '" alt="' + esc(image.alt) + '"></div>', trigger);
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
          const opened = showDialog(filename, '<pre><code>' + esc(payload) + '</code></pre>' +
            '<button class="btn" type="button" data-engineering-download>' + t('Скачать файл','Download file') + '</button>', trigger);
          opened.querySelector('[data-engineering-download]').onclick = () => downloadText(payload, filename);
          return;
        }
        const doc = await load('artifacts/' + asset + '.' + locale + '.json', signal);
        if (!isCurrent() || signal.aborted) return;
        if (doc.schemaVersion !== 1 || doc.id !== asset || doc.locale !== locale || !Array.isArray(doc.blocks)) throw Error('ENGINEERING_PREVIEW_INVALID');
        const editable = asset.endsWith('template');
        const key = draftStorageKey(asset,locale);
        let previous;
        if (editable) {
          if (typeof doc.markdown !== 'string') throw Error('ENGINEERING_PREVIEW_INVALID');
          try { previous = pendingDrafts.get(key) ?? localStorage.getItem(key); }
          catch { previous = pendingDrafts.get(key); }
        }
        const markup = editable
          ? '<label for="engineering-lab-work">' + t('Ваша работа', 'Your work') + '</label><textarea id="engineering-lab-work" rows="12" spellcheck="false" aria-describedby="engineering-draft-note">' +
            esc(previous ?? doc.markdown) + '</textarea><p id="engineering-draft-note" role="status">' +
            (previous == null ? t('Черновик сохраняется в этом браузере.', 'Your draft is saved in this browser.')
              : t('Черновик восстановлен.', 'Draft restored.')) +
            '</p><div class="engineering-lesson-actions"><button type="button" class="btn primary" data-engineering-download>' +
            t('Скачать мою работу','Download my work') + '</button><button type="button" class="btn" data-engineering-retry hidden>' +
            t('Повторить сохранение','Retry saving') + '</button></div>'
          : content(doc.blocks);
        const opened = showDialog(doc.title, markup, trigger);
        if (!editable) return;
        const field = opened.querySelector('textarea');
        const note = opened.querySelector('#engineering-draft-note');
        const retry = opened.querySelector('[data-engineering-retry]');
        const save = () => {
          const saved = saveDrafts();
          retry.hidden = saved;
          note.textContent = saved ? t('Черновик сохранён в этом браузере.', 'Draft saved in this browser.')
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
          downloadText(field.value, 'architecture-lab' + suffix + '.' + locale + '.md');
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
