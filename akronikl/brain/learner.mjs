import {CLARITY_COURSES} from '../../core/clarity-course-registry.mjs';
import {clarityContentRevision} from '../../core/cpp-clarity-r3-state.mjs';
import {verifiedAccount} from '../../core/account-storage.js';
import {LESSON_METADATA} from './learner-catalog.mjs';

export const LEARNER_MODEL_VERSION = 'akronikl-learner-v1';
const COURSE_IDS = ['cpp', 'c', 'onec', '1c-enterprise', 'python'];
const PUBLIC_ROOT = new URL('../../courses/', import.meta.url);
const graphs = new Map();
// Links documented in the introductory route and the existing C++ skill view.
const cppLinks = {
  'cpp.first-cpp-program': ['cpp.programming-process'],
  'cpp.data-types': ['cpp.first-cpp-program'],
  'cpp.variables-scope': ['cpp.data-types'],
  'cpp.pseudocode-euclidean-algorithm': ['cpp.algorithm-definition-properties'],
  'cpp.flowcharts': ['cpp.pseudocode-euclidean-algorithm'],
  'cpp.top-down-design': ['cpp.algorithm-definition-properties'],
};
const readText = (value, locale) => typeof value?.[locale] === 'string' ? value[locale] : '';
const validId = value => typeof value === 'string' && /^[a-z0-9][a-z0-9.-]{1,119}$/.test(value);
const validRevision = value => typeof value === 'string' && /^[a-zA-Z0-9._-]{1,120}$/.test(value);
const hasTopicId = (value, courseId) => validId(value) && value.startsWith(courseId + '.');

function lessonHref(course, id, locale, stage) {
  const params = new URLSearchParams({course, lesson:id, locale});
  if (stage) params.set('stage', stage);
  return '#' + params.toString();
}

async function readCurriculum(courseId, file, fetchImpl, signal) {
  const result = await fetchImpl(new URL(courseId + '/' + file, PUBLIC_ROOT), {signal});
  if (!result.ok) throw Error('BRAIN_CURRICULUM_UNAVAILABLE');
  return result.json();
}

function courseTopics(courseId, locale, source, manifest) {
  if (courseId === 'python') {
    if (source.courseId!==courseId || !Array.isArray(source.modules)) throw Error('BRAIN_CURRICULUM_INVALID');
    return {revision:source.contentVersion,rows:source.modules.flatMap(module=>
      module.topics.map(topic=>({...topic,moduleId:module.id,title:readText(topic.title,locale)})))};
  }
  if (courseId === 'cpp') {
    if (source.courseId !== courseId || !Array.isArray(source.lessons)) throw Error('BRAIN_CURRICULUM_INVALID');
    return {
      revision: source.programVersion,
      rows: source.lessons.map(topic => ({
        id:topic.id, title:readText(topic.title, locale), moduleId:topic.sectionId,
        ...LESSON_METADATA[topic.id], prerequisites:cppLinks[topic.id] ?? [],
      })),
    };
  }
  if (courseId === 'c') {
    if (source.id !== courseId || manifest.id !== courseId || !Array.isArray(source.modules) ||
      !Array.isArray(manifest.availableTopicIds) || !Array.isArray(manifest.availableModuleIds)) {
      throw Error('BRAIN_CURRICULUM_INVALID');
    }
    const available = new Set(manifest.availableTopicIds), modules = new Set(manifest.availableModuleIds);
    const rows = source.modules.filter(module => modules.has(module.id) && module.status === 'implemented')
      .flatMap(module => module.topics.filter(topic => available.has(topic.id) && topic.status === 'implemented')
        .map(topic => ({id:topic.id, title:readText(topic.title, locale), moduleId:module.id, ...LESSON_METADATA[topic.id]})));
    if (rows.length !== available.size) throw Error('BRAIN_COURSE_SCOPE_MISMATCH');
    return {revision:'c-curriculum-v'+source.schemaVersion+'-'+manifest.status, rows};
  }
  if (source.courseId !== courseId || !Array.isArray(source.modules)) throw Error('BRAIN_CURRICULUM_INVALID');
  const modules = source.modules.filter(module => module.status === 'IMPLEMENTED');
  const implemented = new Map(modules.map(module => [module.moduleId,module.topics.filter(topic => topic.status === 'IMPLEMENTED')]));
  const rows = modules.flatMap(module => implemented.get(module.moduleId).map(topic => {
    const objectives=topic.competencies?.map(competency => readText(competency.title,locale)).filter(Boolean) ?? [];
    return {
      id:topic.topicId,
      title:readText(topic.title,locale),
      moduleId:module.moduleId,
      revision:CLARITY_COURSES[topic.topicId] ? clarityContentRevision(topic.topicId) : topic.contentRevision,
      objectives:objectives.length ? objectives : [readText(module.outcomes,locale)].filter(Boolean),
      objectiveLevel:objectives.length ? 'topic' : 'module',
      prerequisites:module.prerequisites?.flatMap(id => implemented.get(id)?.map(item => item.topicId) ?? []) ?? [],
      // The official curriculum supplies competency provenance as well as names.
      skillIds:topic.competencies?.map(competency => competency.source?.split(':').at(-1)).filter(validId) ?? [],
    };
  }));
  return {revision:source.contentVersion,rows};
}

