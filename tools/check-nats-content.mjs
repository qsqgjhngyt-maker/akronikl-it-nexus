import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const root = new URL('../', import.meta.url);
const json = bytes => JSON.parse(bytes.toString('utf8'));
const locales = ['ru', 'en'];
const ids = items => items.map(item => item.id);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function assertRelativePath(path) {
  assert(typeof path === 'string' && path.length > 0 && !/^(?:\/|[A-Za-z]:)|[\\\x00]/.test(path) &&
    !path.split('/').some(part => part === '.' || part === '..'), 'Invalid NATS source path: ' + path);
}

function repoFile(source, path) {
  assertRelativePath(path);
  const location = resolve(source, path);
  assert(location.startsWith(source + sep), 'File outside the NATS source root: ' + path);
  return readFileSync(location);
}

function verifyFiles(records, file) {
  for (const {path, sha256: expected} of records) {
    assert(/^[a-f0-9]{64}$/.test(expected), 'Invalid NATS file SHA-256: ' + path);
    assert.equal(sha256(file(path)), expected, 'Unexpected change in ' + path);
  }
}

function checkSequence(previous, lesson, key, label) {
  const before = ids(previous[key] ?? []);
  const after = ids(lesson[key] ?? []);
  assert.equal(new Set(after).size, after.length, label + ': duplicate ' + key + ' id');
  assert.deepEqual(after.filter(id => before.includes(id)), before, label + ': existing ' + key + ' ids and order');
}

const practiceFields = ['id','kind','environment','externalRoute','files','entry','stdin','input',
  'output','cases','criteria','constraints','metadata','returnAnchor','setupGuide','referenceSolution'];

function checkPractice(previous, next, label) {
  for (const field of practiceFields) {
    assert.deepEqual(next?.[field], previous?.[field], label + ': changed practice field ' + field);
  }
  assert.deepEqual(next?.passport, previous?.passport, label + ': changed practice passport');
}

function checkJsonEdition(record, locale, file, base) {
  const name = record.id + '.' + locale + '.json';
  const path = record.source + name;
  const bytes = file(path);
  const previous = base(path);
  const lesson = json(bytes);
  assert.equal(lesson.id, record.id, path + ': lesson identity');
  assert.equal(lesson.locale, locale, path + ': locale');
  assert(lesson.sections?.length && lesson.selfcheck?.length &&
    (lesson.practice || lesson.practices?.length), path + ': missing lesson stage');
  for (const field of ['courseId','moduleId','prerequisites','contentRevision']) {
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
  const questionById = new Map((lesson.selfcheck ?? []).map(item => [item.id, item]));
  for (const item of previous.selfcheck ?? []) {
    const current = questionById.get(item.id);
    for (const field of ['kind', 'correct']) {
      assert.deepEqual(current[field], item[field], path + ': changed evaluation of ' + item.id);
    }
  }
  for (const item of lesson.selfcheck ?? []) {
    if (item.recall) assert(sections.has(item.recall), path + ': invalid theory link');
  }
  for (const item of lesson.sources ?? []) {
    if (!item.url) continue;
    const url = new URL(item.url);
    assert(url.protocol === 'https:' && !url.username && !url.password, path + ': invalid source link');
  }
  if (record.active) assert(file(record.active + name).equals(bytes), path + ': active copy drift');
  return lesson;
}

function checkEngineeringEdition(record, locale, file) {
  const course = 'courses/' + record.course + '/';
  const name = record.slug + '.' + locale;
  const source = file(course + 'lessons/' + name + '.md').toString('utf8').replace(/\r\n/g,'\n');
  const rendered = json(file(course + 'preview/lessons/' + name + '.json'));
  assert.equal(rendered.lessonId, record.course + '.' + record.slug, name + ': identity');
  assert.equal(rendered.locale, locale, name + ': locale');
  assert.equal(rendered.sourceSha256, sha256(source), name + ': generation drift');
  for (const stage of ['explanation','selfcheck','practice']) {
    assert(rendered.stages[stage]?.length, name + ': empty stage ' + stage);
  }
}

export function checkNatsContent(scopePath, sourceRoot = fileURLToPath(root)) {
  const scope = json(readFileSync(scopePath));
  const {baseline, json: jsonLessons = [], engineering = [], pinnedFiles = []} = scope;
  assert(/^[a-f0-9]{40}$/.test(baseline), 'NATS baseline must be a full commit SHA');
  const topicIds = [...jsonLessons.map(record => record.id),
    ...engineering.map(record => record.course + '.' + record.slug)];
  assert(topicIds.length && new Set(topicIds).size === topicIds.length, 'NATS package has duplicate IDs or is empty');
  const file = path => repoFile(resolve(sourceRoot), path);
  const base = path => {
    assertRelativePath(path);
    return json(execFileSync('git', ['show', baseline + ':' + path], {cwd:root}));
  };
  verifyFiles(pinnedFiles, file);
  for (const record of jsonLessons) {
    const [ru, en] = locales.map(locale => checkJsonEdition(record, locale, file, base));
    for (const key of ['sections','selfcheck','practices']) {
      assert.deepEqual(ids(ru[key] ?? []), ids(en[key] ?? []), record.id + ': locale parity ' + key);
    }
  }
  for (const record of engineering) {
    for (const locale of locales) checkEngineeringEdition(record, locale, file);
  }
  return {status:'PASS', baseline, topics:topicIds.length, editions:topicIds.length * locales.length};
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [scopePath, source, sourceRoot, extra] = process.argv.slice(2);
  assert(scopePath && !extra && (source === undefined || source === '--source' && sourceRoot),
    'Usage: check-nats-content.mjs SCOPE_JSON [--source SOURCE_ROOT]');
  console.log(JSON.stringify(checkNatsContent(scopePath, sourceRoot)));
}
