import { OBSERVATIONS, PRESENTATIONS, SESSIONS, oppositeForm, validAnalyticsRequest, validTopic } from './learning-analytics-contract.mjs';

const COURSES = {
  cpp: ['C++', 'C++'],
  c: ['C17', 'C17'],
  onec: ['Программирование 1С', '1C programming'],
  '1c-enterprise': ['Прикладная 1С', 'Applied 1C']
};
const TABS = ['participants', 'activity', 'studies', 'reports', 'excel'];
const METRICS = ['views', 'minutes', 'selfchecks', 'correct', 'runs', 'failures', 'hints', 'studied'];
const MINUTE = 60000;
const TEXT = {
  title: ['Аналитика обучения', 'Learning analytics'],
  participants: ['Участники', 'Participants'],
  activity: ['Учебная аналитика', 'Learning activity'],
  studies: ['Исследования', 'Studies'],
  reports: ['Отчёты', 'Reports'],
  excel: ['Выгрузка в Excel', 'Excel exports'],
  privacy: ['Статистика обычных курсов за последние 30 дней включает действия тех, кто добровольно включил сбор. Для исследования требуется отдельное согласие.',
    'Course statistics cover the last 30 days and include activity from people who opted in. Studies require separate consent.'],
  researchOnly: ['Здесь показаны данные выбранного исследования под случайными кодами. Согласие участник даёт сам при входе по приглашению.',
    'This view uses random participant codes. Each participant provides consent when joining by invitation.'],
  refresh: ['Обновить', 'Refresh'],
  loading: ['Загружаем…', 'Loading…'],
  saving: ['Выполняем запрос…', 'Working…'],
  done: ['Готово.', 'Done.'],
  savedRefreshFailed: ['Действие сохранено. Обновите раздел, чтобы увидеть результат.', 'Saved. Refresh this view to see the result.'],
  failed: ['Не удалось выполнить запрос. Проверьте доступ или обновите раздел.', 'Could not complete the request. Check your access or refresh this view.'],
  disabled: ['Учебная аналитика ещё не включена.', 'Learning analytics is not enabled.'],
  access: ['Для действия требуется подтверждение администратора ключом доступа.', 'Confirm your administrator session with a passkey to continue.'],
  sessionEnded: ['Сессия завершена. Войдите снова.', 'This session has ended. Sign in again.'],
  conflict: ['Данные изменились или эту запись уже сохранили. Обновите раздел.', 'The data changed or this item was saved. Refresh the view.'],
  invalid: ['Проверьте заполнение полей и допустимые значения.', 'Check the fields and permitted values.'],
  invalidTime: ['Это время выходит за допустимый порядок сессий. Проверьте даты и записи.', 'The time conflicts with the session order. Check the dates and records.'],
  slotUnavailable: ['Код для этого назначения сейчас недоступен.', 'An invitation cannot be issued for this assignment.'],
  reviewRequired: ['Для согласования нужны две независимые оценки.', 'Consensus requires two independent reviews.'],
  noStudy: ['Исследований пока нет.', 'There are no studies yet.'],
  choose: ['Выберите', 'Choose'],
  chooseStudy: ['Выберите исследование', 'Select a study'],
  noRows: ['Пока нет данных.', 'No data yet.'],
  noMatch: ['Для выбранных фильтров данных нет.', 'No data matches these filters.'],
  course: ['Курс', 'Course'],
  topic: ['Тема', 'Topic'],
  allCourses: ['Все курсы', 'All courses'],
  allTopics: ['Все темы', 'All topics'],
  language: ['Язык', 'Language'],
  group: ['Группа', 'Group'],
  control: ['Контрольная', 'Control'],
  form: ['Форма', 'Form'],
  code: ['Код участника', 'Participant code'],
  presentation: ['Код предъявления', 'Submission code'],
  state: ['Состояние', 'Status'],
  invited: ['Приглашён', 'Invited'],
  enrolled: ['Участвует', 'Enrolled'],
  withdrawn: ['Отозвал согласие', 'Withdrew consent'],
  invitedUntil: ['Код действителен до', 'Code expires'],
  issue: ['Выдать одноразовый код', 'Issue one-time code'],
  issueHelp: ['Передайте код выбранному участнику лично. Он показан один раз и действует семь дней.',
    'Send this code privately to the intended participant. It is shown once and expires after seven days.'],
  invite: ['Приглашение', 'Invitation'],
  copy: ['Скопировать код', 'Copy code'],
  copied: ['Код скопирован.', 'Code copied.'],
  copyManual: ['Код выделен. Скопируйте его вручную.', 'The code is selected. Copy it manually.'],
  dismiss: ['Скрыть код', 'Hide code'],
  topicError: ['Не удалось загрузить темы. Выберите курс повторно.', 'Could not load the topics. Select the course again.'],
  create: ['Создать черновик исследования', 'Create study draft'],
  createHelp: ['Укажите согласованную версию материалов и окно отложенной проверки. Черновик можно подготовить до открытия набора.',
    'Enter the approved material revision and follow-up window. You can prepare a draft before opening enrollment.'],
  name: ['Название исследования', 'Study name'],
  purpose: ['Цель исследования и что потребуется от участника', 'Purpose and what participants will be asked to do'],
  purposeHelp: ['Участник увидит это описание перед подтверждением согласия.', 'Participants will see this description before consenting.'],
  revision: ['Коммит материалов (40 символов SHA)', 'Material commit (40-character SHA)'],
  minHours: ['Отложенная проверка от (часы)', 'Earliest follow-up (hours)'],
  maxHours: ['Отложенная проверка до (часы)', 'Latest follow-up (hours)'],
  hours: ['ч', 'h'],
  window: ['Окно отложенной проверки', 'Follow-up window'],
  draft: ['Черновик', 'Draft'],
  open: ['Открыто', 'Open'],
  closed: ['Закрыто', 'Closed'],
  openStudy: ['Открыть исследование', 'Open study'],
  closeStudy: ['Закрыть исследование', 'Close study'],
  openExplain: ['Участники смогут присоединиться по своим кодам и дать согласие на сбор данных.',
    'Participants can use their codes to join and provide consent.'],
  closeExplain: ['Новые участники, события и оценки перестанут приниматься. Отчёты останутся доступны.',
    'The study will stop accepting new participants, events, and assessments. Reports remain available.'],
  cancel: ['Отмена', 'Cancel'],
  session: ['Сессия', 'Session'],
  baseline: ['Входная диагностика', 'Entry assessment'],
  T0: ['После обучения (T0)', 'After learning (T0)'],
  T1: ['Отложенная проверка (T1)', 'Follow-up assessment (T1)'],
  first: ['Первое самостоятельное предъявление', 'First independent submission'],
  after: ['Предъявление после помощи', 'Submission after help'],
  kind: ['Тип предъявления', 'Submission type'],
  observed: ['Результат наблюдался', 'Observed result'],
  'self-reported': ['Самоотчёт', 'Self-reported'],
  'environment-failure': ['Технический сбой', 'Environment failure'],
  missing: ['Пропуск', 'Missing'],
  status: ['Исход наблюдения', 'Observation outcome'],
  observedAt: ['Дата и время', 'Date and time'],
  minutes: ['Активное время, мин', 'Active minutes'],
  pause: ['Пауза, мин', 'Pause minutes'],
  help: ['Уровень помощи', 'Help level'],
  attempts: ['Попытки', 'Attempts'],
  artifact: ['SHA-256 предъявленной работы', 'Submission SHA-256'],
  record: ['Записать наблюдение', 'Record observation'],
  assess: ['Сохранить оценку', 'Save assessment'],
  assessment: ['Слепые оценки и согласование', 'Blind reviews and consensus'],
  assessmentHelp: ['Перенесите баллы независимых оценщиков из закрытых протоколов. Для согласования сначала внесите обе оценки.',
    'Enter the independent scores from your restricted records. Enter both reviews before recording consensus.'],
  assessor: ['Случайный код оценщика (UUID)', 'Random assessor code (UUID)'],
  slot: ['Запись оценки', 'Assessment record'],
  one: ['Первая слепая оценка', 'First blind review'],
  two: ['Вторая слепая оценка', 'Second blind review'],
  consensus: ['Согласованная оценка', 'Consensus score'],
  assessmentHash: ['SHA-256 протокола оценки', 'Assessment record SHA-256'],
  reviews: ['Независимые оценки', 'Independent reviews'],
  p: ['P · Прогноз', 'P · Prediction'],
  e: ['E · Наблюдаемое исполнение', 'E · Observed performance'],
  r: ['R · Объяснение', 'R · Explanation'],
  registered: ['Участники с согласием', 'Consenting participants'],
  valid: ['Валидные предъявления', 'Valid submissions'],
  scored: ['Согласованные оценки', 'Consensus scores'],
  independent: ['E=2 и R=2 без помощи', 'E=2 and R=2 without help'],
  outside: ['Вне окна', 'Outside window'],
  unrecorded: ['Без записи', 'Unrecorded'],
  reportHelp: ['В таблице — первые самостоятельные предъявления. P, E и R — средние по согласованным оценкам. Число E=2 и R=2 показано среди оценённых. Самоотчёт без наблюдения успехом не считается.',
    'The table covers first independent submissions. P, E and R are means of consensus scores. E=2 and R=2 is shown among reviewed results. An unobserved self-report does not count as success.'],
  views: ['Открытия этапов', 'Stage opens'],
  selfchecks: ['Ответы самопроверки', 'Self-check answers'],
  correct: ['Верные ответы', 'Correct answers'],
  runs: ['Запуски', 'Runs'],
  failures: ['Запуски с ошибкой', 'Failed runs'],
  hints: ['Подсказки', 'Hints'],
  studied: ['Отметки изучения', 'Study marks'],
  limited: ['Сервер вернул часть строк. Итоги относятся к этому набору.',
    'The server returned a partial set. Totals apply to these rows.'],
  ordinaryData: ['Обычные курсы', 'Regular courses'],
  ordinaryExport: ['Скачать статистику курсов (.xlsx)', 'Download course statistics (.xlsx)'],
  researchExport: ['Скачать отчёт исследования (.xlsx)', 'Download study report (.xlsx)'],
  blindExport: ['Скачать слепой список (.xlsx)', 'Download blind list (.xlsx)'],
  blindHelp: ['В слепом списке только код предъявления, форма и хеш работы. Выдавайте его отдельно от полного отчёта.',
    'The blind list contains only the submission code, form, and artifact hash. Share it separately from the full report.'],
  results: ['Наблюдения и оценки', 'Observations and scores'],
  studyData: ['Параметры', 'Study settings'],
  aggregate: ['Сводка результатов', 'Outcome summary'],
  blindSheet: ['Слепой список', 'Blind list'],
  scope: ['Состав данных', 'Data scope'],
  loadedRows: ['Строк в наборе', 'Rows in dataset']
};

