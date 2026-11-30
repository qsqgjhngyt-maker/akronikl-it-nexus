import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import test from 'node:test';
import {c17Program} from './helpers/c17-vectors.mjs';

const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const manifest = read('courses/c/manifest.json');
const curriculum = read('courses/c/curriculum.json');
const locales = ['ru', 'en'];
// Sequence accepted before content-quality additions. Stable IDs keep existing progress.
const historicalTopicIds = [
  'c.what-is-c', 'c.build-and-run', 'c.first-program',
  'c.formatted-output', 'c.variables-and-types', 'c.arithmetic-and-conversions',
  'c.integer-division', 'c.compiler-diagnostics', 'c.m1-project',
  'c.read-input', 'c.conditions', 'c.counted-loops',
  'c.sentinel-loops', 'c.guard-boundaries', 'c.functions',
  'c.parameters', 'c.scope', 'c.function-test-cases',
  'c.function-project', 'c.array-bounds', 'c.array-parameters',
  'c.array-statistics', 'c.array-sort', 'c.null-terminated-strings',
  'c.line-input', 'c.string-library', 'c.text-project',
  'c.addresses-and-pointers', 'c.pointer-arrays', 'c.pointer-parameters',
  'c.const-and-null', 'c.pointer-lifetime-errors', 'c.structures',
  'c.enumerations', 'c.structure-arrays', 'c.structure-contracts',
  'c.allocation', 'c.ownership-and-release', 'c.resize-safely',
  'c.allocate-bounds', 'c.dynamic-record-project', 'c.file-streams',
  'c.read-write-files', 'c.validate-file-records', 'c.error-cleanup',
  'c.result-artifacts', 'c.preprocessor', 'c.header-guards',
  'c.translation-units', 'c.module-layout', 'c.debugging-first-difference',
  'c.test-boundaries', 'c.warnings-and-sanitizers', 'c.memory-safe-review',
  'c.reproducible-regression', 'c.capstone-contract', 'c.capstone-implementation',
  'c.capstone-errors', 'c.capstone-delivery',
];
const newTopicsAfter = {
  'c.unions-tagged-values': 'c.enumerations',
  'c.function-pointers': 'c.function-test-cases',
  'c.recursion-base-case': 'c.scope',
  'c.integer-limits-and-widths': 'c.variables-and-types',
  'c.matrix-traversal': 'c.array-parameters',
  'c.bounded-text-append': 'c.string-library',
};
const text = value => typeof value === 'string' && value.trim().length > 0;

