import {
  ENGINEERING_PREVIEW_COURSE as courseId, ENGINEERING_PREVIEW_TOPICS as previewTopics,
  isEngineeringPreview, isEngineeringPreviewLesson, loadEngineeringPreviewCurriculum,
} from '../../core/engineering-preview-access.mjs';

// Each hash binds the selected excerpts and line numbers to a reviewed author file.
const sources = {
  'system-context': {
    sha256: {
      ru: 'f76006e0dbac5e92143937772f7cb1977e2194e65723e1dca33412de88459f20',
      en: '4b72382121def570ff79e6bcca3b2133376f2826ba15ffe9f7cdc9ad4f1d35bc',
    },
    lines: {explain: [9], diagnose: [82], hint: 99, hintStage: 'selfcheck', transfer: [119]},
  },
  'container-responsibilities': {
    sha256: {
      ru: 'e75383a07c3e63a68f05520c64ad14906f5efadc8ec96f9ca494ccee252427cf',
      en: 'cca624c6a5765229d72d2fce779eca8ca21fc7085d891e3b0d5a4ad36aecb0ae',
    },
    lines: {explain: [7], diagnose: [39], hint: 90, hintStage: 'selfcheck', transfer: [110]},
  },
  'adr-evidence': {
    sha256: {
      ru: 'e84f127903120abf58f9e56e634a289f4b90fb608223341c96601f00b39cd6a2',
      en: '7990c1ac553657d8875be4e71f30dbdd5e8583fc8e5b8dc578e631e564ba76e7',
    },
    lines: {explain: [7, 9], diagnose: [58], hint: 96, hintStage: 'practice', transfer: [107]},
  },
  'architectural-styles': {
    sha256: {
      ru: 'f05b4295cb71fa77a610673d6a24c81fc024a71a8d94a081d5986cf80dbcbe79',
      en: '23e31957d71f08d52bedfb095bb7d7bb7dc20fd54567d0ef15fa4206d9a3e6c9',
    },
    lines: {explain: [9], diagnose: [19], hint: 62, hintStage: 'selfcheck', transfer: [82]},
  },
  'component-boundaries': {
    sha256: {
      ru: 'ba195cfbac31909fdfbf1e0e973c4fd810a81ac9f119c423e78ff95654514861',
      en: 'fef4b4c86a297b40a9d6322335fc2890b8ff059672bff2607adfae77fdd0b5b4',
    },
    lines: {explain: [7], diagnose: [92], hint: 102, hintStage: 'selfcheck', transfer: [122]},
  },
  'structure-verification': {
    sha256: {
      ru: '792796b873f1406125d4c2b370b5efb645eaafb45c0bac73090fc7b176b50b76',
      en: 'bb2fb11528dfc4583b3fe47986d51b440926fb58976646ac575cf611657026c6',
    },
    lines: {explain: [7], diagnose: [62], hint: 93, hintStage: 'practice', transfer: [111]},
  },
  'interface-contracts': {
    sha256: {
      ru: '5b0d01709216ecac9483c323ba8c855359dafff27c1087b32ef55029ba5693a5',
      en: '9a21397dfc30f9cf3797702d86c5a83c214922a6216a2fc5f6e69dfdf4a105b4',
    },
    lines: {explain: [9], diagnose: [82], hint: 94, hintStage: 'selfcheck', transfer: [114]},
  },
  'integration-retries': {
    sha256: {
      ru: '3b7834df96a270daed1a44038f79ef0675ded05db0ec19cc2e3781d2ddbfb117',
      en: '7d022e7cd7963c74fd8b52993a2ed97927e858dac488ac866319eea6ea8026ef',
    },
    lines: {explain: [9], diagnose: [7], hint: 87, hintStage: 'selfcheck', transfer: [107]},
  },
  'async-notifications': {
    sha256: {
      ru: 'fef1305246062691af807c3c036f87d048e241d7dafef592be0fa2bb2605539f',
      en: '350b2894cd27cd4874852269306faf2ebffc3ea677593fc59515e7156a13f4d7',
    },
    lines: {explain: [9, 28], diagnose: [86], hint: 102, hintStage: 'selfcheck', transfer: [137]},
  },
  'data-relationships': {
    sha256: {
      ru: '448125ba38db69c04989a9a6f6789a39da99feb4224fc50e50f2e2adb94b5116',
      en: 'bfe3b50c86d26be80e220b10c3fb68b742ec1cbad8e559b18425004b5e27b62c',
    },
    lines: {explain: [9], diagnose: [91], hint: 102, hintStage: 'selfcheck', transfer: [122]},
  },
  'request-lifecycle': {
    sha256: {
      ru: '6ebaa41533ee03aaa3978777526e9c69a46ea1020b7b6dbae8de500b021f4efa',
      en: 'da22968e60a0347e9cafec1d13484ca01b23c09ebef3fac43a9e50db0733200f',
    },
    lines: {explain: [9], diagnose: [62], hint: 73, hintStage: 'selfcheck', transfer: [93]},
  },
  'atomic-updates': {
    sha256: {
      ru: '0f27b98f0dd82649f938f973e3e99489a2e40e0586670f2ee4abbb3fc8606974',
      en: '164826344fcc772f028fc426ef2a3d86bef4295b6dbb0e146df10ff8fb2f98e9',
    },
    lines: {explain: [7, 9], diagnose: [52], hint: 87, hintStage: 'practice', transfer: [98]},
  },
  'quality-attributes': {
    sha256: {
      ru: '5d11ce4b71c71bc515a334fe47288abbdb69c9f86214875836b289dcaa882191',
      en: 'e41cd4352c29258f697b3775d067d8ba1cf23754b7b85beffb6cadd42ff9e3f3',
    },
    lines: {explain: [9], diagnose: [47], hint: 58, hintStage: 'selfcheck', transfer: [78]},
  },
  'trust-boundaries': {
    sha256: {
      ru: '83b8948df54286824f0475d53db0ad4f90aab40edcac9f4b4e2e5fed3026cec6',
      en: 'd4bc8fac963d001cedd4740df7b52f1c2389faba9bee4549561bedcfc227f40e',
    },
    lines: {explain: [7, 18], diagnose: [73], hint: 84, hintStage: 'selfcheck', transfer: [104]},
  },
  'reliability-observability': {
    sha256: {
      ru: 'b3144c1094e723182b2babc9861e5ce858a4d924f3adaaa585f92808a2469707',
      en: '25888a03273b7ef988381daff1a076e917ac231c44b4fc1e0a54882b5ab36fc8',
    },
    lines: {explain: [7, 9], diagnose: [78], hint: 128, hintStage: 'practice', transfer: [139]},
  },
  'architecture-package': {
    sha256: {
      ru: '02c773ab3e58fd0eea9ff9c5137ceb10d8289edbcfd0407e7eb5891892ec0d73',
      en: '34685094d2c8c8173fae07a5836ea7844fa3b5fbe741b631b984d1e73af778d5',
    },
    lines: {explain: [9], diagnose: [19], hint: 60, hintStage: 'selfcheck', transfer: [80]},
  },
  'traceability-review': {
    sha256: {
      ru: '77f5c9c7dd086fd3370898f75a70e86a2db57ffa77bba4a79998eefe34865084',
      en: '42072a1c867236056fd7a12a13f6d65dc798b50a5d0840ebbb462710d1a7e32f',
    },
    lines: {explain: [19], diagnose: [30], hint: 66, hintStage: 'selfcheck', transfer: [86]},
  },
  'architecture-defense': {
    sha256: {
      ru: '0d87c3f331ff32470dc016488194af22bd907c45d3679c8e94d658585f5c6e53',
      en: '3f5d43e868957fddd8cd23a3d726624b111a68b3f6d93b4e25f65185d8681e3e',
    },
    lines: {explain: [7, 9], diagnose: [49], hint: 85, hintStage: 'practice', transfer: [47], transferStage: 'explanation'},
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
    courseId, locale, revision: 'is-architecture-local-preview-depth-v1',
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
