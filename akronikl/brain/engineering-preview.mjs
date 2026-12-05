import {
  ENGINEERING_PREVIEW_COURSE, GIT_PREVIEW_COURSE, engineeringPreviewModules,
  isEngineeringPreview, isEngineeringPreviewLesson, loadEngineeringPreviewCurriculum,
} from '../../core/engineering-preview-access.mjs';

// Each hash binds the selected excerpts and line numbers to a reviewed author file.
const sources = {
  'system-context': {
    sha256: {
      ru: '5f257f1f94f55278b2d208716030ae5c7825c64aa2d4bc028a9a11507f790b59',
      en: '0890bf7c2871f7f0d42a3bc733b4763a5ae3457287f4b822a7b4f429e9b6307d',
    },
    lines: {explain: [9], diagnose: [82], hint: 99, hintStage: 'selfcheck', transfer: [121]},
  },
  'container-responsibilities': {
    sha256: {
      ru: '96d63ce39da9b828db2981d119c65eda45e7988b89b0812f44acb37923129b6a',
      en: '23791a2e5d28751f4e5e3cad9e946b2d601013eee244a7ec0a7d6ff945ce1bd1',
    },
    lines: {explain: [7], diagnose: [39], hint: 90, hintStage: 'selfcheck', transfer: [147]},
  },
  'adr-evidence': {
    "sha256": {
      "ru": "fe5950278561c70c7cd63c758bf3bd6b3aed9ad3e8ea97b461073ff2b620edd8",
      "en": "d1d8992949f0c8c5554e4bdba50fb924e6edb2308f755aaa359d54eebf711443"
    },
    "lines": {
      "ru": {
        "explain": [
          7
        ],
        "diagnose": [
          38
        ],
        "hint": 115,
        "hintStage": "practice",
        "transfer": [
          135
        ]
      },
      "en": {
        "explain": [
          7
        ],
        "diagnose": [
          38
        ],
        "hint": 115,
        "hintStage": "practice",
        "transfer": [
          135
        ]
      }
    }
  },
  'architectural-styles': {
    sha256: {
      ru: '1c9d735665754b162f9bf5dab8a54406bdb0f7d3f6b8eeace13f1d456b3b972b',
      en: '0ccd6e6c700548293e8c56c0b3b058c4aa9fd55da34a37a4d5b7ad37271f4340',
    },
    lines: {explain: [9], diagnose: [19], hint: 63, hintStage: 'selfcheck', transfer: [120]},
  },
  'component-boundaries': {
    sha256: {
      ru: '4df2156905adf4c1d243d099b348257e99383a11bbd5c74cf5b3593025c09216',
      en: 'ab878d7aa1ffbcbf747c48cbb1d3a6d6bce07f86cdc85d4e942819777b1014a8',
    },
    lines: {explain: [7], diagnose: [92], hint: 103, hintStage: 'selfcheck', transfer: [160]},
  },
  'structure-verification': {
    sha256: {
      ru: 'c3ebabad04f8dbb73b7161cf97b2606bb2c84bf8d728c899953cedf4366d6dcb',
      en: 'f9c0e5f405a9dc942cc6d204c8a655761f5749a4f72b75e55b065f1d72e52747',
    },
    lines: {explain: [7], diagnose: [62], hint: 103, hintStage: 'practice', transfer: [121]},
  },
  'interface-contracts': {
    sha256: {
      ru: '8312b3df40c0b00aaf4dd33a3c34b18cf910a5168132abb9776f3b381d0d6944',
      en: 'b95f22e6363899b6c91f3166dd5b74bdad2375f4721444006cf41ba49cd6ad52',
    },
    lines: {explain: [9], diagnose: [82], hint: 95, hintStage: 'selfcheck', transfer: [119]},
  },
  'integration-retries': {
    sha256: {
      ru: '74cbef5b63acb786be3716ada6b4a3991f48df71d87c26e062f87e14813f37df',
      en: 'dc47eb019d56576fad437a0c2463e48d705105601b028f62f1765354f93ec54a',
    },
    lines: {explain: [9], diagnose: [7], hint: 87, hintStage: 'selfcheck', transfer: [109]},
  },
  'async-notifications': {
    sha256: {
      ru: '81aa10247072ecbd048492166ddad7c12a00d6c7ecb9423f8c42cc8429f97c48',
      en: 'a9e907756cbf3e1d205e4d86eb6d819f81dccdd8b75b235807750b58770bf22d',
    },
    lines: {explain: [9, 28], diagnose: [86], hint: 102, hintStage: 'selfcheck', transfer: [161]},
  },
  'data-relationships': {
    sha256: {
      ru: '01ac10c1817c0a4db6b878984b3949c0f08773f81cb25b6da3dc67b6bae0e514',
      en: 'a1dec7d363af525b3a57a319212b024f50891d49b6d307134a9b69343b75774c',
    },
    lines: {explain: [9], diagnose: [91], hint: 102, hintStage: 'selfcheck', transfer: [159]},
  },
  'request-lifecycle': {
    sha256: {
      ru: '97aa6f2c3743cb19ad64ea8ac073495ac3d97d994c941ab26dc27bf4f9da8165',
      en: 'a67dec627e253ecd3fc0718c9441e420de794db2cf8eaa0b04b0814b1ebe23d3',
    },
    lines: {explain: [9], diagnose: [62], hint: 73, hintStage: 'selfcheck', transfer: [130]},
  },
  'atomic-updates': {
    sha256: {
      ru: 'beefe5be37acf57a189e4987823e7fa5f14567a73aea9921245f598fc96150ad',
      en: '56d101f84b9fc2579727ed9f9e930dddf0fdd4a7ef6c44b49fde8f62ba0dfd00',
    },
    lines: {explain: [7, 9], diagnose: [52], hint: 100, hintStage: 'practice', transfer: [118]},
  },
  'quality-attributes': {
    sha256: {
      ru: '7c7a98eddb4eff142643db1e811344272334a06c5c6b20e6cdf37bee50cd77a1',
      en: '9442eb2a1d1a4e6982aa518469d3539c7bd3563154191232906ef7067e44a222',
    },
    lines: {explain: [9], diagnose: [47], hint: 58, hintStage: 'selfcheck', transfer: [80]},
  },
  'trust-boundaries': {
    sha256: {
      ru: '710b4d0b97c4bfa8f88b9b55001140d3134e436df22cb447b5935dffed23a377',
      en: 'd1dcf481dfffe9505ac06132ff6d5d9818309980b8e9f9b9918adaddc8bb0bea',
    },
    lines: {explain: [7, 18], diagnose: [73], hint: 84, hintStage: 'selfcheck', transfer: [106]},
  },
  'reliability-observability': {
    sha256: {
      ru: 'c1e0188d2f8274c3c550e432efff8a3667e4c73c52a8add7206ce367f6fc31fc',
      en: '517f37fa62a947bcc63c1ac00010e4a283be67b6f2ee1f67fb15049907e92914',
    },
    lines: {explain: [7, 9], diagnose: [78], hint: 138, hintStage: 'practice', transfer: [156]},
  },
  'architecture-package': {
    sha256: {
      ru: '2ddf7e1fb7fe23a2761b8ffd16e16555a3d3a24821851d84e8045cee85b076e5',
      en: '0f52790173d22afd2e29f6f678b8672616fe032fd7dbb367c7dcc140a46d9203',
    },
    lines: {explain: [9], diagnose: [19], hint: 60, hintStage: 'selfcheck', transfer: [82]},
  },
  'traceability-review': {
    sha256: {
      ru: 'd87c82a9c6f922e2f1c2d8e67f29501b3143d1ca3d4572058c4d88dda8f9512b',
      en: 'c1ec0880063338275a9121b4b5df754a86aec45ef0b231b79c6b6fc718c15a9c',
    },
    lines: {explain: [19], diagnose: [30], hint: 66, hintStage: 'selfcheck', transfer: [88]},
  },
  'architecture-defense': {
    sha256: {
      ru: 'b577cf024f67e9a913e2fcad369bf80dc52ec82f6cc96ae970fb48e84849884e',
      en: 'c4546211e9291a541d8ec2e83bc0db113d86cd025a2511d5793a18203a45e94c',
    },
    lines: {explain: [7, 9], diagnose: [49], hint: 95, hintStage: 'practice', transfer: [47], transferStage: 'explanation'},
  },
};
const locales = new Set(['ru', 'en']);
const slugFor = lessonId => lessonId.split('.').at(-1);
const sourceFor = (courseId, slug, locale) => 'courses/' + courseId + '/lessons/' + slug + '.' + locale + '.md';
const contentRevision = (source, locale) => 'sha256-' + source.sha256[locale];
async function sourceIndex(courseId) {
  if (courseId === ENGINEERING_PREVIEW_COURSE) return sources;
  if (courseId === GIT_PREVIEW_COURSE) return (await import('./engineering-git-collaboration.mjs')).default;
  return (await (courseId === 'se-foundations' ? import('./engineering-foundations.mjs') :
    courseId === 'se-tools' ? import('./engineering-developer-tools.mjs') : import('./engineering-design-methods.mjs'))).default;
}

