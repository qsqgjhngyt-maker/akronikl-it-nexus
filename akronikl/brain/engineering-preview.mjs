import {
  ENGINEERING_PREVIEW_COURSE as courseId, ENGINEERING_PREVIEW_TOPICS as previewTopics,
  isEngineeringPreview, isEngineeringPreviewLesson, loadEngineeringPreviewCurriculum,
} from '../../core/engineering-preview-access.mjs';

// Each hash binds the selected excerpts and line numbers to a reviewed author file.
const sources = {
  'system-context': {
    sha256: {
      ru: 'fae4b62027ee35709c2e94aee12b42d3b37c6ca38ddacb28c9305b94a3304319',
      en: 'ffffcd8493385046e8fd04aeee50728ae8bd7064cba91d794eb41140aa441ae7',
    },
    lines: {explain: [11], diagnose: [38], hint: 48, hintStage: 'selfcheck', transfer: [61]},
  },
  'container-responsibilities': {
    sha256: {
      ru: '2798eb5364fe1cd4ecc5c08d2a48ef99487fab09e95940d97103103711e2d31d',
      en: 'd3bfe9af8c3d06adf7ab0d6608f077be7ea34b813aeaf0f0f7c2ba8d1c62c14e',
    },
    lines: {explain: [7], diagnose: [37], hint: 60, hintStage: 'selfcheck', transfer: [73]},
  },
  'adr-evidence': {
    sha256: {
      ru: '10659e198f449dc9bffacc852ac23fa4755a42a5722993cb1ce714e776bc5fa8',
      en: '3513352fdc2efb83bc4b964f473c24face90dc4e9c4c1d6d7cf1509f84edf06c',
    },
    lines: {explain: [7, 9], diagnose: [40], hint: 71, hintStage: 'practice', transfer: [82]},
  },
  'architectural-styles': {
    sha256: {
      ru: 'd14dba27eda556f900b503a0409161e4e3d5a40e3601d3b5194b13ca4c19fc82',
      en: '79315020bbe38f218845d73dddac3da238198a23a1af4d0adaf52a3996e15642',
    },
    lines: {explain: [9], diagnose: [19], hint: 33, hintStage: 'selfcheck', transfer: [46]},
  },
  'component-boundaries': {
    sha256: {
      ru: 'c9363e378bb8b06e6187ba560ca7b8244948d5d3dd355dd647c0a1b4b9d208c6',
      en: '3692d84412465174035034d80cde374db8834ac1f8c77ac25b69e12d74eb847f',
    },
    lines: {explain: [7], diagnose: [46], hint: 56, hintStage: 'selfcheck', transfer: [69]},
  },
  'structure-verification': {
    sha256: {
      ru: 'e61df1c18b905ad27b88ae16416d0c855a8379d93873b48c066e324f678e9168',
      en: 'd3cf11da5e6f08fe2c07f9c557ea074df6066fb12aed35b6fd46e3f3195ea66b',
    },
    lines: {explain: [7], diagnose: [43], hint: 74, hintStage: 'practice', transfer: [85]},
  },
  'interface-contracts': {
    sha256: {
      ru: '91fefa80730fb9c4dea2f25227c0a4f8063a12df383c12af15197d4e057a68cf',
      en: '21c58fdced7bfdc5e455eb4119dcd1dadb6d51a167d6d562b34e5ed0c217e92b',
    },
    lines: {explain: [9], diagnose: [46], hint: 56, hintStage: 'selfcheck', transfer: [69]},
  },
  'integration-retries': {
    sha256: {
      ru: '16a10d559b51865b2d8530d88298d421a9cfc912cc599e42a278473b547c1e13',
      en: '6e5268b636ecc907ef9c188c2bc0b000cf11a5779b693e5ec8af0ab1f068b0f4',
    },
    lines: {explain: [9], diagnose: [7], hint: 51, hintStage: 'selfcheck', transfer: [64]},
  },
  'async-notifications': {
    sha256: {
      ru: '677ee526bfc9e995b1056e1c684b2940ee3e752323eacb9878690a073dde8d17',
      en: '9445fad3de98bee84880f393dd4c96c233e535456cd164e2edbc49cf9b087bb4',
    },
    lines: {explain: [7, 9], diagnose: [39], hint: 50, hintStage: 'selfcheck', transfer: [74]},
  },
  'data-relationships': {
    sha256: {
      ru: '74c62f9759e7de0172c2b0652b65b02430a94818b66fbc3e5bf29f38e9cf9693',
      en: '4e927be3d913c7db40acd87ce93f89cc8367c62b0d337344f96586e8bc7d9441',
    },
    lines: {explain: [9], diagnose: [65], hint: 76, hintStage: 'selfcheck', transfer: [89]},
  },
  'request-lifecycle': {
    sha256: {
      ru: 'df584bce618b470a35096e82dd5c80bdaa48588edcc1232ad7d31675db5f3250',
      en: 'f0fe3500b0d08db1f3e5420d8ce98418f8b11c73e3235853d94ff99507dd82db',
    },
    lines: {explain: [9], diagnose: [42], hint: 53, hintStage: 'selfcheck', transfer: [66]},
  },
  'atomic-updates': {
    sha256: {
      ru: '02c433f4e8a7f6bfecbcbebed440da358943cc908f8d89f07de7f5708600f1c2',
      en: '3a413066e833f33059431f08c1ae5130271c73cf53032d66cd8e6838be27a2cc',
    },
    lines: {explain: [7, 9], diagnose: [29], hint: 57, hintStage: 'practice', transfer: [68]},
  },
  'quality-attributes': {
    sha256: {
      ru: 'c831f746a93b12b796f7ec62fe0e42a23d901a908a69e90e1a2557e971d3f64c',
      en: '24691ce537c6a315aba09bafae5954745df0992dcecd40c9397834d3dc4b1410',
    },
    lines: {explain: [9], diagnose: [19], hint: 30, hintStage: 'selfcheck', transfer: [43]},
  },
  'trust-boundaries': {
    sha256: {
      ru: '0a631435fb8c5361cf3921851aa0e7433d593c903bca6632ba50ea994b2f5712',
      en: '6c5d5c1c1ac972b26d0bc8827d400cf8e618ba8c294f4de7d036e8d14477f28f',
    },
    lines: {explain: [7, 18], diagnose: [49], hint: 60, hintStage: 'selfcheck', transfer: [73]},
  },
  'reliability-observability': {
    sha256: {
      ru: '18bb6189c1592d45d085f7ae814490badc59180ec9687eab07caee391e54b266',
      en: 'cb0c6eb9223977ce26f02002d9a3369a06e654d674f2c4c255e0d64a60c12f25',
    },
    lines: {explain: [7, 9], diagnose: [61], hint: 90, hintStage: 'practice', transfer: [101]},
  },
  'architecture-package': {
    sha256: {
      ru: '9bb0d0880fdef4a20bb4a2a0d00301206345cee8029fd2e3b306ff96e802f9c6',
      en: 'de4038c99b4927d0b9cba9ac70bcb3ec2cc9dfd534c4fe658b2ba9ebd274d614',
    },
    lines: {explain: [9], diagnose: [19], hint: 32, hintStage: 'selfcheck', transfer: [45]},
  },
  'traceability-review': {
    sha256: {
      ru: '59664401234b6d5c30a5cbf5b97ce267105731c0655d243a81236d687cd79b71',
      en: 'dc74b61f2e891324d8a1913d74c5d509ff60f32f68c722463c917e3a90b2a731',
    },
    lines: {explain: [17], diagnose: [28], hint: 39, hintStage: 'selfcheck', transfer: [52]},
  },
  'architecture-defense': {
    sha256: {
      ru: '156adaf471039ec1224794e4cd83742f2744fc75d849196cdbb96b4e878d2db7',
      en: 'c6804db0f64f9dc02a40449332f786ce15f2bf90cb44a9409ed5b157a89c5589',
    },
    lines: {explain: [7, 9], diagnose: [15], hint: 44, hintStage: 'practice', transfer: [13], transferStage: 'explanation'},
  },
};
const locales = new Set(['ru', 'en']);
const slugFor = lessonId => lessonId.slice(courseId.length + 1);
const sourceFor = (slug, locale) => 'courses/' + courseId + '/lessons/' + slug + '.' + locale + '.md';
const contentRevision = (source, locale) => 'sha256-' + source.sha256[locale];

