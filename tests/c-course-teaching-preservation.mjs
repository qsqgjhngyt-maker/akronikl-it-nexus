import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync} from 'node:fs';

const base = process.argv[2];
assert.match(base ?? '', /^[a-f0-9]{40}$/, 'Provide the verified baseline SHA');

const directory = 'courses/c/lessons/';
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const fromBase = path => JSON.parse(execFileSync('git', ['show', base + ':' + path], {encoding:'utf8'}));
const manifestPath = 'courses/c/manifest.json';
const previousManifest = fromBase(manifestPath);
const currentManifest = read(manifestPath);
const oldIds = previousManifest.availableTopicIds;
const currentIds = currentManifest.availableTopicIds;
const previousIds = new Set(oldIds);
const addedIds = currentIds.filter(id => !previousIds.has(id));
assert.deepEqual(currentIds.filter(id => previousIds.has(id)), oldIds, 'Lost or reordered original C17 topic');
assert.equal(currentIds.at(-1), 'c.capstone-delivery', 'The original route still ends with delivery');
assert.equal(new Set(currentIds).size, currentIds.length);

const files = readdirSync(directory).filter(name => /\.(ru|en)\.json$/.test(name));
const expectedFiles = currentIds.flatMap(id => currentManifest.availableLocales.map(locale => id+'.'+locale+'.json'));
assert.deepEqual(files.sort(), expectedFiles.sort(), 'Both editions are required for every published topic');

const focusByLesson = new Map();
const authored = new Set();
const addressableAdditions = {
  'c.formatted-output': ['format-value-contrast', 'interpret-format-precision'],
  'c.arithmetic-and-conversions': ['division-conversion-contrast', 'choose-distinguishing-input'],
  'c.warnings-and-sanitizers': ['contract-vs-clean-build', 'diagnose-clean-build'],
};

function addField(value, label) {
  assert.ok(typeof value === 'string' && value.trim().length >= 16, label);
  assert.ok(!authored.has(value), label + ' repeats another teaching field');
  authored.add(value);
}

function restoredSection(current, previous, path) {
  assert.ok(current, path + ' lost section ' + previous.id);
  let next = 0;
  for (const paragraph of current.paragraphs) if (paragraph === previous.paragraphs[next]) next++;
  assert.equal(next, previous.paragraphs.length, path + ' lost or reordered an original explanation');
  return {...current, paragraphs:previous.paragraphs};
}

function unchangedPractice(current, previous, path) {
  const {lab,exercises,...originalFields} = current;
  const {lab:oldLab,exercises:oldExercises,...previousFields} = previous;
  assert.deepEqual(originalFields,previousFields,path + ' changed practice instructions, examples, or scoring');
  if (oldLab) assert.deepEqual(lab,oldLab,path + ' changed an accepted laboratory');
  if (oldExercises) {
    const retained = exercises?.filter(exercise => oldExercises.some(old => JSON.stringify(old) === JSON.stringify(exercise)));
    assert.deepEqual(retained,oldExercises,path + ' changed existing practice exercises');
  }
}

let retainedEditions = 0;
for (const file of files) {
  const filePath = directory + file;
  const {teaching,sections,practice,selfcheck,...current} = read(filePath);
  assert.ok(teaching, filePath);
  for (const value of [teaching.scene, teaching.predict.prompt, teaching.predict.answer, teaching.apply.prompt,
    teaching.apply.answer, teaching.practice.strategy, teaching.practice.diagnosis,
    teaching.syntax.explanation, teaching.syntax.mistake]) addField(value, filePath);
  assert.ok(current.terms.some(term => term.id === teaching.syntax.termId), filePath + ' unknown syntax term');
  assert.ok(teaching.syntax.form.trim() && teaching.syntax.example.trim(), filePath + ' syntax sample');
  assert.ok(teaching.focus.trim() && sections.find(section => section.code).code.source.includes(teaching.focus),
    filePath + ' fragment must be contiguous and present in the original example');
  if (focusByLesson.has(current.id)) assert.equal(teaching.focus, focusByLesson.get(current.id), filePath);
  else focusByLesson.set(current.id, teaching.focus);

  if (!previousIds.has(current.id)) continue;
  const {teaching:previousTeaching,sections:previousSections,practice:previousPractice,
    selfcheck:previousQuestions,...previous} = fromBase(filePath);
  assert.deepEqual(current,previous,filePath + ' changed original metadata or diagnostics');
  assert.deepEqual(selfcheck.slice(0,previousQuestions.length),previousQuestions,filePath + ' changed original self-check questions');
  const [allowedSection, allowedQuestion] = addressableAdditions[current.id] ?? [];
  const newQuestions = selfcheck.slice(previousQuestions.length);
  const additionalQuestions = allowedQuestion && !previousQuestions.some(question=>question.id===allowedQuestion)
    ? [allowedQuestion] : [];
  assert.deepEqual(newQuestions.map(question=>question.id),additionalQuestions,filePath + ' new question IDs');
  for (const question of newQuestions) {
    assert.equal(question.recall,allowedSection,filePath + ' question must point to its explanation');
    assert.equal(question.kind,'free',filePath + ' request an explanation for the new case');
    assert.ok(question.prompt.trim() && question.feedback.trim(),filePath + ' no prompt or feedback');
  }
  assert.equal(new Set(selfcheck.map(question=>question.id)).size,selfcheck.length,filePath + ' repeated question ID');
  const originalSectionIds = new Set(previousSections.map(section => section.id));
  const originalSections = sections.filter(section => originalSectionIds.has(section.id));
  assert.deepEqual(originalSections.map(section => section.id),previousSections.map(section => section.id),filePath + ' reordered explanations');
  if (allowedSection) assert.ok(sections.some(section=>section.id===allowedSection),filePath + ' missing new worked section');
  for (const section of sections.filter(section => !originalSectionIds.has(section.id))) {
    if (section.id===allowedSection) {
      assert.ok(section.paragraphs?.length>=2 && section.steps?.length>=2,filePath + ' explain both sides of the new example');
      assert.ok(section.code?.source && typeof section.code.output==='string',filePath + ' missing executable example');
    } else {
      assert.equal(section.id,'execution-reasoning',filePath + ' unexpected additional section');
      assert.ok(section.paragraphs?.length>=4,filePath + ' additional section needs developed explanations');
      assert.equal(section.code,undefined,filePath + ' changed the original executed sections');
    }
  }
  assert.deepEqual(originalSections.map((section,index) => restoredSection(section,previousSections[index],filePath)),previousSections,
    filePath + ' changed an original explanation or executable example');
  unchangedPractice(practice,previousPractice,filePath);
  if (previousTeaching) {
    const {application,...originalSyntax} = teaching.syntax;
    const {application:previousApplication,...previousSyntax} = previousTeaching.syntax;
    assert.deepEqual({...teaching,syntax:originalSyntax},{...previousTeaching,syntax:previousSyntax},filePath + ' changed accepted teaching');
    if (previousApplication !== undefined) assert.equal(application,previousApplication,filePath + ' changed accepted syntax use');
  }
  retainedEditions++;
}

assert.equal(focusByLesson.size, currentIds.length);
assert.equal(retainedEditions, oldIds.length * previousManifest.availableLocales.length);
console.log(JSON.stringify({status:'PASS',courses:1,lessons:currentIds.length,editions:files.length,retainedEditions,addedIds,distinctTeachingFields:authored.size,base}));