function buildGraph(courseId, locale, source, manifest) {
  const {revision,rows} = courseTopics(courseId,locale,source,manifest);
  const ids = new Set(rows.map(row => row.id));
  if (!validRevision(revision) || !rows.length || ids.size !== rows.length ||
      rows.some(row => !hasTopicId(row.id,courseId) || !row.title || !validId(row.moduleId) || !validRevision(row.revision))) {
    throw Error('BRAIN_CURRICULUM_INVALID');
  }
  const topics = rows.map((row,index) => {
    const objective = readText(row.objective,locale);
    const objectives = row.objectives ?? (objective ? [objective] : []);
    if (!objectives.length || row.prerequisites?.some(id => id === row.id || !ids.has(id))) {
      throw Error('BRAIN_CURRICULUM_LINK_INVALID');
    }
    return Object.freeze({
      id:row.id,
      title:row.title,
      moduleId:row.moduleId,
      revision:row.revision,
      objectives:Object.freeze(objectives),
      objectiveLevel:row.objectiveLevel ?? 'topic',
      prerequisites:Object.freeze([...new Set(row.prerequisites ?? [])]),
      skillIds:Object.freeze([...new Set(row.skillIds ?? [])]),
      unmappedPrerequisites:Object.freeze(row.unmappedPrerequisites ?? []),
      previousId:rows[index-1]?.id ?? null,
      href:lessonHref(courseId,row.id,locale),
      practiceHref:lessonHref(courseId,row.id,locale,'practice'),
    });
  });
  return Object.freeze({courseId,locale,revision,topics:Object.freeze(topics)});
}

export async function loadLearnerGraph(courseId, locale, {fetchImpl=globalThis.fetch, signal}={}) {
  if (!COURSE_IDS.includes(courseId) || !['ru','en'].includes(locale)) throw Error('BRAIN_COURSE_UNAVAILABLE');
  signal?.throwIfAborted();
  const cacheKey = courseId + ':' + locale, cacheable = fetchImpl === globalThis.fetch;
  if (cacheable && graphs.has(cacheKey)) return graphs.get(cacheKey);
  const [source,manifest] = await Promise.all([
    readCurriculum(courseId,'curriculum.json',fetchImpl,signal),
    courseId === 'c' ? readCurriculum(courseId,'manifest.json',fetchImpl,signal) : Promise.resolve(null),
  ]);
  signal?.throwIfAborted();
  const graph = buildGraph(courseId,locale,source,manifest);
  if (cacheable) graphs.set(cacheKey,graph);
  return graph;
}

function decide(topic, records) {
  const current = records.filter(record => record.revision === topic.revision);
  if (current.some(row => row.kind === 'assessment-confirmed' && row.source === 'independent-assessment')) {
    return {status:'mastered',basis:'verified-assessment'};
  }
  if (current.some(row => row.kind === 'practice-record')) return {status:'practised',basis:'revision-practice'};
  if (records.some(row => row.revision && row.revision !== topic.revision)) {
    return {status:'review',basis:'stale-revision'};
  }
  if (records.some(row => row.kind === 'marked-studied')) return {status:'studied',basis:'declared-study'};
  return {status:'unknown',basis:'none'};
}

export function deriveLearnerProfile(graph, evidence=[]) {
  const byTopic = new Map();
  if (Array.isArray(evidence)) for (const row of evidence) {
    if (!hasTopicId(row?.topicId,graph.courseId) ||
        !['marked-studied','practice-record','assessment-confirmed'].includes(row.kind) ||
        (row.kind === 'assessment-confirmed' && row.source !== 'independent-assessment') ||
        ((row.kind !== 'marked-studied' || row.revision !== undefined) && !validRevision(row.revision))) continue;
    const records = byTopic.get(row.topicId) ?? [];
    records.push(row);
    byTopic.set(row.topicId,records);
  }
  const topics = graph.topics.map(topic => Object.freeze({
    id:topic.id,
    revision:topic.revision,
    ...decide(topic,byTopic.get(topic.id) ?? []),
  }));
  return Object.freeze({courseId:graph.courseId,revision:graph.revision,algorithmVersion:LEARNER_MODEL_VERSION,
    topics:Object.freeze(topics)});
}

