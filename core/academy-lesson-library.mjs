import {ENGINEERING_PREVIEW_COURSES,isEngineeringPreview,loadEngineeringPreviewCurriculum} from './engineering-preview-access.mjs';

const catalogs = new Map();
const outlines = new Map();
const styleURL = new URL('../styles/academy-lesson-library.css', import.meta.url).href;
const courseNames = {
  cpp:['Программирование на C++','C++ programming'],
  c:['Программирование на C17','C17 programming'],
  python:['Программирование на Python','Python programming'],
  onec:['Программирование 1С','1C programming'],
  '1c-enterprise':['Прикладная 1С','Applied 1C'],
};
const previewNames = {
  'se-foundations':['Основы программной инженерии','Software engineering foundations'],
  'se-tools':['Инструменты и среда разработчика','Developer tools and environment'],
  'git-collaboration':['Git и командная разработка','Git and Team Development'],
  'is-architecture':['Архитектура информационных систем','Information systems architecture'],
  'is-design-methods':['Методы и средства проектирования информационных систем и технологий','Information Systems Design Methods and Tools'],
};
const categories = {
  book:['Книги и учебники','Books and textbooks'],
  video:['Видео','Videos'],
  reference:['Справочники и документация','Reference and documentation'],
  article:['Статьи и журналы','Articles and journals'],
  conference:['Конференции','Conferences'],
  course:['Открытые курсы','Open courses'],
};
const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]));
const available = source => source && !['unavailable','restricted'].includes(source.availability);

function loadCatalog(courseId) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(courseId)) return Promise.reject(Error('Invalid course'));
  if (ENGINEERING_PREVIEW_COURSES.includes(courseId) && !isEngineeringPreview()) return Promise.reject(Error('Local preview required'));
  if (!catalogs.has(courseId)) {
    const url = new URL('../courses/academy-library/' + courseId + '.json', import.meta.url);
    catalogs.set(courseId, fetch(url, {credentials:'omit'}).then(response => {
      if (!response.ok) throw Error('Library is unavailable');
      return response.json();
    }).then(data => {
      if (data.schemaVersion !== 1 || data.courseId !== courseId) throw Error('Invalid catalog');
      return data;
    }).catch(error => {
      catalogs.delete(courseId);
      throw error;
    }));
  }
  return catalogs.get(courseId);
}

function loadOutline(courseId) {
  if (ENGINEERING_PREVIEW_COURSES.includes(courseId)) return loadEngineeringPreviewCurriculum(courseId);
  if (!Object.hasOwn(courseNames,courseId)) return Promise.reject(Error('Invalid course'));
  if (!outlines.has(courseId)) {
    const url = new URL('../courses/' + courseId + '/curriculum.json',import.meta.url);
    outlines.set(courseId,fetch(url,{credentials:'omit'}).then(response=>{
      if(!response.ok)throw Error('Course outline is unavailable');
      return response.json();
    }).catch(error=>{outlines.delete(courseId);throw error;}));
  }
  return outlines.get(courseId);
}

function safeURL(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
  } catch { return ''; }
}

function timeLabel(value) {
  const seconds = Math.max(0, Math.floor(Number(value) || 0));
  const minutes = Math.floor(seconds / 60);
  const parts = [minutes % 60, seconds % 60];
  if (minutes >= 60) parts.unshift(Math.floor(minutes / 60));
  return parts.map((part, index) => index ? String(part).padStart(2, '0') : String(part)).join(':');
}