function strings(locale) {
  const index = locale === 'en' ? 1 : 0;
  return key => (TEXT[key] || COURSES[key])?.[index] ?? key;
}

export function learningAnalyticsAdminMarkup(locale = 'ru') {
  const t = strings(locale);
  return `<section class="learning-analytics" data-learning-analytics aria-labelledby="la-title">
    <header class="la-heading"><h2 id="la-title">${t('title')}</h2>
      <button type="button" class="btn" data-la-action="refresh">${t('refresh')}</button></header>
    <nav class="la-tabs" aria-label="${t('title')}">${TABS.map(tab =>
      `<button type="button" class="btn" data-la-view="${tab}" aria-pressed="${tab === 'activity'}">${t(tab)}</button>`
    ).join('')}</nav>
    <p class="la-status" role="status" data-la-status>${t('loading')}</p>
    <div class="la-content" data-la-content></div>
    <dialog class="la-dialog" data-la-dialog aria-labelledby="la-dialog-title">
      <h3 id="la-dialog-title" data-la-dialog-title></h3><p data-la-dialog-text></p>
      <form method="dialog" class="la-actions"><button class="btn" value="cancel">${t('cancel')}</button>
        <button class="btn primary" value="confirm" data-la-confirm></button></form>
    </dialog>
  </section>`;
}