test('Программа и материалы курса C соответствуют этапу', () => {
  assert.equal(manifest.id, 'c');
  assert.equal(manifest.languageId, 'c');
  assert.equal(manifest.standard, 'C17');
  assert.deepEqual(manifest.availableLocales, locales);
  assert.deepEqual(manifest.availableModuleIds, ['c.m1', 'c.m2', 'c.m3', 'c.m4', 'c.m5', 'c.m6', 'c.m7', 'c.m8', 'c.m9', 'c.m10', 'c.m11', 'c.m12']);
  const modules = curriculum.modules;
  assert.ok(modules.length > 1);
  assert.equal(new Set(modules.map(module => module.id)).size, modules.length);
  const topics = modules.flatMap(module => module.topics);
  assert.equal(new Set(topics.map(topic => topic.id)).size, topics.length);
  for (const module of modules) {
    assert.equal(module.status, manifest.availableModuleIds.includes(module.id) ? 'implemented' : 'planned');
    for (const topic of module.topics) {
      assert.equal(topic.status, module.status);
      for (const locale of locales) assert.ok(text(topic.title[locale]), topic.id);
    }
    for (const locale of locales) {
      assert.ok(text(module.title[locale]), module.id);
      assert.ok(module.goals[locale].length > 0, module.id);
      assert.ok(text(module.practice[locale]), module.id);
      assert.ok(text(module.completion[locale]), module.id);
    }
  }
  const expectedTopicIds = [...historicalTopicIds];
  for (const [id, predecessor] of Object.entries(newTopicsAfter)) {
    expectedTopicIds.splice(expectedTopicIds.indexOf(predecessor) + 1, 0, id);
    const module = modules.find(item => item.topics.some(topic => topic.id === id));
    assert.ok(module?.topics.some(topic => topic.id === predecessor), id + ' changed module');
  }
  assert.deepEqual(manifest.availableTopicIds, expectedTopicIds);
  assert.equal(curriculum.availableModuleCount, 12);
  assert.equal(curriculum.topicCount, expectedTopicIds.length);
  assert.equal(curriculum.availableTopicCount, expectedTopicIds.length);
  assert.equal(manifest.availableTopicIds.at(-1), 'c.capstone-delivery');
  assert.equal(modules.find(module => module.id === 'c.m8').project.status, 'implemented');
  assert.equal(modules.find(module => module.id === 'c.m5').project.status, 'implemented');
  assert.equal(modules.find(module => module.id === 'c.m3').project.status, 'implemented');
  assert.deepEqual(topics.filter(topic => topic.status === 'implemented').map(topic => topic.id), manifest.availableTopicIds);
  const filenames = manifest.availableTopicIds.flatMap(id => locales.map(locale => id + '.' + locale + '.json'));
  assert.deepEqual(readdirSync(new URL('../courses/c/lessons/', import.meta.url)).sort(), filenames.sort());
});

test('В каждом модуле C17 есть отдельная исполняемая лабораторная', () => {
  for (const module of curriculum.modules) {
    for (const locale of locales) {
      const editions = module.topics.map(topic => read('courses/c/lessons/' + topic.id + '.' + locale + '.json'));
      const labs = editions.map(edition => edition.practice.lab).filter(Boolean);
      assert.equal(labs.length, 1, module.id + ' / ' + locale);
      assert.ok(labs[0].files?.length && labs[0].cases?.length && labs[0].referenceSolution,
        module.id + ' / ' + locale);
      assert.ok(editions.every(edition => edition.practice.exercises.length === 4), module.id + ' / ' + locale);
    }
  }
});

test('Академия и Code Hub открывают тот же курс C', () => {
  const catalog = read('courses/catalog.json');
  const hub = read('courses/programming/languages.json');
  assert.equal(catalog.count, catalog.courses.length);
  for (const entries of [catalog.courses, hub.tracks]) {
    assert.equal(entries.filter(entry => entry.id === 'c').length, 1);
    const entry = entries.find(entry => entry.id === 'c');
    assert.equal(entry.status, 'available-alpha');
    assert.equal(entry.route, '#course=c');
  }
});

function executable(lesson) {
  return {
    examples: lesson.sections.flatMap(section => section.code ? [section.code] : []),
    files: lesson.practice.files,
    input: lesson.practice.stdin,
    cases: lesson.practice.cases.map(({input, output, stderr, nativeStderr, exitCode, inputFiles, outputFiles}) => ({input, output, stderr, nativeStderr, exitCode, inputFiles, outputFiles})),
    solution: lesson.practice.referenceSolution,
    laboratory: lesson.practice.lab?.cases && {
      files: lesson.practice.lab.files,
      input: lesson.practice.lab.stdin,
      cases: lesson.practice.lab.cases.map(({input, output, stderr, nativeStderr, exitCode, inputFiles, outputFiles}) => ({input, output, stderr, nativeStderr, exitCode, inputFiles, outputFiles})),
      solution: lesson.practice.lab.referenceSolution
    },
    diagnostics: lesson.diagnosticExercises ?? [],
  };
}

