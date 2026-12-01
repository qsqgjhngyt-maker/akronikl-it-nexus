import {isEngineeringPreviewLesson} from '../../core/engineering-preview-access.mjs';

const courseId = 'is-architecture';
const moduleId = 'is-architecture.m1';
// These hashes bind the excerpts and their line numbers to the reviewed author files.
const topics = [
  {
    slug: 'system-context',
    title: {ru: 'Кто и зачем обращается к системе', en: 'Who uses the system and why'},
    objective: {ru: 'Провести границу системы и объяснить внешние связи.', en: 'Define the system boundary and explain its external relationships.'},
    skillId: 'is-architecture.context-boundaries',
    sha256: {
      ru: 'fae4b62027ee35709c2e94aee12b42d3b37c6ca38ddacb28c9305b94a3304319',
      en: 'ffffcd8493385046e8fd04aeee50728ae8bd7064cba91d794eb41140aa441ae7',
    },
    lines: {explain: [11], diagnose: [38], hint: 48, hintStage: 'selfcheck', transfer: [61]},
  },
  {
    slug: 'container-responsibilities',
    title: {ru: 'Кому поручить запись, хранение и уведомление', en: 'Assign saving, storage and notification responsibilities'},
    objective: {ru: 'Связать общую запись и внешнюю отправку с их владельцами.', en: 'Match commitment and external dispatch to their owners.'},
    skillId: 'is-architecture.container-ownership',
    sha256: {
      ru: '2798eb5364fe1cd4ecc5c08d2a48ef99487fab09e95940d97103103711e2d31d',
      en: 'd3bfe9af8c3d06adf7ab0d6608f077be7ea34b813aeaf0f0f7c2ba8d1c62c14e',
    },
    lines: {explain: [7], diagnose: [37], hint: 60, hintStage: 'selfcheck', transfer: [73]},
  },
  {
    slug: 'adr-evidence',
    title: {ru: 'Как обосновать решение и проверить сбой', en: 'Justify a decision and check a failure'},
    objective: {ru: 'Сравнить варианты отправки и проверить решение на пяти сценариях.', en: 'Compare dispatch alternatives and verify a decision in five scenarios.'},
    skillId: 'is-architecture.adr-failure-evidence',
    sha256: {
      ru: '10659e198f449dc9bffacc852ac23fa4755a42a5722993cb1ce714e776bc5fa8',
      en: '3513352fdc2efb83bc4b964f473c24face90dc4e9c4c1d6d7cf1509f84edf06c',
    },
    lines: {explain: [7, 9], diagnose: [40], hint: 71, hintStage: 'practice', transfer: [82]},
  },
];
const idFor = topic => courseId + '.' + topic.slug;
const sourceFor = (topic, locale) => 'courses/' + courseId + '/lessons/' + topic.slug + '.' + locale + '.md';
const contentRevision = (topic, locale) => 'sha256-' + topic.sha256[locale];

function plain(text) {
  return text.replace(/\[([^\]]+)\]\([^)]*\)/gu, '$1').replace(/\*\*|\x60/gu, '').trim();
}

export function engineeringPreviewGraph(locale) {
  if (!['ru', 'en'].includes(locale) || !isEngineeringPreviewLesson(courseId, idFor(topics[0]))) return null;
  return {
    courseId, locale, revision: 'is-architecture-m1-preview-v1', topics: topics.map((topic, index) => ({
      id: idFor(topic), moduleId, title: topic.title[locale], revision: contentRevision(topic, locale),
      sourcePath: sourceFor(topic, locale),
      objectives: [topic.objective[locale]], skillIds: [topic.skillId],
      prerequisites: index === 0 ? [] : [idFor(topics[index - 1])],
    })),
  };
}

export async function loadEngineeringBrainLesson({course, lesson, locale}, {signal} = {}) {
  if (course !== courseId || !['ru', 'en'].includes(locale) || !isEngineeringPreviewLesson(course, lesson)) return null;
  const topic = topics.find(entry => idFor(entry) === lesson);
  if (!topic) return null;
  signal?.throwIfAborted();
  const sourcePath = sourceFor(topic, locale);
  const response = await fetch(new URL('../../' + sourcePath, import.meta.url), {credentials: 'omit', redirect: 'error', signal});
  if (!response.ok) return null;
  const bytes = await response.arrayBuffer();
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  signal?.throwIfAborted();
  const hex = Array.from(new Uint8Array(digest), octet => octet.toString(16).padStart(2, '0')).join('');
  if (hex !== topic.sha256[locale]) return null;
  const lines = new TextDecoder('utf-8', {fatal: true}).decode(bytes).split(/\r?\n/u);
  const paragraphs = indexes => indexes.map(number => plain(lines[number - 1])).join(' ');
  const {explain, diagnose, hint, hintStage, transfer} = topic.lines;
  if (lines[0] !== '# ' + topic.title[locale]) return null;
  const firstStep = paragraphs([hint]).match(/^.*?[.!?](?=\s|$)/u)?.[0] ?? paragraphs([hint]);
  const record = {
    id: lesson,
    courseId,
    locale,
    title: topic.title[locale],
    contentRevision: contentRevision(topic, locale),
    goal: topic.objective[locale],
    sections: [{id: 'idea', paragraphs: [paragraphs(explain)]}],
    teaching: {
      predict: {prompt: firstStep},
      syntax: {explanation: paragraphs(explain)},
      practice: {diagnosis: paragraphs(diagnose)},
      apply: {prompt: paragraphs(transfer)},
    },
    practice: {hint: firstStep},
    sourceFragments: {
      'teaching.syntax.explanation': {fragment: 'L' + explain.join(', L'), stage: 'explanation'},
      'teaching.practice.diagnosis': {fragment: 'L' + diagnose.join(', L'), stage: 'explanation'},
      'practice.hint': {fragment: 'L' + hint, stage: hintStage},
      'teaching.apply.prompt': {fragment: 'L' + transfer.join(', L'), stage: 'practice'},
    },
  };
  return {record, revision: record.contentRevision, sourcePath};
}