function resourceMarkup(source, row, locale) {
  const url = safeURL(source?.url);
  if (!url) return '';
  const t = (ru, en) => locale === 'en' ? en : ru;
  const language = source.language === 'en' ? t('английский', 'English') : t('русский', 'Russian');
  const access = {
    free:source.registration?t('Бесплатно, нужна регистрация','Free, registration required'):t('Бесплатно', 'Free'),
    paid:t('Платно', 'Paid'),
    subscription:t('По подписке', 'Subscription'),
  }[source.access];
  const level = {
    beginner:t('Начальный', 'Beginner'),
    intermediate:t('Средний', 'Intermediate'),
    advanced:t('Продвинутый', 'Advanced'),
  }[source.level];
  const facts = source.kind === 'reading'
    ? [source.author, source.year, source.edition, language, level, access]
    : [source.author, timeLabel(source.durationSeconds), language, level, access];
  const checkLabel = {
    'page-verified':t('Страница проверена','Page checked'),
    'stream-verified':t('Поток доступен','Stream available'),
    'playback-verified':t('Воспроизведение проверено','Playback checked'),
  }[source.availability];
  return `<li class="academy-library-source">
    <h3><a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(source.title)}</a></h3>
    <p class="academy-library-meta">${facts.filter(Boolean).map(escape).join(' · ')}</p>
    ${row.section?.[locale] ? `<p><strong>${t('Раздел', 'Section')}</strong> ${escape(row.section[locale])}</p>` : ''}
    ${Number.isInteger(row.startSeconds) ? `<p><strong>${t('Фрагмент с', 'Start at')}</strong> ${timeLabel(row.startSeconds)}</p>` : ''}
    <p>${escape(row.benefit?.[locale])}</p>
    ${source.note?.[locale] ? `<p class="academy-library-note">${escape(source.note[locale])}</p>` : ''}
    ${source.verifiedOn && checkLabel ? `<p class="academy-library-meta">${checkLabel} <time datetime="${escape(source.verifiedOn)}">${escape(source.verifiedOn)}</time></p>` : ''}
    ${safeURL(source.alternativeUrl) ? `<p><a href="${escape(safeURL(source.alternativeUrl))}" target="_blank" rel="noopener noreferrer">${t('Другой способ открыть материал','Alternative way to open this resource')}</a></p>` : ''}
  </li>`;
}

function orderedResources(rows,sources,locale) {
  const score = row => (sources[row.id]?.access==='free'?0:2)+(sources[row.id]?.language===locale?0:1);
  return [...rows].sort((left,right)=>score(left)-score(right));
}

export async function checkedAcademyResources({courseId,topicId,kind,locale}) {
  const {sources,topics}=await loadCatalog(courseId);
  const rows=topics?.[topicId]?.[kind]??[];
  return orderedResources(rows,sources,locale).flatMap(row=>{
    const source=sources[row.id];
    const url=safeURL(source?.url);
    if(!available(source)||!url||source.access!=='free'||source.registration||
      !source.verifiedOn||source.availability==='unverified'||
      kind==='video'&&!['playback-verified','stream-verified'].includes(source.availability))return [];
    return [{title:source.title,url,language:source.language,benefit:row.benefit?.[locale]??''}];
  }).slice(0,2);
}

function courseFilters(courseId,locale) {
  const courses = ENGINEERING_PREVIEW_COURSES.includes(courseId)
    ? {[courseId]:previewNames[courseId]}
    : courseNames;
  const index=locale==='en'?1:0;
  const t=(ru,en)=>index?en:ru;
  const options = entries => Object.entries(entries).map(([id,labels])=>
    `<option value="${id}">${escape(labels[index])}</option>`).join('');
  return `<form class="academy-library-filters">
    <label>${t('Поиск','Search')}<input name="search" type="search" placeholder="${t('Название, автор или тема','Title, author or topic')}"></label>
    <label>${t('Курс','Course')}<select name="course">${Object.entries(courses).map(([id,names])=>
      `<option value="${id}"${id===courseId?' selected':''}>${escape(names[index])}</option>`).join('')}</select></label>
    <details class="academy-library-filter-options"><summary>${t('Фильтры','Filters')}</summary>
    <div>
    <label>${t('Категория','Category')}<select name="category"><option value="">${t('Все категории','All categories')}</option>${options(categories)}</select></label>
    <label>${t('Язык материала','Resource language')}<select name="language"><option value="">${t('Все языки','All languages')}</option>
      <option value="ru">${t('Русский','Russian')}</option><option value="en">${t('Английский','English')}</option></select></label>
    <label>${t('Уровень','Level')}<select name="level"><option value="">${t('Все уровни','All levels')}</option>
      <option value="beginner">${t('Начальный','Beginner')}</option><option value="intermediate">${t('Средний','Intermediate')}</option>
      <option value="advanced">${t('Продвинутый','Advanced')}</option></select></label>
    <label>${t('Тема','Topic')}<select name="topic"><option value="">${t('Все темы','All topics')}</option></select></label>
    </div></details>
  </form>`;
}

