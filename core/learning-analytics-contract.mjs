export const ANALYTICS_PATH = '/api/v2/account/control/learning-analytics';
export const CONSENT_VERSION = 'learning-analytics-01-v1';
export const ANALYTICS_KEY = 'nexus:learning-analytics:outbox:v1';
export const RESEARCH_SIGNUP_KEY = 'nexus:learning-analytics:signup-invitation:v1';
export const EVENT_BATCH = 20;
export const EVENT_LIFETIME_MS = 14 * 86400000;
export const ACTIVITY_ID = 'nexus-learning-activity';
export const ACTIVITY_CONSENT = Object.freeze({
  ru: 'Разрешаю Nexus учитывать посещённые уроки, время работы, попытки, категории ошибок и использование подсказок для улучшения курсов. Исходный код, ответы и переписка не собираются. Решение можно изменить в личном кабинете.',
  en: 'I allow Nexus to count the lessons I visit, study time, attempts, error categories and hints used to improve its courses. Source code, answers and conversations are excluded. I can change my choice in my account.'
});
export const OUTCOMES = Object.freeze({
  'stage-open': [],
  'stage-time': [],
  selfcheck: ['correct','incorrect','pass','fail'],
  'practice-run': ['pass','fail','compile-error','runtime-error','self-reported'],
  completion: ['studied'],
  hint: []
});
export const SESSIONS = ['baseline','T0','T1'];
export const OBSERVATIONS = ['observed','self-reported','environment-failure','missing'];
export const PRESENTATIONS = ['first-unassisted','after-help'];
const STAGES = ['explanation','selfcheck','practice'];
const COURSES = ['cpp','c','onec','1c-enterprise'];
const GROUPS = ['A','B','C','control'];
const FORMS = ['X','Y'];
const integer = (v, low, high) => Number.isSafeInteger(v) && v >= low && v <= high;
const exact = (v, keys) => v && typeof v === 'object' && !Array.isArray(v)
  && Object.keys(v).length === keys.length && keys.every(key => Object.hasOwn(v,key));
const boundedText = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max && !/[\u0000-\u001f\u007f]/u.test(v);
export const uuid = v => typeof v === 'string' && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
const hash = v => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
export const validResearchCode = v => typeof v === 'string' && /^nla_[A-Za-z0-9_-]{43}$/.test(v);
const study = uuid;
export const oppositeForm = form => form === 'X' ? 'Y' : 'X';
export function validTopic(courseId, lessonId) {
  return COURSES.includes(courseId) && typeof lessonId === 'string' && lessonId.startsWith(courseId+'.')
    && /^[a-z0-9][a-z0-9.-]{2,79}$/.test(lessonId);
}

export function validEvent(event) {
  if (!exact(event,['id','courseId','lessonId','stage','locale','kind','at','outcome','activeMs','helpLevel'])) return false;
  if (!uuid(event.id) || !validTopic(event.courseId,event.lessonId) || !STAGES.includes(event.stage)
      || !['ru','en'].includes(event.locale) || !Object.hasOwn(OUTCOMES,event.kind)
      || !integer(event.at,0,8640000000000000)) return false;
  const allowed = OUTCOMES[event.kind];
  if (event.kind === 'selfcheck' && event.stage !== 'selfcheck'
      || ['practice-run','completion'].includes(event.kind) && event.stage !== 'practice') return false;
  return (allowed.length ? allowed.includes(event.outcome) : event.outcome === null)
    && (event.kind === 'stage-time' ? integer(event.activeMs,1000,30*60000) : event.activeMs === null)
    && (event.kind === 'hint' ? integer(event.helpLevel,1,3) : event.helpLevel === null);
}

export const ANALYTICS_ERRORS = Object.freeze({
  ANALYTICS_UNAVAILABLE: 'Учебная аналитика пока недоступна.',
  ANALYTICS_NOT_ENROLLED: 'Для этого аккаунта нет действующего согласия на участие.',
  ANALYTICS_INVITE_INVALID: 'Код приглашения не действует или уже использован.',
  ANALYTICS_CONFLICT: 'Данные изменились. Обновите раздел и повторите действие.',
  ANALYTICS_SLOT_UNAVAILABLE: 'Это место уже занято или отсутствует в протоколе.',
  ANALYTICS_WINDOW_INVALID: 'Дата сессии не соответствует порядку исследования.',
  ANALYTICS_REVIEW_REQUIRED: 'Для согласования нужны две независимые оценки.'
});

const reviewScore = v => exact(v,['p','e','r']) && [v.p,v.e,v.r].every(n => integer(n,0,2));
export function validAnalyticsRequest(value) {
  const check = (keys, condition) => exact(value,['phase',...keys]) && condition;
  switch (value?.phase) {
    case 'status':
    case 'admin-list':
    case 'admin-activity':
    case 'admin-activity-export': return check([],true);
    case 'activity-opt-in': return check(['consent'],value.consent === CONSENT_VERSION);
    case 'invitation': return check(['code'],validResearchCode(value.code));
    case 'join': return check(['code','consent'],validResearchCode(value.code) && value.consent === CONSENT_VERSION);
    case 'withdraw': return check(['participantId'],uuid(value.participantId));
    case 'ingest': return check(['participantId','consent','events'],uuid(value.participantId) && value.consent === CONSENT_VERSION
      && Array.isArray(value.events) && value.events.length > 0 && value.events.length <= EVENT_BATCH
      && value.events.every(validEvent) && new Set(value.events.map(event => event.id)).size === value.events.length);
    case 'admin-study':
    case 'admin-export':
    case 'admin-blind': return check(['studyId'],study(value.studyId));
    case 'admin-create-study': return check(['requestId','title','purpose','baseline','minHours','maxHours'],uuid(value.requestId)
      && boundedText(value.title,120) && boundedText(value.purpose,500) && /^[a-f0-9]{40}$/.test(value.baseline)
      && integer(value.minHours,1,720) && integer(value.maxHours,value.minHours,720));
    case 'admin-state': return check(['studyId','version','state'],study(value.studyId)
      && integer(value.version,1,1000000) && ['open','closed'].includes(value.state));
    case 'admin-invite': return check(['studyId','courseId','lessonId','locale','group','form'],study(value.studyId)
      && validTopic(value.courseId,value.lessonId) && ['ru','en'].includes(value.locale) && GROUPS.includes(value.group) && FORMS.includes(value.form));
    case 'admin-observe': {
      const valid = uuid(value.participantId) && SESSIONS.includes(value.session) && OBSERVATIONS.includes(value.status)
        && integer(value.at,0,8640000000000000) && integer(value.activeMs,0,4*3600000)
        && integer(value.pauseMs,0,4*3600000) && integer(value.helpLevel,0,3) && integer(value.attempts,0,99);
      const noWork = ['missing','environment-failure'].includes(value.status);
      return check(['participantId','session','kind','artifactHash','status','at','activeMs','pauseMs','helpLevel','attempts'],
        valid && PRESENTATIONS.includes(value.kind)
          && (noWork ? value.artifactHash === null : hash(value.artifactHash))
          && (value.kind === 'first-unassisted' ? value.helpLevel === 0 : !noWork && value.helpLevel > 0));
    }
    case 'admin-review': return check(['presentationId','slot','reviewerCode','score','evidenceHash'],
      uuid(value.presentationId) && ['one','two','consensus'].includes(value.slot)
      && (value.slot === 'consensus' ? value.reviewerCode === null : uuid(value.reviewerCode))
      && reviewScore(value.score) && hash(value.evidenceHash));
    default: return false;
  }
}