function minutes(ms) {
  return Math.round((Number(ms) || 0) / MINUTE * 10) / 10;
}

function metricValues(item) {
  return METRICS.map(key => key === 'minutes' ? minutes(item.activeMs) : (item[key] ?? 0));
}

function summaryRows(dto) {
  const groups = new Map();
  const first = new Map(dto.presentations.filter(item => item.kind === 'first-unassisted')
    .map(item => [item.participantId + ':' + item.session, item]));
  for (const participant of dto.participants) {
    if (participant.state !== 'enrolled') continue;
    const key = [participant.lessonId, participant.group, participant.form].join(':');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(participant);
  }
  const result = [];
  for (const group of groups.values()) {
    const [label] = group;
    for (const session of SESSIONS) {
      const recorded = group.map(p => first.get(p.id + ':' + session)).filter(Boolean);
      const valid = recorded.filter(item => ['observed', 'self-reported'].includes(item.status));
      const scored = valid.filter(item => ['p', 'e', 'r'].every(key => Number.isInteger(item[key])));
      const success = scored.filter(item => item.status === 'observed' && item.helpLevel === 0 && item.e === 2 && item.r === 2).length;
      const means = ['p', 'e', 'r'].map(key => scored.length ? Math.round(scored.reduce((sum, item) => sum + item[key], 0) / scored.length * 100) / 100 : null);
      const outside = session === 'T1' ? recorded.filter(item => {
        const earlier = first.get(item.participantId + ':T0');
        const hours = (item.observedAt - earlier?.observedAt) / 3600000;
        return ['observed', 'self-reported'].includes(item.status) && (hours < dto.study.minHours || hours > dto.study.maxHours);
      }).length : null;
      result.push([label.lessonId, label.group, session === 'T1' ? oppositeForm(label.form) : label.form, session, group.length, valid.length, scored.length,
        success, ...means, recorded.filter(item => item.status === 'missing').length,
        recorded.filter(item => item.status === 'environment-failure').length, group.length - recorded.length, outside]);
    }
  }
  return result;
}

const SUMMARY = ['topic', 'group', 'form', 'session', 'registered', 'valid', 'scored', 'independent',
  'p', 'e', 'r', 'missing', 'environment-failure', 'unrecorded', 'outside'];

function ordinaryWorkbook(dto, t) {
  return [
    { name: t('ordinaryData'), rows: [['course', 'topic', 'language', 'participants', ...METRICS].map(t),
      ...dto.topics.map(item => [t(item.courseId), item.lessonId, item.locale, item.participants, ...metricValues(item)])] },
    { name: t('scope'), rows: [[t('privacy')], [t('loadedRows'), dto.topics.length], ...(dto.truncated ? [[t('limited')]] : [])] }
  ];
}

function researchWorkbook(dto, t) {
  return [
    { name: t('studyData'), rows: [[t('name'), dto.study.title], [t('purpose'), dto.study.purpose], [t('revision'), dto.study.baseline],
      [t('state'), t(dto.study.state)], [t('minHours'), dto.study.minHours], [t('maxHours'), dto.study.maxHours], [t('reportHelp')]] },
    { name: t('participants'), rows: [['code', 'course', 'topic', 'language', 'group', 'form', 'state'].map(t),
      ...dto.participants.map(p => [p.id, t(p.courseId), p.lessonId, p.locale, p.group, p.form, t(p.state)])] },
    { name: t('results'), rows: [['presentation', 'code', 'session', 'kind', 'form', 'status', 'observedAt', 'minutes', 'pause',
      'help', 'attempts', 'p', 'e', 'r', 'reviews'].map(t),
      ...dto.presentations.map(x => [x.id, x.participantId, x.session, t(x.kind === 'first-unassisted' ? 'first' : 'after'),
        x.form, t(x.status), new Date(x.observedAt).toISOString(), minutes(x.activeMs), minutes(x.pauseMs), x.helpLevel,
        x.attempts, x.p, x.e, x.r, x.reviews])] },
    { name: t('activity'), rows: [['code', ...METRICS].map(t), ...dto.activity.map(x => [x.participantId, ...metricValues(x)])] },
    { name: t('aggregate'), rows: [SUMMARY.map(t), ...summaryRows(dto)] }
  ];
}