function courseRows(outline,locale) {
  return (outline.lessons??outline.modules.flatMap(module=>module.topics)).map(topic=>({
    id:topic.topicId??topic.id,
    title:typeof topic.title==='string'?topic.title:topic.title?.[locale]??topic.topicId??topic.id,
  }));
}

function bindCourseLibrary(dialog,result,locale) {
  const form=dialog.querySelector('form');
  const fields=form.elements;
  dialog.querySelector('.academy-library-filter-options').open=matchMedia('(min-width: 761px)').matches;
  const index=locale==='en'?1:0;
  const t=(ru,en)=>index?en:ru;
  let data,titles;
  let revision=0;
  const render=()=>{
    if(!data)return;
    const search=fields.search.value.trim().toLocaleLowerCase(locale);
    const matches=new Map();
    for(const [topicId,record] of Object.entries(data.topics)){
      if(ENGINEERING_PREVIEW_COURSES.includes(fields.course.value)&&!titles.has(topicId))continue;
      if(fields.topic.value&&fields.topic.value!==topicId)continue;
      for(const row of [...record.reading,...record.video]){
        const source=data.sources[row.id];
        if(!available(source))continue;
        const category=source.category??(source.kind==='video'?'video':'reference');
        if(fields.category.value&&fields.category.value!==category)continue;
        if(fields.language.value&&fields.language.value!==source.language)continue;
        if(fields.level.value&&fields.level.value!==source.level)continue;
        const terms=[source.title,source.author,row.section?.[locale],titles.get(topicId),row.benefit?.[locale]];
        if(search&&!terms.join(' ').toLocaleLowerCase(locale).includes(search))continue;
        if(!matches.has(row.id))matches.set(row.id,{row,category,topics:[]});
        matches.get(row.id).topics.push(titles.get(topicId)??topicId);
      }
    }
    const displayed=orderedResources([...matches.values()].map(item=>item.row),data.sources,locale);
    result.innerHTML=Object.entries(categories).map(([id,labels])=>{
      const entries=displayed.filter(row=>matches.get(row.id).category===id);
      if(!entries.length)return '';
      const cards=entries.map(row=>{
        const selection=matches.get(row.id);
        return resourceMarkup(data.sources[row.id],{...row,benefit:{...row.benefit,
          [locale]:t('Темы','Topics')+' · '+selection.topics.join(', ')+'. '+row.benefit[locale]}},locale);
      }).join('');
      return `<section class="academy-library-category"><h3>${labels[index]}</h3><ul class="academy-library-list">${cards}</ul></section>`;
    }).join('') || `<p>${t('По этим фильтрам материалов нет.','No resources match these filters.')}</p>`;
  };
  const changeCourse=async()=>{
    const serial=++revision;
    const course=fields.course.value;
    data=null;
    result.textContent=t('Загрузка каталога…','Loading the catalog…');
    result.setAttribute('aria-busy','true');
    fields.topic.replaceChildren(new Option(t('Все темы','All topics'),''));
    try{
      const [catalog,outline]=await Promise.all([loadCatalog(course),loadOutline(course)]);
      if(!dialog.open||serial!==revision)return;
      titles=new Map(courseRows(outline,locale).map(topic=>[topic.id,topic.title]));
      data=catalog;
      for(const [id,title] of titles)if(data.topics[id])fields.topic.add(new Option(title,id));
      render();
    }catch{
      if(dialog.open&&revision===serial)result.textContent=t('Каталог недоступен. Закройте библиотеку и попробуйте ещё раз.','The catalog is unavailable. Close the library and try again.');
    }finally{
      if(revision===serial)result.removeAttribute('aria-busy');
    }
  };
  form.addEventListener('submit',event=>event.preventDefault());
  fields.course.addEventListener('change',changeCourse);
  form.addEventListener('input',event=>{if(event.target!==fields.course)render();});
  void changeCourse();
}