function plain(text) {
  return text.replace(/\[([^\]]+)\]\([^)]*\)/gu, '$1').replace(/\*\*|\x60/gu, '').trim();
}

function firstSentence(text) {
  return text.match(/^.*?[.!?](?=\s|$)/u)?.[0] ?? text;
}

export async function engineeringPreviewGraph(locale, courseId = ENGINEERING_PREVIEW_COURSE) {
  const definition = engineeringPreviewModules(courseId);
  if (!locales.has(locale) || !isEngineeringPreview() || !definition) return null;
  const index = await sourceIndex(courseId);
  if (!definition.every(module => module.topics.every(id => Object.hasOwn(index, slugFor(id))))) return null;
  const {modules, contentVersion} = await loadEngineeringPreviewCurriculum(courseId);
  if (!isEngineeringPreview()) return null;
  return {
    courseId, locale, revision: courseId === ENGINEERING_PREVIEW_COURSE ? 'is-architecture-local-preview-practice-v1' : contentVersion,
    topics: modules.flatMap(module => module.topics.map(topic => {
      const slug = slugFor(topic.id);
      return {
        id: topic.id, moduleId: module.id, title: topic.title[locale],
        revision: contentRevision(index[slug], locale), sourcePath: sourceFor(courseId, slug, locale),
        prerequisites: topic.prerequisites,
      };
    })),
  };
}

