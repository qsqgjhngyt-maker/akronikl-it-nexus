import {ACTIVITY_ID, OBSERVATIONS, PRESENTATIONS, SESSIONS, uuid, validTopic} from '../../core/learning-analytics-contract.mjs';

const exact = (value, keys) => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value,key));
const integer = (value, low, high) => Number.isSafeInteger(value) && value >= low && value <= high;
const count = value => integer(value,0,Number.MAX_SAFE_INTEGER);
const timestamp = value => integer(value,0,8640000000000000);
const boundedText = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max
  && !/[\u0000-\u001f\u007f]/u.test(value);
const validDescription = row => boundedText(row.title,120) && boundedText(row.purpose,500)
  && integer(row.minHours,1,720) && integer(row.maxHours,row.minHours,720);
const locale = value => ['ru','en'].includes(value);
const form = value => ['X','Y'].includes(value);
const hash = value => /^[a-f0-9]{64}$/.test(typeof value === 'string' ? value : '');
const list = (value, limit, valid, identity) => Array.isArray(value) && value.length <= limit
  && value.every(valid) && new Set(value.map(identity)).size === value.length;
const stableTopic = entry => validTopic(entry.courseId,entry.lessonId) && locale(entry.locale);
const STUDY_KEYS = ['id','kind','title','state','version'];
const METRICS = ['views','activeMs','selfchecks','correct','runs','failures','hints','studied'];
const validStudy = row => uuid(row.id) && row.kind === 'research' && boundedText(row.title,120)
  && ['draft','open','closed'].includes(row.state) && integer(row.version,1,1000000);
const validMetrics = row => METRICS.every(key => count(row[key]))
  && row.correct <= row.selfchecks && row.failures <= row.runs;

function validEnrollment(row) {
  if (!exact(row,['id','lessonId','courseId','locale','consentAt','title','studyId','kind','state'])
      || !uuid(row.id) || !timestamp(row.consentAt) || !boundedText(row.title,120)) return false;
  if (row.kind === 'activity') return row.studyId === ACTIVITY_ID && row.state === 'open'
    && row.lessonId === null && row.courseId === null && row.locale === null;
  return row.kind === 'research' && uuid(row.studyId) && ['open','closed'].includes(row.state) && stableTopic(row);
}

function validParticipant(row) {
  if (!exact(row,['id','lessonId','courseId','locale','group','form','state','expiresAt']) || !uuid(row.id)
      || !stableTopic(row) || !['A','B','C','control'].includes(row.group) || !form(row.form)) return false;
  return row.state === 'invited' ? timestamp(row.expiresAt)
    : ['enrolled','withdrawn'].includes(row.state) && row.expiresAt === null;
}

function validPresentation(row) {
  if (!exact(row,['id','participantId','session','kind','form','status','observedAt','activeMs','pauseMs',
    'helpLevel','attempts','p','e','r','reviews']) || !uuid(row.id) || !uuid(row.participantId)
      || !SESSIONS.includes(row.session) || !PRESENTATIONS.includes(row.kind) || !form(row.form)
      || !OBSERVATIONS.includes(row.status) || !timestamp(row.observedAt) || !integer(row.activeMs,0,4*3600000)
      || !integer(row.pauseMs,0,4*3600000) || !integer(row.helpLevel,0,3)
      || !integer(row.attempts,0,99) || !integer(row.reviews,0,2)) return false;
  const scores = [row.p,row.e,row.r];
  return scores.every(score => score === null) || row.reviews === 2 && scores.every(score => integer(score,0,2));
}

function validReport(data, studyId) {
  if (!exact(data,['study','participants','presentations','activity'])) return false;
  const {study,participants,presentations,activity} = data;
  if (!exact(study,[...STUDY_KEYS,'purpose','baseline','minHours','maxHours','createdAt']) || !validStudy(study)
      || study.id !== studyId || typeof study.baseline !== 'string' || !/^[a-f0-9]{40}$/.test(study.baseline)
      || !validDescription(study) || !timestamp(study.createdAt)
      || !list(participants,48,validParticipant,row => row.id)) return false;
  const enrolled = new Set(participants.filter(row => row.state === 'enrolled').map(row => row.id));
  return list(presentations,288,row => validPresentation(row) && enrolled.has(row.participantId),row => row.id)
    && list(activity,48,row => exact(row,['participantId',...METRICS]) && enrolled.has(row.participantId)
      && validMetrics(row),row => row.participantId);
}

function validReceipt(data, events) {
  if (!exact(data,['accepted','discarded']) || !Array.isArray(data.accepted) || !Array.isArray(data.discarded)
      || data.accepted.length + data.discarded.length !== events.length) return false;
  const ids = new Set(events.map(event => event.id));
  return [...data.accepted,...data.discarded].every(id => ids.delete(id));
}

export function validAnalyticsResponse(data, request) {
  switch (request.phase) {
    case 'invitation':
      return exact(data,['title','purpose','courseId','lessonId','locale','minHours','maxHours'])
        && validDescription(data) && stableTopic(data);
    case 'status':
    case 'activity-opt-in':
    case 'join':
    case 'withdraw':
      return exact(data,['enrollments']) && list(data.enrollments,33,validEnrollment,row => row.studyId)
        && (request.phase !== 'activity-opt-in' || data.enrollments.some(row => row.kind === 'activity'))
        && (request.phase !== 'withdraw' || !data.enrollments.some(row => row.id === request.participantId));
    case 'ingest': return validReceipt(data,request.events);
    case 'admin-list':
      return exact(data,['studies']) && list(data.studies,32,row => exact(row,STUDY_KEYS) && validStudy(row),row => row.id);
    case 'admin-activity':
    case 'admin-activity-export':
      return exact(data,['topics','truncated']) && typeof data.truncated === 'boolean'
        && list(data.topics,450,row => exact(row,['courseId','lessonId','locale','participants',...METRICS])
          && stableTopic(row) && integer(row.participants,1,Number.MAX_SAFE_INTEGER) && validMetrics(row),
        row => `${row.lessonId}:${row.locale}`) && (!data.truncated || data.topics.length === 450);
    case 'admin-study':
    case 'admin-export': return validReport(data,request.studyId);
    case 'admin-blind':
      return exact(data,['items']) && list(data.items,288,row => exact(row,['presentationId','form','artifactHash'])
        && uuid(row.presentationId) && form(row.form) && hash(row.artifactHash),row => row.presentationId);
    case 'admin-create-study': return exact(data,['studyId']) && uuid(data.studyId);
    case 'admin-invite':
      return exact(data,['participantId','code','expiresAt']) && uuid(data.participantId)
        && typeof data.code === 'string' && /^nla_[A-Za-z0-9_-]{43}$/.test(data.code) && timestamp(data.expiresAt);
    case 'admin-observe': return exact(data,['presentationId']) && uuid(data.presentationId);
    case 'admin-state':
    case 'admin-review': return exact(data,['ok']) && data.ok === true;
    default: return false;
  }
}