function plain(text) {
  return text.replace(/\[([^\]]+)\]\([^)]*\)/gu, '$1').replace(/\*\*|\x60/gu, '').trim();
}

function firstSentence(text) {
  return text.match(/^.*?[.!?](?=\s|$)/u)?.[0] ?? text;
}

export async function engineeringPreviewGraph(locale) {
  if (!locales.has(locale) || !isEngineeringPreview() ||
      !previewTopics.every(id => Object.hasOwn(sources, slugFor(id)))) return null;
  const {modules} = await loadEngineeringPreviewCurriculum();
  if (!isEngineeringPreview()) return null;
  return {
    courseId, locale, revision: 'is-architecture-local-preview-v2',
    topics: modules.flatMap(module => module.topics.map(topic => {
      const slug = slugFor(topic.id);
      return {
        id: topic.id, moduleId: module.id, title: topic.title[locale],
        revision: contentRevision(sources[slug], locale), sourcePath: sourceFor(slug, locale),
        prerequisites: topic.prerequisites,
      };
    })),
  };
}

export async function loadEngineeringBrainLesson({course, lesson, locale}, {signal} = {}) {
  if (course !== courseId || !locales.has(locale) || !isEngineeringPreviewLesson(course, lesson)) return null;
  const slug = slugFor(lesson);
  const source = Object.hasOwn(sources, slug) ? sources[slug] : null;
  if (!source) return null;
  signal?.throwIfAborted();
  const sourcePath = sourceFor(slug, locale);
  const response = await fetch(new URL('../../' + sourcePath, import.meta.url), {credentials: 'omit', redirect: 'error', signal});
  if (!response.ok) return null;
  const bytes = await response.arrayBuffer();
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  signal?.throwIfAborted();
  const hex = Array.from(new Uint8Array(digest), octet => octet.toString(16).padStart(2, '0')).join('');
  if (hex !== source.sha256[locale]) return null;
  const lines = new TextDecoder('utf-8', {fatal: true}).decode(bytes).split(/\r?\n/u);
  const paragraphs = indexes => indexes.map(number => plain(lines[number - 1])).join(' ');
  const {explain, diagnose, hint, hintStage, transfer, transferStage = 'practice'} = source.lines;
  const title = lines[0]?.match(/^# (.+)$/u)?.[1];
  const goal = lines[2]?.match(/^\*\*(?:Результат|Outcome)\.\*\* (.+)$/u)?.[1];
  if (!title || !goal) return null;
  const firstStep = firstSentence(paragraphs([hint]));
  const explanation = paragraphs(explain);
  const record = {
    id: lesson,
    courseId,
    locale,
    title,
    contentRevision: contentRevision(source, locale),
    goal: firstSentence(plain(goal)),
    sections: [{id: 'idea', paragraphs: [explanation]}],
    teaching: {
      predict: {prompt: firstStep},
      syntax: {explanation},
      practice: {diagnosis: paragraphs(diagnose)},
      apply: {prompt: paragraphs(transfer)},
    },
    practice: {hint: firstStep},
    sourceFragments: {
      'teaching.syntax.explanation': {fragment: 'L' + explain.join(', L'), stage: 'explanation'},
      'teaching.practice.diagnosis': {fragment: 'L' + diagnose.join(', L'), stage: 'explanation'},
      'practice.hint': {fragment: 'L' + hint, stage: hintStage},
      'teaching.apply.prompt': {fragment: 'L' + transfer.join(', L'), stage: transferStage},
    },
  };
  return {record, revision: record.contentRevision, sourcePath};
}
