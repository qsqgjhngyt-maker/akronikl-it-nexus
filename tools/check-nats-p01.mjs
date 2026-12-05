import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

const root = new URL('../', import.meta.url);
const file = path => readFileSync(new URL(path, root));
const json = bytes => JSON.parse(bytes.toString('utf8'));
const scope = json(file('docs/ru/03-content/nats/NEXUS_NATS_P01_SCOPE.json'));
const locales = ['ru', 'en'];
const base = path => json(execFileSync('git', ['show', scope.baseline + ':' + path], {cwd:root}));
const ids = items => items.map(item => item.id);

function checkSequence(previous, lesson, key, label) {
  const before = ids(previous[key] ?? []);
  const after = ids(lesson[key] ?? []);
  assert.equal(new Set(after).size, after.length, label + ': duplicate ' + key + ' id');
  assert.deepEqual(after.filter(id => before.includes(id)), before, label + ': existing ' + key + ' ids and order');
}

const practiceFields = ['id','kind','environment','externalRoute','files','entry','stdin','input',
  'output','cases','constraints','metadata','returnAnchor','setupGuide','referenceSolution'];

function checkPractice(previous, next, label) {
  for (const field of practiceFields) {
    assert.deepEqual(next?.[field], previous?.[field], label + ': changed practice field ' + field);
  }
  assert.deepEqual(next?.passport, previous?.passport, label + ': changed practice passport');
}

function checkJsonEdition(record, locale) {
  const name = record.id + '.' + locale + '.json';
  const path = record.source + name;
  const bytes = file(path);
  const previous = base(path);
  const lesson = json(bytes);
  assert.equal(lesson.id, record.id, path + ': lesson identity');
  assert.equal(lesson.locale, locale, path + ': locale');
  for (const field of ['courseId','moduleId','prerequisites']) {
    assert.deepEqual(lesson[field], previous[field], path + ': changed ' + field);
  }
  for (const section of ['sections','selfcheck','practices']) checkSequence(previous, lesson, section, path);
  checkPractice(previous.practice, lesson.practice, path);
  for (const task of previous.practices ?? []) {
    checkPractice(task, lesson.practices.find(item => item.id === task.id), path + ': ' + task.id);
  }
  assert.deepEqual(lesson.lab, previous.lab, path + ': changed lab contract');
  assert.deepEqual(lesson.assessment, previous.assessment, path + ': changed assessment contract');
  for (const section of previous.sections) {
    if (section.code) assert.deepEqual(lesson.sections.find(item => item.id === section.id).code,
      section.code, path + ': changed executable example ' + section.id);
  }
  const sections = new Set(ids(lesson.sections));
  for (const item of lesson.selfcheck ?? []) {
    if (item.recall) assert(sections.has(item.recall), path + ': invalid theory link');
  }
  if (record.active) assert(file(record.active + name).equals(bytes), path + ': active copy drift');
  return lesson;
}

function checkEngineeringEdition(record, locale) {
  const course = 'courses/' + record.course + '/';
  const name = record.slug + '.' + locale;
  const source = file(course + 'lessons/' + name + '.md').toString('utf8').replace(/\r\n/g,'\n');
  const rendered = json(file(course + 'preview/lessons/' + name + '.json'));
  assert.equal(rendered.lessonId, record.course + '.' + record.slug, name + ': identity');
  assert.equal(rendered.locale, locale, name + ': locale');
  assert.equal(rendered.sourceSha256, createHash('sha256').update(source).digest('hex'), name + ': generation drift');
  for (const stage of ['explanation','selfcheck','practice']) {
    assert(rendered.stages[stage]?.length, name + ': empty stage ' + stage);
  }
}

for (const record of scope.json) {
  const [ru,en] = locales.map(locale => checkJsonEdition(record,locale));
  for (const key of ['sections','selfcheck','practices']) {
    assert.deepEqual(ids(ru[key] ?? []),ids(en[key] ?? []),record.id + ': locale parity ' + key);
  }
}
for (const record of scope.engineering) for (const locale of locales) checkEngineeringEdition(record,locale);
console.log(JSON.stringify({status:'PASS',baseline:scope.baseline,
  topics:scope.json.length+scope.engineering.length,
  editions:(scope.json.length+scope.engineering.length)*locales.length}));