const HASH = '[a-f0-9]{64}';
const UUID = '[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}';

function localTime() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * MINUTE).toISOString().slice(0, 19);
}

function errorMessage(error, t) {
  const errors = {
    ANALYTICS_UNAVAILABLE: 'disabled',
    ANALYTICS_CONFLICT: 'conflict',
    ANALYTICS_SLOT_UNAVAILABLE: 'slotUnavailable',
    ANALYTICS_WINDOW_INVALID: 'invalidTime',
    ANALYTICS_REVIEW_REQUIRED: 'reviewRequired',
    INVALID_INPUT: 'invalid',
    ADMIN_FRESH_PASSKEY_REQUIRED: 'access',
    SESSION_REQUIRED: 'sessionEnded',
    ACCOUNT_SESSION_CHANGED: 'sessionEnded'
  };
  return t(errors[error?.code || error?.message] || 'failed');
}

function topicLabels(courseId) {
  const url = new URL(`../courses/${courseId}/curriculum.json`, import.meta.url);
  return fetch(url, { cache: 'no-store', credentials: 'omit', redirect: 'error' }).then(response => {
    if (!response.ok) throw Error('CURRICULUM_UNAVAILABLE');
    return response.json();
  }).then(data => {
    const topics = data.lessons ?? data.modules?.flatMap(module => module.topics || []) ?? [];
    return topics.map(topic => ({ id: topic.id ?? topic.topicId, title: topic.title }))
      .filter(topic => validTopic(courseId, topic.id));
  });
}