function readSavedEvidence(graph, lessons) {
  const result = [];
  const add = (topicId,kind,revision) => result.push(Object.freeze({
    topicId,kind,...(validRevision(revision) ? {revision} : {}),
  }));
  for (const topic of graph.topics) {
    const entry = lessons?.[topic.id];
    if (!entry) continue;
    if (entry.completed === true) {
      const mark = entry.completionHistory?.findLast?.(item => item.kind === 'self-reported');
      add(topic.id,'marked-studied',mark?.contentRevision ?? entry.completionRevision);
    }
    const draft = entry.clarityDraft;
    if (draft?.topicId === topic.id && validRevision(draft.contentRevision) && Number.isInteger(draft.stateRevision) && draft.stateRevision > 0) {
      const questions = CLARITY_COURSES[topic.id]?.questions ?? {};
      const checked = draft.answers && Object.entries(draft.answers).some(([id,answer]) =>
        Number.isInteger(questions[id]) && answer?.checked === true && answer.contentRevision === draft.contentRevision);
      const runtime = draft.lastResult?.kind === 'runtime' && draft.lastResult.contentRevision === draft.contentRevision
        && typeof draft.lastResult.runId === 'string' && Number.isSafeInteger(draft.lastResult.exitCode);
      if (checked || runtime) add(topic.id,'practice-record',draft.contentRevision);
      if (draft.lastResult?.kind === 'external-self-report' && draft.lastResult.contentRevision === draft.contentRevision) {
        add(topic.id,'marked-studied',draft.contentRevision);
      }
    }
    if (['onec','1c-enterprise'].includes(graph.courseId) && Array.isArray(entry.attempts)) {
      const current = entry.attempts.findLast(attempt => attempt?.contentRevision === topic.revision && validSelfCheck(attempt));
      const latest = current ?? entry.attempts.findLast(validSelfCheck);
      if (latest) add(topic.id,'practice-record',latest.contentRevision);
    }
  }
  return result;
}

function validSelfCheck(attempt) {
  const grade = attempt?.grade;
  return validRevision(attempt?.contentRevision) && grade?.kind === 'local-self-check' &&
    grade.codeVerifiedServer === false && grade.credentialEligible === false && Number.isSafeInteger(grade.total) &&
    grade.total > 0 && Number.isSafeInteger(grade.correct) && grade.correct >= 0 && grade.correct <= grade.total &&
    grade.passed === (grade.correct === grade.total);
}

const emptyEvidence = Object.freeze([]);
export async function readLearnerEvidence(graph, {readIdentity,allowProgress=false,isCurrent=()=>true,signal}={}) {
  const account = typeof readIdentity === 'function' ? readIdentity() : null;
  const allowed = () => typeof allowProgress === 'function' ? allowProgress() === true : allowProgress === true;
  const verified = account?.status === 'active' && typeof account.accountId === 'string' && account.accountId.length > 0;
  const current = () => verified && verifiedAccount() === account && !signal?.aborted
    && allowed() && isCurrent() && readIdentity() === account;
  if (!current()) return emptyEvidence;
  try {
    if (graph.courseId === 'cpp') {
      const {readCourseStateStrict} = await import('../../core/storage.js');
      if (!current()) return emptyEvidence;
      const result = readSavedEvidence(graph,readCourseStateStrict().courses?.cpp?.lessons);
      return current() ? Object.freeze(result) : emptyEvidence;
    }
    if (graph.courseId === 'c') {
      const {createCCourseStorage} = await import('../../core/c-course-workspace.mjs');
      if (!current()) return emptyEvidence;
      const ids = JSON.parse(createCCourseStorage()?.getItem('studied') ?? '[]');
      if (!current() || !Array.isArray(ids)) return emptyEvidence;
      const marks = new Set(ids.filter(id => typeof id === 'string'));
      return Object.freeze(graph.topics.filter(topic => marks.has(topic.id))
        .map(topic => Object.freeze({topicId:topic.id,kind:'marked-studied'})));
    }
    if (['onec','1c-enterprise'].includes(graph.courseId)) {
      const [{createOnecAccountStorage},{createCandidateStore}] = await Promise.all([
        import('../../courses/onec-education/account-progress.mjs'),
        import('../../courses/onec-education/model.mjs'),
      ]);
      if (!current()) return emptyEvidence;
      const storage = createOnecAccountStorage({isCurrent:current});
      const result = readSavedEvidence(graph,createCandidateStore(storage,graph.courseId).read().lessons);
      return current() ? Object.freeze(result) : emptyEvidence;
    }
  } catch {
    return emptyEvidence;
  }
  return emptyEvidence;
}