export async function loadEngineeringBrainLesson({course, lesson, locale}, {signal} = {}) {
  if (!locales.has(locale) || !isEngineeringPreviewLesson(course, lesson)) return null;
  const courseId = course;
  const index = await sourceIndex(courseId);
  const slug = slugFor(lesson);
  const source = Object.hasOwn(index, slug) ? index[slug] : null;
  if (!source) return null;
  signal?.throwIfAborted();
  const sourcePath = sourceFor(courseId, slug, locale);
  const response = await fetch(new URL('../../' + sourcePath, import.meta.url), {credentials: 'omit', redirect: 'error', signal});
  if (!response.ok) return null;
  const bytes = await response.arrayBuffer();
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  signal?.throwIfAborted();
  const hex = Array.from(new Uint8Array(digest), octet => octet.toString(16).padStart(2, '0')).join('');
  if (hex !== source.sha256[locale]) return null;
  const lines = new TextDecoder('utf-8', {fatal: true}).decode(bytes).split(/\r?\n/u);
  const paragraphs = indexes => indexes.map(number => plain(lines[number - 1])).join(' ');
  const {explain, diagnose, hint, hintStage, transfer, transferStage = 'practice'} = source.lines[locale] ?? source.lines;
  const title = lines[0]?.match(/^# (.+)$/u)?.[1];
  const goal = lines.slice(1, lines.findIndex(line => line.startsWith('## ')))
    .map(line => line.match(/^\*\*(?:Результат|Outcome)\.\*\* (.+)$/u)?.[1])
    .find(Boolean);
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