export function bindLearningAnalyticsAdmin(panel, { locale = 'ru', request, readAccount }) {
  const root = panel?.matches('[data-learning-analytics]') ? panel : panel?.querySelector('[data-learning-analytics]');
  if (!root) return;
  const doc = root.ownerDocument;
  const win = doc.defaultView;
  const t = strings(locale);
  const language = locale === 'en' ? 'en' : 'ru';
  const content = root.querySelector('[data-la-content]');
  const status = root.querySelector('[data-la-status]');
  const dialog = root.querySelector('[data-la-dialog]');
  const account = readAccount();
  const date = new Intl.DateTimeFormat(language, { dateStyle: 'short', timeStyle: 'short' });
  const topicsByCourse = new Map();
  const namesByCourse = new Map();
  const draftRequests = new Map();
  let ended = false;
  let busy = false;
  let view = 'activity';
  let studies;
  let studyId = '';
  let report;
  let activity;
  let invite;
  let courseFilter = '';
  let topicFilter = '';
  let confirmState;

  function node(tag, attributes = {}, children = []) {
    const element = doc.createElement(tag);
    for (const [key, value] of Object.entries(attributes)) {
      if (value !== undefined && value !== null && value !== false) element.setAttribute(key, value === true ? '' : String(value));
    }
    element.append(...children.filter(child => child !== undefined && child !== null).map(child => child?.nodeType ? child : String(child)));
    return element;
  }

  const current = () => !ended && Boolean(account) && root.isConnected && readAccount() === account;
  const paragraph = key => node('p', { class: 'la-help' }, [t(key)]);
  const field = (key, element) => node('label', {}, [node('span', {}, [t(key)]), element]);
  const input = (name, type = 'text', props = {}) => node('input', { name, type, required: true, ...props });
  const int = (name, min, max, value) => input(name, 'number', { min, max, value });
  const options = (values, label = t) => values.map(value => node('option', { value }, [label(value)]));
  const select = (name, values, { label = t, placeholder = true } = {}) =>
    node('select', { name, required: true }, [
      ...(placeholder ? options([''], () => t('choose')) : []), ...options(values, label)
    ]);
  const button = (label, action, primary = false) => node('button', {
    type: 'button', class: primary ? 'btn primary' : 'btn', 'data-la-action': action
  }, [t(label)]);
  const section = (key, children) =>
    node('section', { class: 'la-section' }, [node('h3', {}, [t(key)]), ...children]);
  const form = (type, fields, submit) => node('form', { 'data-la-form': type }, [
    node('div', { class: 'la-fields' }, fields),
    node('button', { type: 'submit', class: 'btn primary' }, [t(submit)])
  ]);

  function curriculum(courseId) {
    if (!topicsByCourse.has(courseId)) {
      const request = topicLabels(courseId).then(topics => {
        if (current()) namesByCourse.set(courseId, new Map(topics.map(item => [item.id, item.title?.[language] || item.id])));
        return topics;
      }).catch(error => {
        topicsByCourse.delete(courseId);
        throw error;
      });
      topicsByCourse.set(courseId, request);
    }
    return topicsByCourse.get(courseId);
  }

  function table(title, headings, rows) {
    if (!rows.length) return paragraph('noRows');
    return node('div', { class: 'la-table', tabindex: 0, role: 'region', 'aria-label': t(title) }, [
      node('table', {}, [
        node('thead', {}, [node('tr', {}, headings.map(key => node('th', { scope: 'col' }, [t(key)])))]),
        node('tbody', {}, rows.map(row => node('tr', {}, row.map((cell, index) => {
          const text = cell ?? '—';
          return node(index === 0 ? 'th' : 'td', index === 0 ? { scope: 'row' } : {}, [text]);
        }))))
      ])
    ]);
  }

  function studyPicker() {
    if (!studies) return null;
    if (!studies.length) return paragraph('noStudy');
    const picker = select('study', studies.map(item => item.id), {
      label: id => {
        const item = studies.find(row => row.id === id);
        return item.title + ' · ' + t(item.state);
      },
      placeholder: false
    });
    picker.value = studyId;
    picker.dataset.laStudy = '';
    return node('div', { class: 'la-fields la-picker' }, [field('chooseStudy', picker)]);
  }

  function ordinaryActivity() {
    if (!activity) return null;
    const courses = [...new Set(activity.topics.map(row => row.courseId))];
    const course = select('course-filter', ['', ...courses], { label: value => value ? t(value) : t('allCourses'), placeholder: false });
    course.value = courses.includes(courseFilter) ? courseFilter : '';
    const topic = select('topic-filter', [], { placeholder: false });
    const tableMount = node('div');
    function filter() {
      if (course.value !== courseFilter) topicFilter = '';
      courseFilter = course.value;
      const entries = activity.topics.filter(row => !courseFilter || row.courseId === courseFilter);
      const name = item => namesByCourse.get(item.courseId)?.get(item.lessonId) || item.lessonId;
      const lessonNames = new Map(entries.map(row => [row.lessonId, name(row)]));
      const lessonIds = [...lessonNames.keys()];
      topic.replaceChildren(...options(['', ...lessonIds], value => lessonNames.get(value) || t('allTopics')));
      topic.value = lessonIds.includes(topicFilter) ? topicFilter : '';
      topicFilter = topic.value;
      const rows = entries.filter(row => !topicFilter || row.lessonId === topicFilter);
      tableMount.replaceChildren(rows.length
        ? table('activity', ['course', 'topic', 'language', 'participants', ...METRICS],
          rows.map(row => [t(row.courseId), name(row), row.locale.toUpperCase(), row.participants, ...metricValues(row)]))
        : paragraph(activity.topics.length ? 'noMatch' : 'noRows'));
    }
    course.addEventListener('change', filter);
    topic.addEventListener('change', () => {
      topicFilter = topic.value;
      filter();
    });
    filter();
    const missingNames = courses.filter(id => Object.hasOwn(COURSES, id) && !namesByCourse.has(id));
    if (missingNames.length) {
      void Promise.allSettled(missingNames.map(curriculum)).then(() => {
        if (current() && tableMount.isConnected) filter();
      });
    }
    return section('activity', [paragraph('privacy'), ...(activity.truncated ? [paragraph('limited')] : []),
      node('div', { class: 'la-fields' }, [field('course', course), field('topic', topic)]), tableMount]);
  }

  function inviteControl() {
    const course = select('courseId', Object.keys(COURSES));
    const lesson = select('lessonId', []);
    lesson.disabled = true;
    const topicStatus = node('p', { role: 'status', class: 'la-help' });
    const card = form('invite', [
      field('course', course), field('topic', lesson),
      field('language', select('locale', ['ru', 'en'], { label: value => value.toUpperCase() })),
      field('group', select('group', ['A', 'B', 'C', 'control'])), field('form', select('form', ['X', 'Y']))
    ], 'issue');
    const submit = card.querySelector('button');
    submit.disabled = true;
    course.addEventListener('change', async () => {
      const chosen = course.value;
      lesson.replaceChildren(...options([''], () => t('choose')));
      lesson.disabled = submit.disabled = true;
      topicStatus.textContent = chosen ? t('loading') : '';
      if (!chosen || !current()) return;
      try {
        const topics = await curriculum(chosen);
        if (!current() || !card.isConnected || chosen !== course.value) return;
        lesson.append(...topics.map(item => node('option', { value: item.id }, [item.title?.[language] || item.id])));
        lesson.disabled = submit.disabled = topics.length === 0;
        topicStatus.textContent = topics.length ? '' : t('noRows');
      } catch {
        if (current() && card.isConnected && chosen === course.value) topicStatus.textContent = t('topicError');
      }
    });
    card.append(topicStatus);
    return card;
  }

  function participantsView() {
    if (!report) return null;
    const { study, participants } = report;
    const nodes = [paragraph('researchOnly')];
    if (invite) {
      const fieldCode = input('invitation', 'text', {
        value: invite.code, readonly: true, required: false, autocomplete: 'off', spellcheck: 'false', 'data-la-code': true
      });
      nodes.push(node('div', { class: 'la-invite', role: 'region', 'aria-label': t('invite') }, [
        field('invite', fieldCode), paragraph('issueHelp'),
        node('p', { class: 'la-help' }, [t('invitedUntil') + ' ' + date.format(invite.expiresAt)]),
        node('div', { class: 'la-actions' }, [button('copy', 'copy'), button('dismiss', 'dismiss')])
      ]));
    }
    if (study.state !== 'closed') nodes.push(inviteControl());
    nodes.push(table('participants', ['code', 'course', 'topic', 'language', 'group', 'form', 'state', 'invitedUntil'],
      participants.map(p => [p.id, t(p.courseId), p.lessonId, p.locale.toUpperCase(), t(p.group), p.form, t(p.state),
        p.expiresAt ? date.format(p.expiresAt) : null])));
    return section('participants', nodes);
  }

  function studiesView() {
    const card = report?.study;
    const tools = card && section('studyData', [
      node('h4', {}, [card.title]),
      node('dl', { class: 'la-details' }, [
        node('dt', {}, [t('state')]), node('dd', {}, [t(card.state)]),
        node('dt', {}, [t('purpose')]), node('dd', {}, [card.purpose]),
        node('dt', {}, [t('revision')]), node('dd', {}, [card.baseline]),
        node('dt', {}, [t('window')]), node('dd', {}, [`${card.minHours}–${card.maxHours} ${t('hours')}`])
      ]),
      card.state !== 'closed' && button(card.state === 'draft' ? 'openStudy' : 'closeStudy', 'state', card.state === 'draft')
    ].filter(Boolean));
    return [tools, section('create', [paragraph('createHelp'), form('create', [
      field('name', input('title', 'text', { maxlength: 120 })),
      field('revision', input('baseline', 'text', { pattern: '[a-f0-9]{40}', maxlength: 40, spellcheck: 'false' })),
      field('minHours', int('minHours', 1, 720)), field('maxHours', int('maxHours', 1, 720)),
      node('label', { class: 'la-wide' }, [node('span', {}, [t('purpose')]),
        node('textarea', { name: 'purpose', required: true, maxlength: 500, rows: 3 }),
        node('small', {}, [t('purposeHelp')])])
    ], 'create')])].filter(Boolean);
  }

  function observationForm() {
    const eligible = report.participants.filter(p => p.state === 'enrolled');
    if (!eligible.length) return null;
    const byId = new Map(eligible.map(p => [p.id, p]));
    const person = select('participantId', [...byId.keys()], { label: id => {
      const p = byId.get(id);
      return p.lessonId + ' · ' + p.group + ' / ' + p.form + ' · ' + p.id;
    } });
    const kind = select('kind', PRESENTATIONS, { label: value => t(value === 'first-unassisted' ? 'first' : 'after') });
    const observed = select('status', OBSERVATIONS);
    const hash = input('artifactHash', 'text', { pattern: HASH, maxlength: 64, spellcheck: 'false' });
    const help = select('helpLevel', ['1', '2', '3'], { placeholder: false });
    const hashField = field('artifact', hash);
    const helpField = field('help', help);
    function update() {
      const needsHash = ['observed', 'self-reported'].includes(observed.value);
      const needsHelp = kind.value === 'after-help';
      for (const option of observed.options) {
        option.disabled = needsHelp && ['missing', 'environment-failure'].includes(option.value);
      }
      if (observed.selectedOptions[0]?.disabled) observed.value = '';
      hashField.hidden = !(needsHash && observed.value);
      hash.disabled = hashField.hidden;
      helpField.hidden = !needsHelp;
      help.disabled = !needsHelp;
    }
    kind.addEventListener('change', update);
    observed.addEventListener('change', update);
    update();
    return section('record', [form('observe', [
      field('code', person), field('session', select('session', SESSIONS)), field('kind', kind),
      field('status', observed), field('observedAt', input('at', 'datetime-local', { step: 1, value: localTime() })),
      field('minutes', int('minutes', 0, 240, 0)), field('pause', int('pause', 0, 240, 0)),
      field('attempts', int('attempts', 0, 99, 0)), helpField, hashField
    ], 'record')]);
  }

  function reviewForm() {
    const eligible = report.presentations.filter(p =>
      ['observed', 'self-reported'].includes(p.status) && p.p == null && p.e == null && p.r == null);
    if (!eligible.length) return null;
    const byId = new Map(eligible.map(item => [item.id, item]));
    const item = select('presentationId', [...byId.keys()], {
      label: id => id + ' · ' + t('form') + ' ' + byId.get(id).form + ' · ' + (byId.get(id).reviews ?? 0) + '/2'
    });
    const slot = select('slot', ['one', 'two', 'consensus']);
    const reviewer = input('reviewerCode', 'text', { pattern: UUID, maxlength: 36, spellcheck: 'false' });
    const reviewerField = field('assessor', reviewer);
    function update() {
      const count = Number(byId.get(item.value)?.reviews ?? -1);
      for (const option of slot.options) {
        if (!option.value) continue;
        option.disabled = count < 0 || (option.value === 'consensus' ? count < 2 : count >= 2);
      }
      if (slot.selectedOptions[0]?.disabled) slot.value = '';
      reviewerField.hidden = slot.value === 'consensus';
      reviewer.disabled = reviewerField.hidden;
    }
    item.addEventListener('change', update);
    slot.addEventListener('change', update);
    update();
    return section('assessment', [paragraph('assessmentHelp'), form('review', [
      field('presentation', item), field('slot', slot), reviewerField,
      ...['p', 'e', 'r'].map(key => field(key, select(key, ['0', '1', '2']))),
      field('assessmentHash', input('evidenceHash', 'text', { pattern: HASH, maxlength: 64, spellcheck: 'false' }))
    ], 'assess')]);
  }

  function reportView() {
    if (!report) return [];
    const { study, presentations, activity: rows } = report;
    return [
      section('aggregate', [paragraph('reportHelp'), table('aggregate', SUMMARY, summaryRows(report).map(row =>
        row.map((value, index) => index === 1 || index === 3 ? t(value) : value)))]),
      section('results', [table('results', ['presentation', 'code', 'session', 'kind', 'status', 'observedAt', 'p', 'e', 'r', 'reviews'],
        presentations.map(p => [p.id, p.participantId, t(p.session), t(p.kind === 'first-unassisted' ? 'first' : 'after'),
          t(p.status), date.format(p.observedAt), p.p, p.e, p.r, p.reviews]))]),
      section('activity', [table('activity', ['code', ...METRICS], rows.map(item => [item.participantId, ...metricValues(item)]))]),
      ...(study.state === 'open' ? [observationForm(), reviewForm()].filter(Boolean) : [])
    ];
  }

  function exportView() {
    const ordinary = section('ordinaryData', [button('ordinaryExport', 'ordinary-export')]);
    return [ordinary, ...(report ? [section('excel', [
      node('div', { class: 'la-actions' }, [button('researchExport', 'research-export'), button('blindExport', 'blind-export')]),
      paragraph('blindHelp')
    ])] : [])];
  }

  function render() {
    for (const tab of root.querySelectorAll('[data-la-view]')) tab.setAttribute('aria-pressed', String(tab.dataset.laView === view));
    const makers = {
      activity: () => [ordinaryActivity()],
      participants: () => [studyPicker(), participantsView()],
      studies: () => studies ? [studyPicker(), ...studiesView()] : [],
      reports: () => [studyPicker(), ...reportView()],
      excel: () => [studyPicker(), ...exportView()]
    };
    content.replaceChildren(...makers[view]().filter(Boolean));
  }

  async function loadStudy(id) {
    const dto = id ? await request({ phase: 'admin-study', studyId: id }) : null;
    if (!current()) return;
    studyId = id;
    report = dto;
  }

  async function loadStudies(preferred = studyId) {
    const dto = await request({ phase: 'admin-list' });
    if (!current()) return;
    const available = dto.studies.filter(item => item.kind === 'research');
    const selected = available.find(item => item.id === preferred) ?? available[0];
    await loadStudy(selected?.id ?? '');
    if (current()) studies = available;
  }

  async function loadActivity() {
    const dto = await request({ phase: 'admin-activity' });
    if (current()) activity = dto;
  }

  async function run(action, { read = false, redraw = true, focus } = {}) {
    if (busy || !current()) return;
    busy = true;
    const activeButton = doc.activeElement;
    const controls = [...root.querySelectorAll(':is(button, input, select, textarea):not(:disabled)')];
    for (const control of controls) control.disabled = true;
    content.setAttribute('aria-busy', 'true');
    status.textContent = t(read ? 'loading' : 'saving');
    try {
      const feedback = await action();
      if (!current()) return;
      if (redraw) render();
      status.textContent = feedback ? t(feedback) : (read ? '' : t('done'));
    } catch (error) {
      if (current()) status.textContent = errorMessage(error, t);
    } finally {
      busy = false;
      if (!current() && root.isConnected) cleanUp();
      if (!ended) for (const control of controls) control.disabled = false;
      content.removeAttribute('aria-busy');
      if (current() && (doc.activeElement === doc.body || root.contains(doc.activeElement))) {
        const next = focus && root.querySelector(focus);
        if (next) next.focus();
        else if (doc.activeElement === doc.body && root.contains(activeButton)) activeButton.focus();
      }
    }
  }

  function command(body) {
    if (!validAnalyticsRequest(body)) throw Error('INVALID_INPUT');
    return request(body);
  }

  async function updateAfter(action, read) {
    const result = await action();
    if (!current()) return;
    try {
      await read(result);
    } catch {
      return 'savedRefreshFailed';
    }
  }

  function chooseView(next) {
    if (!TABS.includes(next) || busy || !current() || next === view) return;
    invite = null;
    view = next;
    render();
    if (view === 'activity' && !activity) void run(loadActivity, { read: true });
    else if (view !== 'activity' && !studies) void run(loadStudies, { read: true });
    else status.textContent = '';
  }

  function requestStudyState() {
    const study = report?.study;
    if (!study || study.state === 'closed' || dialog.open) return;
    const opening = study.state === 'draft';
    const action = t(opening ? 'openStudy' : 'closeStudy');
    const words = [study.title, t(opening ? 'openExplain' : 'closeExplain')];
    dialog.querySelector('[data-la-dialog-title]').textContent = action;
    dialog.querySelector('[data-la-dialog-text]').textContent = words.join(' · ');
    dialog.querySelector('[data-la-confirm]').textContent = action;
    dialog.returnValue = '';
    confirmState = { phase: 'admin-state', studyId: study.id, version: study.version, state: opening ? 'open' : 'closed' };
    dialog.showModal();
  }

  async function download(phase) {
    const ordinary = phase === 'admin-activity-export';
    const blind = phase === 'admin-blind';
    if (!ordinary && !studyId) return;
    const dto = await request(ordinary ? { phase } : { phase, studyId });
    if (!current()) return;
    const { createLearningWorkbook } = await import('./learning-analytics-xlsx.mjs');
    if (!current()) return;
    const sheets = ordinary ? ordinaryWorkbook(dto, t) : (blind ? [
      { name: t('blindSheet'), rows: [['presentation', 'form', 'artifact'].map(t),
        ...dto.items.map(item => [item.presentationId, item.form, item.artifactHash])] }
    ] : researchWorkbook(dto, t));
    const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const url = win.URL.createObjectURL(new win.Blob([createLearningWorkbook(sheets)], { type: mime }));
    const file = ordinary ? 'nexus-course-activity.xlsx' : (blind ? 'nexus-blind-review.xlsx' : 'nexus-study-report.xlsx');
    const link = node('a', { href: url, download: file, hidden: true });
    doc.body.append(link);
    link.click();
    link.remove();
    win.setTimeout(() => win.URL.revokeObjectURL(url), 1000);
  }

  async function copyCode() {
    const field = root.querySelector('[data-la-code]');
    if (!field || !invite || !current()) return;
    try {
      await win.navigator.clipboard.writeText(invite.code);
      if (current() && field.isConnected) status.textContent = t('copied');
    } catch {
      if (!current() || !field.isConnected) return;
      field.focus();
      field.select();
      status.textContent = t('copyManual');
    }
  }

  root.addEventListener('click', event => {
    if (busy || !current()) return;
    const nav = event.target.closest?.('[data-la-view]');
    if (nav) {
      chooseView(nav.dataset.laView);
      return;
    }
    const action = event.target.closest?.('[data-la-action]')?.dataset.laAction;
    if (action === 'refresh') {
      invite = null;
      if (view === 'participants') render();
      void run(view === 'activity' ? loadActivity : loadStudies, { read: true });
    } else if (action === 'state') {
      requestStudyState();
    } else if (action === 'copy') {
      void copyCode();
    } else if (action === 'dismiss') {
      invite = null;
      render();
      root.querySelector('[data-la-view="participants"]').focus();
    } else {
      const phase = { 'ordinary-export': 'admin-activity-export', 'research-export': 'admin-export', 'blind-export': 'admin-blind' }[action];
      if (phase) void run(() => download(phase), { redraw: false });
    }
  });

  root.addEventListener('change', event => {
    const picker = event.target;
    if (!picker.matches('[data-la-study]') || busy || !current()) return;
    const selected = picker.value;
    invite = null;
    picker.value = studyId;
    const code = root.querySelector('.la-invite');
    code?.remove();
    void run(() => loadStudy(selected), { read: true, focus: '[data-la-study]' });
  });

  root.addEventListener('submit', event => {
    const card = event.target;
    const type = card.dataset.laForm;
    if (!type) return;
    event.preventDefault();
    if (busy || !current()) return;
    const values = new win.FormData(card);
    const value = key => String(values.get(key) ?? '').trim();
    if (type === 'create') {
      const body = {
        phase: 'admin-create-study', title: value('title'), baseline: value('baseline'), purpose: value('purpose').replace(/\s+/gu, ' '),
        minHours: Number(value('minHours')), maxHours: Number(value('maxHours'))
      };
      const key = JSON.stringify(body);
      if (!draftRequests.has(key)) draftRequests.set(key, win.crypto.randomUUID());
      body.requestId = draftRequests.get(key);
      void run(() => updateAfter(() => command(body), async result => {
        draftRequests.delete(key);
        await loadStudies(result.studyId);
      }), { focus: '[data-la-study]' });
    } else if (type === 'invite') {
      void run(() => updateAfter(() => command({
        phase: 'admin-invite', studyId, courseId: value('courseId'), lessonId: value('lessonId'),
        locale: value('locale'), group: value('group'), form: value('form')
      }), async result => {
        invite = result;
        await loadStudy(studyId);
      }), { focus: '[data-la-code]' });
    } else if (type === 'observe') {
      const enteredAt = value('at');
      const at = enteredAt === card.elements.at.defaultValue ? Date.now() : new Date(enteredAt).getTime();
      void run(() => updateAfter(() => command({
        phase: 'admin-observe', participantId: value('participantId'), session: value('session'), kind: value('kind'),
        artifactHash: value('artifactHash') || null, status: value('status'), at, activeMs: Number(value('minutes')) * MINUTE,
        pauseMs: Number(value('pause')) * MINUTE, helpLevel: Number(value('helpLevel')), attempts: Number(value('attempts'))
      }), () => loadStudy(studyId)), { focus: '[data-la-form="observe"] select' });
    } else if (type === 'review') {
      void run(() => updateAfter(() => command({
        phase: 'admin-review', presentationId: value('presentationId'), slot: value('slot'),
        reviewerCode: value('reviewerCode') || null,
        score: { p: Number(value('p')), e: Number(value('e')), r: Number(value('r')) },
        evidenceHash: value('evidenceHash')
      }), () => loadStudy(studyId)), { focus: '[data-la-form="review"] select' });
    }
  });

  dialog.addEventListener('close', () => {
    const body = confirmState;
    confirmState = null;
    if (dialog.returnValue === 'confirm' && body) {
      void run(() => updateAfter(() => command(body), () => loadStudies(body.studyId)), { focus: '[data-la-study]' });
    }
  });

  const watched = root.closest('[data-administration]')?.parentElement || root.parentElement;
  const observer = new win.MutationObserver(() => {
    if (!root.isConnected) cleanUp();
  });
  function cleanUp() {
    if (ended) return;
    ended = true;
    observer.disconnect();
    win.removeEventListener('nexus:session-ended', cleanUp);
    if (dialog.open) dialog.close();
    invite = report = activity = studies = null;
    content.replaceChildren();
    status.textContent = t('sessionEnded');
    for (const control of root.querySelectorAll('button')) control.disabled = true;
  }
  if (!account) {
    cleanUp();
    return;
  }
  if (watched) observer.observe(watched, { childList: true });
  win.addEventListener('nexus:session-ended', cleanUp, { once: true });
  return run(loadActivity, { read: true });
}
