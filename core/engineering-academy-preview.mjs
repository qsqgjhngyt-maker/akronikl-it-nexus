import {courseBackMarkup, courseContinueMarkup, courseHeroMarkup, courseTabsMarkup} from './academy-course-header.mjs';
import {courseNavigationMarkup} from './academy-course-navigation.mjs';
import {academyLessonMenuPanel, academyLessonMenuToggle, academyLessonResourcesMarkup, bindAcademyLessonMenu} from './academy-lesson-menu.mjs';
import {ENGINEERING_PREVIEW_COURSE as courseId, ENGINEERING_PREVIEW_TOPICS as topics, loadEngineeringPreviewCurriculum} from './engineering-preview-access.mjs';

const base = new URL('../courses/is-architecture/preview/', import.meta.url);
const styles = ['academy-lesson-appearance.css', 'engineering-academy-preview.css']
  .map(name => new URL('../styles/' + name, import.meta.url).href);
const assetIds = ['brief', 'template', 'example'];
const stages = [['explanation', 'Объяснение', 'Explanation'], ['selfcheck', 'Самопроверка', 'Self-check'], ['practice', 'Практика', 'Practice']];
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
}[char]));

const courseHref = (locale, extra = {}) => '#' + new URLSearchParams({course:courseId, locale, ...extra});
const lessonHref = (locale, lesson, stage = 'explanation') => courseHref(locale, {lesson, stage});
const stylesheet = styles.map(url => '<link rel="stylesheet" href="' + esc(url) + '">').join('');
const closeButton = label => '<form method="dialog"><button class="btn" type="submit">' + label + '</button></form>';