export function openAcademyLibrary(root, {kind, courseId, topicId, title, locale, trigger, offline}) {
  const t = (ru, en) => locale === 'en' ? en : ru;
  const heading = !topicId ? t('Учебная библиотека','Course library') :
    kind === 'reading' ? t('Что почитать по теме', 'What to read') : t('Что посмотреть по теме', 'What to watch');
  const dialog = document.createElement('dialog');
  dialog.className = 'academy-library-dialog';
  dialog.lang = locale;
  dialog.setAttribute('aria-labelledby', 'academy-library-title');
  dialog.innerHTML = `<link rel="stylesheet" href="${escape(styleURL)}">
    <header><div><h2 id="academy-library-title">${heading}</h2>${title?`<p>${escape(title)}</p>`:''}</div>
      <button type="button" class="btn" data-library-close>${t('Закрыть', 'Close')}</button></header>
    ${offline || navigator.onLine === false ? `<p class="academy-library-note">
      ${t('Описания доступны офлайн. Для открытия источников нужен интернет.', 'Descriptions are available offline. Opening sources requires an internet connection.')}
    </p>` : ''}
    ${topicId?'':courseFilters(courseId,locale)}
    <div data-library-results aria-live="polite" aria-busy="true">${t('Загрузка каталога…', 'Loading the catalog…')}</div>`;
  root.append(dialog);
  const close = dialog.querySelector('[data-library-close]');
  const result = dialog.querySelector('[data-library-results]');
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (trigger?.isConnected) trigger.focus({preventScroll:true});
  }, {once:true});
  dialog.showModal();
  close.focus({preventScroll:true});
  if (!topicId) {
    bindCourseLibrary(dialog,result,locale);
    return dialog;
  }
  void loadCatalog(courseId).then(data => {
    if (!dialog.open) return;
    const topic = data.topics?.[topicId];
    const rows = topic?.[kind] ?? [];
    const ordered = orderedResources(rows,data.sources??{},locale);
    const cards = (group, resourceKind = kind) => group.map(row => {
      const source = data.sources?.[row.id];
      return source?.kind === resourceKind && available(source) ? resourceMarkup(source, row, locale) : '';
    }).join('');
    const isAdditional=row=>data.sources?.[row.id]?.professional===true;
    const markup=cards(ordered.filter(row=>!isAdditional(row))), extra=cards(ordered.filter(isAdditional));
    const fallback = ENGINEERING_PREVIEW_COURSES.includes(courseId) && kind === 'video' && topic?.videoFallback;
    const alternatives = fallback && !markup && !extra
      ? cards((topic.reading ?? []).filter(row=>fallback.reading.includes(row.id)), 'reading') : '';
    if (alternatives) {
      result.innerHTML = `<p>${t('Подходящее открытое видео для этой темы пока не подтверждено.',
        'A suitable open video for this lesson has not been confirmed yet.')}</p>
        <section class="academy-library-category"><h3>${t('Разбор по теме', 'Read-through for this lesson')}</h3>
        <p>${escape(fallback.note?.[locale])}</p><ul class="academy-library-list">${alternatives}</ul></section>`;
      return;
    }
    result.innerHTML = markup || extra ?
      (markup?`<ul class="academy-library-list">${markup}</ul>`:'') +
      (extra?`<section class="academy-library-category"><h3>${t('Дополнительно','Further reading')}</h3><ul class="academy-library-list">${extra}</ul></section>`:'') :
      `<p>${t('Для этой темы пока нет подтверждённых материалов.', 'Verified resources for this lesson are not available yet.')}</p>`;
  }).catch(() => {
    if (!dialog.open) return;
    result.textContent = t('Каталог сейчас недоступен. Проверьте соединение и повторите.', 'The catalog is unavailable. Check your connection and try again.');
  }).finally(() => result.removeAttribute('aria-busy'));
  return dialog;
}
