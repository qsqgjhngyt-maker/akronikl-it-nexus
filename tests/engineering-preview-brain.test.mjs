import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {brainLessonHash, brainRoute, createBrainSession} from '../akronikl/brain/bridge.mjs';
import {engineeringPreviewGraph, loadEngineeringBrainLesson} from '../akronikl/brain/engineering-preview.mjs';
import {classifyBrainIntent} from '../akronikl/brain/guidance-intents.mjs';
import {authoredHelp} from '../akronikl/experience/lesson-help.js';

const courseId = 'is-architecture';
const local = 'http://127.0.0.1:47777/offline.html?academyPreview=engineering';
const curriculumPath = 'courses/is-architecture/curriculum.json';
const {modules} = JSON.parse(await readFile(new URL('../' + curriculumPath, import.meta.url), 'utf8'));
const topics = modules.flatMap(module => module.topics.map(topic => ({...topic, moduleId: module.id})));
const slugs = topics.map(topic => topic.id.slice(courseId.length + 1));
const supported = ['ru', 'en'].flatMap(locale =>
  slugs.map(slug => 'courses/is-architecture/lessons/' + slug + '.' + locale + '.md'));
const topicId = index => topics[index].id;
const labHints = new Set(['adr-evidence', 'structure-verification', 'atomic-updates',
  'reliability-observability', 'architecture-defense']);
const firstStep = {
  ru: [/Выпишите четыре типа элементов/u, /от каждой внешней стрелки на C1/u, /с пустого хранилища/u,
    /кто независимо меняет/u, /владельца долгоживущего правила/u, /с обычного поиска/u,
    /форму сообщения, правила операции/u, /пару для поиска результата/u, /Выпишите для каждого шага/u,
    /связь в обе стороны/u, /по записи, которую они меняют/u, /D1 с пустых таблиц/u,
    /входит ли попытка в выбранную группу/u, /действие, роль, объект/u, /столбцы «допущена»/u,
    /с вопроса и выберите представление/u, /какое окружение наблюдали/u, /одно состояние до действия/u],
  en: [/List four kinds of elements/u, /Trace each external arrow/u, /with an empty store/u,
    /deploy a part independently/u, /owner of the durable rule/u, /Start with lookup/u,
    /message shape, operation rules and store state/u, /pair used to find a result/u, /For each step, note who sees it/u,
    /relationship in both directions/u, /by the row they update/u, /D1 with empty request and dispatch tables/u,
    /whether it met the threshold/u, /action, role, object and response fields/u, /three columns for eligibility/u,
    /the question and select a view/u, /observed environment/u, /one starting state and one observable outcome/u],
};
const commands = {
  ru: ['Акроникл, подскажи первый шаг', 'Объясни материал', 'Следующая тема', 'Что почитать по теме?',
    'Почему не работает?', 'Покажи похожий пример', 'Что мне повторить?'],
  en: ['Give me a hint for the first step', 'Explain this material', 'Next topic', 'What should I read about this topic?',
    "Why doesn't this work?", 'Show me a similar example', 'What should I review?'],
};

test('Akronikl follows the canonical route across 18 engineering lessons in both languages as a guest', async t => {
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
    const path = [...supported, curriculumPath, library].find(candidate => url.pathname.endsWith('/' + candidate));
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
  assert.deepEqual(modules.map(module => module.topics.length), [3, 3, 3, 3, 3, 3]);
  for (locale of ['ru', 'en']) {
    const [hint, explain, next, reading, diagnostic, similar, repeat] = commands[locale];
    const graph = await engineeringPreviewGraph(locale);
    assert.deepEqual(graph.topics.map(({id, moduleId, title, prerequisites}) => ({id, moduleId, title, prerequisites})),
      topics.map(({id, moduleId, title, prerequisites}) => ({id, moduleId, title: title[locale], prerequisites})));
    for (const [index, topic] of graph.topics.entries()) {
      active = topic.id;
      const bytes = await readFile(new URL('../' + topic.sourcePath, import.meta.url));
      const revision = 'sha256-' + createHash('sha256').update(bytes).digest('hex');
      const answer = await ask(hint);
      assert.deepEqual([answer.personal, answer.goal], [false, null]);
      assert.match(answer.text, firstStep[locale][index], topic.id);
      assert.match(answer.text, locale === 'en' ? /teaching model/u : /учебную модель/u);
      const [source] = answer.sources;
      assert.equal(source.revision, revision);
      assert.equal(source.sourcePath, topic.sourcePath);
      const lines = bytes.toString('utf8').split(/\r?\n/u);
      const hintLine = Number(/^L(\d+)$/u.exec(source.fragment)?.[1]);
      assert.ok(lines[hintLine - 1].replace(/\x60|\*\*/gu, '').startsWith(source.text), topic.id);
      assert.deepEqual(source.target, {
        kind: 'brain-lesson', courseId, topicId: active, locale,
        stage: labHints.has(slugs[index]) ? 'practice' : 'selfcheck',
        reference: false, copy: null, section: null, focus: null, at: null,
      });
      const previewLink = new URLSearchParams(brainLessonHash(source.target).slice(1));
      assert.equal(previewLink.get('academyPreview'), 'engineering');
      assert.equal(previewLink.get('lesson'), active);
      assert.equal(previewLink.get('stage'), source.target.stage);
      assert.equal(previewLink.has('locale'), false);
      const context = {course: courseId, lesson: active, locale, stage: 'practice'};
      const article = await loadEngineeringBrainLesson(context);
      assert.equal(article.record.title, topic.title);
      assert.ok(article.record.goal.length > 20);
      assert.equal(authoredHelp(article.record, context, locale).help[0].text, source.text);
      const explanation = await ask(explain);
      assert.equal(explanation.sources[0].target.stage, 'explanation');
      assert.equal(explanation.sources[0].revision, revision);
      assert.notEqual(explanation.sources[0].text, source.text);
      for (const command of [diagnostic, similar]) {
        const response = await ask(command);
        const evidence = response.sources[0];
        assert.equal(evidence.target.topicId, active);
        assert.equal(evidence.target.locale, locale);
        assert.equal(evidence.revision, revision);
        assert.notEqual(evidence.text, explanation.sources[0].text);
        assert.notEqual(evidence.text, source.text);
      }
      const previous = await ask(repeat);
      assert.equal(previous.next.target.topicId, topic.prerequisites[0] ?? active);

      const recommendation = await ask(next);
      if (index < topics.length - 1) {
        assert.equal(recommendation.next.target.topicId, topicId(index + 1));
        assert.equal(recommendation.sources[0].sourcePath, graph.topics[index + 1].sourcePath);
        assert.equal(recommendation.sources[0].revision, graph.topics[index + 1].revision);
        assert.equal(recommendation.next.target.locale, locale);
      } else {
        assert.equal(recommendation.next, null);
        assert.match(recommendation.text, locale === 'en' ? /last topic in the course/u : /последняя тема курса/u);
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
  active = 'is-architecture.unpublished-topic';
  assert.equal(await ask(commands.ru[0]), null);
  assert.equal(requested.length, requestsBeforeGate);
});