function renderer(locale, edition, t) {
  const inline = tokens => tokens.map(token => {
    const value = esc(token.text);
    if (token.kind === 'code') return '<code>' + value + '</code>';
    if (token.kind === 'strong') return '<strong>' + value + '</strong>';
    if (token.kind !== 'link') return value;
    if (assetIds.includes(token.asset)) return '<button type="button" class="engineering-inline-link" data-engineering-asset="' + token.asset + '" aria-haspopup="dialog">' + value + '</button>';
    const href = topics.includes(token.lesson) ? lessonHref(locale, token.lesson) : courseHref(locale);
    return '<a href="' + esc(href) + '">' + value + '</a>';
  }).join('');
  const blocks = items => items.map(block => {
    switch (block.type) {
      case 'paragraph': return '<p>' + inline(block.text) + '</p>';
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
        if (block.id !== edition) return '';
        const alt = t('Схема учебного сервиса заявок. Связи также описаны в тексте урока.', 'Workshop request service diagram. Relationships are also described in the lesson text.');
        return '<figure>' + ['night', 'day'].map(theme => '<img data-diagram-theme="' + theme + '" decoding="async" loading="lazy" src="' +
          esc(new URL('diagrams/' + edition + '.' + theme + '.svg', base).href) + '" alt="' + alt + '">').join('') +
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

export async function mountEngineeringPreview(root, {route, locale, isCurrent, openAssistant, onLesson}) {
  const en = locale === 'en';
  locale = en ? 'en' : 'ru';
  const t = (ru, english) => en ? english : ru;
  const name = t('Архитектура информационных систем', 'Information systems architecture');
  const errorMessage = t('Материал не удалось открыть. Обновите страницу и попробуйте снова.', 'This material could not be opened. Refresh and try again.');
  const controller = new AbortController();
  const {signal} = controller;
  let dialog, labDraft;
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
  const result = {prepareNavigation:() => true, dispose};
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
    const {modules:[module]} = await loadEngineeringPreviewCurriculum();
    const alternate = en ? 'ru' : 'en';
    const languageLink = href => '<a class="btn engineering-language" lang="' + alternate + '" href="' + esc(href) + '">' +
      t('English', 'Русский') + '</a>';
    const previewNotice = t('Локальный просмотр первого модуля. Прогресс курса здесь не записывается.', 'Local preview of module 1. Course progress is not recorded here.');
    if (!isCurrent()) return result;
    if (index < 0) {
      const selected = route.get('module') === module.id ? module.id : '';
      const practice = route.get('tab') === 'practice';
      const moduleHref = id => courseHref(locale, {module:id});
      const mapped = module.topics.map(topic => ({id:topic.id, title:topic.title[locale], href:lessonHref(locale, topic.id)}));
      const lab = lessonHref(locale, topics[2], 'practice');
      const labels = en ? ['lessons','module','lab'] : ['темы','модуль','лабораторная'];
      const hero = courseHeroMarkup({id:courseId, locale, title:name, symbol:'ИС', description:previewNotice,
        facts:[topics.length, 1, 1].map((count, item) => [count, labels[item]])});
      const tabs = courseTabsMarkup(locale, [
        {href:courseHref(locale),title:t('Учебная траектория','Learning path'),active:!practice},
        {href:courseHref(locale,{tab:'practice'}),title:t('Практикум','Workshop'),active:practice},
      ]);
      const navigation = courseNavigationMarkup({locale, selectedModule:selected, overviewHref:courseHref(locale), moduleHref, includeStyles:false,
        modules:[{id:module.id,title:module.title[locale],description:module.goals[locale].join(' '),criterion:module.completion[locale],topics:mapped}]});
      const practiceMarkup = '<section class="engineering-material"><h2>' + t('Лабораторная работа', 'Lab') +
        '</h2><p>' + esc(module.completion[locale]) + '</p><a class="btn primary" href="' + esc(lab) + '">' +
        t('Открыть лабораторную', 'Open the lab') + '</a></section>';
      root.innerHTML = layout(hero + languageLink(courseHref(alternate, practice ? {tab:'practice'} : selected ? {module:selected} : {})) + tabs +
        (practice ? practiceMarkup : courseContinueMarkup({locale, title:mapped[0].title, href:mapped[0].href, visited:false}) + navigation));
      return result;
    }

    const topic = module.topics[index];
    const edition = heading.split('.').at(-1) + '.' + locale;
    const material = await load('lessons/' + edition + '.json', signal);
    if (!isCurrent()) return result;
    if (material.schemaVersion !== 1 || material.courseId !== courseId || material.lessonId !== heading ||
      material.locale !== locale || material.title !== topic.title[locale] || !Array.isArray(material.stages?.[stage])) throw Error('ENGINEERING_PREVIEW_INVALID');
    const content = renderer(locale, edition, t);
    const link = (href, label, css = 'btn') => '<a class="' + css + '" href="' + esc(href) + '">' + esc(label) + '</a>';
    const topicLink = (position, prefix, css) => link(lessonHref(locale, module.topics[position].id), prefix + module.topics[position].title[locale], css);
    const neighbours = '<nav class="academy-lesson-neighbours" aria-label="' + t('Соседние темы', 'Adjacent lessons') + '">' +
      (index ? topicLink(index - 1, t('← Предыдущий урок: ', '← Previous lesson: ')) : '') +
      (index + 1 < topics.length ? topicLink(index + 1, t('Следующий урок: ', 'Next lesson: ')) : '') + '</nav>';
    const stageTabs = '<nav class="academy-lesson-stages" aria-label="' + t('Этапы урока', 'Lesson stages') + '">' + stages.map(([id, ru, english]) =>
      '<a href="' + esc(lessonHref(locale, heading, id)) + '"' + (stage === id ? ' aria-current="step"' : '') + '>' + t(ru,english) + '</a>').join('') + '</nav>';
    const continuation = stageIndex === 0 ? link(lessonHref(locale,heading,'selfcheck'),t('Дальше: самопроверка →','Next: self-check →'),'btn primary') :
      stageIndex === 1 ? link(lessonHref(locale,heading,'practice'),t('Перейти к практике →','Go to practice →'),'btn primary') :
      index + 1 < topics.length ? topicLink(index + 1, t('Следующий урок: ', 'Next lesson: '), 'btn primary') :
      link(courseHref(locale),t('Вернуться к программе курса →','Return to the course outline →'),'btn primary');
    const practiceTitle = stage === 'practice' ? '<h2>' + (material.lab ? t('Лабораторная работа', 'Lab') : t('Практика для портфолио','Portfolio practice')) + '</h2>' : '';
    root.innerHTML = layout(courseBackMarkup(locale,courseHref(locale)) +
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
      const trigger = event.target.closest('[data-engineering-asset],[data-engineering-diagram]');
      if (!trigger || trigger.disabled || !isCurrent()) return;
      if (trigger.hasAttribute('data-engineering-diagram')) {
        const image = [...trigger.closest('figure').querySelectorAll('img')].find(item => getComputedStyle(item).display !== 'none');
        if (image) showDialog(t('Схема сервиса заявок','Request service diagram'), '<div class="engineering-diagram-scroll"><img src="' + esc(image.src) + '" alt="' + esc(image.alt) + '"></div>', trigger);
        return;
      }
      const asset = trigger.dataset.engineeringAsset;
      if (!assetIds.includes(asset)) return;
      trigger.disabled = true;
      showError('');
      try {
        const doc = await load('artifacts/' + asset + '.' + locale + '.json', signal);
        if (!isCurrent() || signal.aborted) return;
        if (doc.schemaVersion !== 1 || doc.id !== asset || doc.locale !== locale || !Array.isArray(doc.blocks)) throw Error('ENGINEERING_PREVIEW_INVALID');
        const editable = asset === 'template';
        const markup = editable
          ? '<label for="engineering-lab-work">' + t('Ваша работа', 'Your work') + '</label><textarea id="engineering-lab-work" rows="12" spellcheck="false" aria-describedby="engineering-draft-note">' +
            esc(labDraft ?? doc.markdown) + '</textarea><p id="engineering-draft-note">' +
            t('Скачайте файл перед переходом к другому уроку или обновлением страницы.', 'Download your file before leaving the lesson or refreshing the page.') +
            '</p><button type="button" class="btn primary" data-engineering-download>' +
            t('Скачать мою работу','Download my work') + '</button>'
          : content(doc.blocks);
        const opened = showDialog(doc.title, markup, trigger);
        if (!editable) return;
        const field = opened.querySelector('textarea');
        field.oninput = () => {labDraft = field.value;};
        opened.querySelector('[data-engineering-download]').onclick = () => {
          const href = URL.createObjectURL(new Blob([field.value], {type:'text/markdown;charset=utf-8'}));
          const anchor = Object.assign(document.createElement('a'), {href,download:'architecture-lab.' + locale + '.md'});
          anchor.click();
          setTimeout(() => URL.revokeObjectURL(href), 1000);
        };
      } catch { if (isCurrent() && !signal.aborted) showError(errorMessage); }
      finally { trigger.disabled = false; }
    }, {signal});
    return result;
  } catch {
    if (isCurrent()) root.innerHTML = layout(courseBackMarkup(locale, '#view=academy', 'academy') + '<p role="alert">' + errorMessage + '</p>');
    return result;
  }
}
