import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {brainLessonHash, brainRoute, createBrainSession} from '../akronikl/brain/bridge.mjs';
import {engineeringPreviewGraph, loadEngineeringBrainLesson} from '../akronikl/brain/engineering-preview.mjs';
import {classifyBrainIntent} from '../akronikl/brain/guidance-intents.mjs';
import {authoredHelp} from '../akronikl/experience/lesson-help.js';

const courseId = 'is-architecture';
const slugs = ['system-context', 'container-responsibilities', 'adr-evidence'];
const local = 'http://127.0.0.1:47777/offline.html?academyPreview=engineering';
const supported = ['ru', 'en'].flatMap(locale =>
  slugs.map(slug => 'courses/is-architecture/lessons/' + slug + '.' + locale + '.md'));
const topicId = index => courseId + '.' + slugs[index];
const firstStep = {
  ru: [/найдите инициатора/u, /от каждой внешней стрелки на C1/u, /с пустого хранилища/u],
  en: [/Name the initiator/u, /Trace each external arrow/u, /with an empty store/u],
};
const commands = {
  ru: ['Акроникл, подскажи первый шаг', 'Объясни материал', 'Следующая тема', 'Что почитать по теме?'],
  en: ['Give me a hint for the first step', 'Explain this material', 'Next topic', 'What should I read about this topic?'],
};

test('Akronikl guides a guest through all three evidenced engineering lessons without reading private data', async t => {
  const previousFetch = globalThis.fetch;
  const previousLocation = globalThis.location;
  t.after(() => {
    globalThis.fetch = previousFetch;
    if (previousLocation) globalThis.location = previousLocation;
    else delete globalThis.location;
  });
  globalThis.location = new URL(local);
  const requested = [];
  const stale = new Set();
  const library = 'courses/academy-library/is-architecture.json';
  globalThis.fetch = async (url, options) => {
    assert.equal(url.protocol, 'file:');
    const path = [...supported, library].find(candidate => url.pathname.endsWith('/' + candidate));
    assert.ok(path, url.pathname);
    assert.equal(options.credentials, 'omit');
    if (path !== library) assert.equal(options.redirect, 'error');
    requested.push(path);
    const bytes = await readFile(url);
    return new Response(stale.has(path) ? Buffer.concat([bytes, Buffer.from('\n')]) : bytes);
  };

  let active, locale;
  const memory = {snapshot: () => assert.fail('The local preview does not read memory')};
  const brain = createBrainSession({
    readRoute: () => ({courseId, lessonId: active, sectionId: 'practice', copy: 'unrelated-copy'}),
    readCourseLocale: () => locale,
    readIdentity: () => null,
    isCurrent: () => true,
    memory,
  });
  const ask = command => brain.answer(classifyBrainIntent(command), {locale, allowProgress: true});
  for (locale of ['ru', 'en']) {
    const [hint, explain, next, reading] = commands[locale];
    const graph = engineeringPreviewGraph(locale);
    assert.deepEqual(graph.topics.map(topic => topic.id), slugs.map((_, index) => topicId(index)));
    for (const [index, topic] of graph.topics.entries()) {
      active = topic.id;
      const bytes = await readFile(new URL('../' + topic.sourcePath, import.meta.url));
      const revision = 'sha256-' + createHash('sha256').update(bytes).digest('hex');
      const answer = await ask(hint);
      assert.deepEqual([answer.personal, answer.goal], [false, null]);
      assert.match(answer.text, firstStep[locale][index]);
      assert.match(answer.text, locale === 'en' ? /teaching model/u : /учебную модель/u);
      const [source] = answer.sources;
      assert.equal(source.revision, revision);
      assert.equal(source.sourcePath, topic.sourcePath);
      assert.equal(source.fragment, 'L' + [48, 60, 71][index]);
      assert.deepEqual(source.target, {
        kind: 'brain-lesson', courseId, topicId: active, locale,
        stage: index === 2 ? 'practice' : 'selfcheck',
        reference: false, copy: null, section: null, focus: null, at: null,
      });
      assert.equal(brainLessonHash(source.target), source.hash);
      const context = {course: courseId, lesson: active, locale, stage: 'practice'};
      const article = await loadEngineeringBrainLesson(context);
      assert.equal(authoredHelp(article.record, context, locale).help[0].text, source.text);
      const explanation = await ask(explain);
      assert.equal(explanation.sources[0].target.stage, 'explanation');
      assert.equal(explanation.sources[0].revision, revision);
      assert.notEqual(explanation.sources[0].text, source.text);

      const recommendation = await ask(next);
      if (index < 2) {
        assert.equal(recommendation.next.target.topicId, topicId(index + 1));
        assert.equal(recommendation.sources[0].sourcePath, graph.topics[index + 1].sourcePath);
        assert.equal(recommendation.sources[0].revision, graph.topics[index + 1].revision);
        assert.equal(recommendation.next.target.locale, locale);
      } else {
        assert.equal(recommendation.next, null);
        assert.match(recommendation.text, locale === 'en' ? /last topic in the module/u : /последняя тема модуля/u);
      }
      const resources = await ask(reading);
      assert.ok(resources.materials.length > 0, topic.id);
      assert.ok(resources.materials.every(item => item.url.startsWith('https://') && item.benefit));
    }
  }

  locale = 'ru';
  active = topicId(0);
  stale.add(supported[1]);
  const staleNext = await ask(commands.ru[2]);
  assert.deepEqual(staleNext.sources, []);
  assert.equal(staleNext.next, null);
  stale.add(supported[0]);
  const staleCurrent = await ask(commands.ru[0]);
  assert.deepEqual(staleCurrent.sources, []);
  const requestsBeforeGate = requested.length;
  for (const page of ['https://nexus.example/?academyPreview=engineering', 'http://127.0.0.1:47777/offline.html']) {
    globalThis.location = new URL(page);
    assert.equal(brainRoute({courseId, lessonId: active}, locale), null);
    assert.equal(await ask(commands.ru[0]), null);
  }
  globalThis.location = new URL(local);
  active = 'is-architecture.architectural-styles';
  assert.equal(await ask(commands.ru[0]), null);
  assert.equal(requested.length, requestsBeforeGate);
});