for (const id of manifest.availableTopicIds) {
  test('RU/EN и исполняемые материалы ' + id, () => {
    const editions = locales.map(locale => read('courses/c/lessons/' + id + '.' + locale + '.json'));
    for (const [index, lesson] of editions.entries()) {
      assert.equal(lesson.id, id);
      assert.equal(lesson.courseId, 'c');
      const module = curriculum.modules.find(module => module.topics.some(topic => topic.id === id));
      assert.equal(lesson.moduleId, module.id);
      assert.equal(lesson.locale, locales[index]);
      assert.equal(lesson.title, module.topics.find(topic => topic.id === id).title[lesson.locale]);
      assert.ok(text(lesson.goal));
      assert.ok(lesson.terms.length >= 2);
      assert.ok(lesson.reading.length > 0);
      assert.equal(new Set(lesson.sections.map(section => section.id)).size, lesson.sections.length);
      const example = lesson.sections.find(section => section.code);
      assert.ok(text(example?.code?.source));
      assert.equal(example.code.language, 'c');
      assert.equal(typeof example.code.output, 'string');
      assert.ok(example.steps.length > 0);
      assert.ok(example.trace.length > 0);
      assert.ok(lesson.selfcheck.length >= 3);
      assert.ok(lesson.selfcheck.some(question => question.kind === 'free'));
      for (const question of lesson.selfcheck.filter(question => question.kind === 'choice')) {
        assert.ok(question.options.length >= 2);
        assert.ok(question.correct >= 0 && question.correct < question.options.length);
        assert.equal(question.feedback.length, question.options.length);
      }
      const practice = lesson.practice;
      assert.equal(practice.kind, 'c-console');
      assert.deepEqual(practice.metadata, {entryFile:'main.c', languageId:'c', standard:'C17'});
      const starter = practice.files.find(file => file.path === 'main.c')?.content;
      assert.ok(text(starter));
      assert.ok(text(practice.referenceSolution.source));
      const codeFiles = program => Object.fromEntries(Object.entries(c17Program(program).files)
        .filter(([name]) => /\.(?:c|h)$/i.test(name)));
      assert.notDeepEqual(codeFiles({files:practice.files}), codeFiles(practice.referenceSolution));
      assert.notDeepEqual(codeFiles(example.code), codeFiles(practice.referenceSolution));
      assert.ok(text(practice.task) && text(practice.hint));
      assert.ok(practice.steps.length > 0 && practice.criteria.length > 0);
      assert.ok(practice.cases.length > 0);
      if (lesson.sections.some(section => section.id === 'execution-reasoning')) {
        assert.ok(text(lesson.teaching.syntax.application));
        const guided = practice.exercises.filter(exercise => exercise.hints);
        assert.equal(guided.length, 3);
        for (const exercise of guided) {
          assert.ok(text(exercise.title) && text(exercise.task) && text(exercise.answer));
          assert.equal(exercise.hints.length, 2);
          assert.ok(exercise.hints.every(text));
        }
      }
      if (practice.lab?.cases) {
        const lab = practice.lab;
        assert.deepEqual(lab.metadata, practice.metadata, lesson.id + ' laboratory target');
        const starter = c17Program(lab).files;
        const solution = c17Program(lab.referenceSolution).files;
        assert.notDeepEqual(starter, solution, lesson.id + ' laboratory starter must leave actual work');
        assert.notDeepEqual(solution, c17Program(practice.referenceSolution).files, lesson.id + ' laboratory contract must be separate');
        assert.ok(lab.cases.length >= 3 && lab.cases.every(item => text(item.label) && typeof item.input === 'string' &&
          typeof item.output === 'string' && typeof item.stderr === 'string' && Number.isInteger(item.exitCode)));
        assert.ok(lab.cases.some(item => item.input === lab.stdin), lesson.id + ' laboratory starter input');
      }
      for (const item of practice.cases) {
        assert.ok(text(item.label));
        assert.equal(typeof item.input, 'string');
        assert.equal(typeof item.output, 'string');
      }
    }
    assert.deepEqual(executable(editions[0]), executable(editions[1]));
  });
}
