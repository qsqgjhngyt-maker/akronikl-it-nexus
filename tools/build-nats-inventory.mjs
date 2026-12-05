import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url);
const target = new URL('docs/ru/03-content/nats/content-inventory.json', root);
const baselineCommit = '80506a7324547b6b3187c15b3591df0e99595015';
const [mode, ref, extra] = process.argv.slice(2);
assert.ok(!extra && (mode === '--ref' ? Boolean(ref) : !ref && (mode === undefined || mode === '--check')),
  'Использование: node tools/build-nats-inventory.mjs [--check | --ref <commit>]');

const locales = ['ru', 'en'];
const activeCourses = new Set(['cpp', 'c', 'python', 'onec', '1c-enterprise']);
const engineeringCourses = new Set(['is-architecture', 'is-design-methods', 'se-foundations', 'se-tools', 'git-collaboration']);
const onecCourses = new Set(['onec', '1c-enterprise']);
const firstPartyContent = ['courses', 'akronikl', 'content', 'course-final', 'cpp-v7.js', 'curriculum.json',
  'registry.json', 'LEARNING_AND_KNOWLEDGE_ASSIMILATION_STANDARD.md'];
const curriculumRegistries = ['core/academy-gold-catalog.js', 'core/clarity-course-registry.mjs',
  'core/engineering-preview-access.mjs', 'akronikl/brain/learner-catalog.mjs'];
const legacyClarityCourses = new Set(['cpp', ...onecCourses]);
const inventoryDirectories = new Set(['lessons', 'authoring', 'gold', 'data', 'academy-library', 'academy-work']);
const inventoryFilenames = new Set(['catalog.json', 'languages.json', 'curriculum.json', 'exercise-workspace.json',
  'onec-exercise-workspace.json', 'diagrams.json', 'guide-index.ru.json', 'guide-index.en.json', 'work.ru.json',
  'work.en.json']);

function git(args, options = {}) {
  return execFileSync('git', ['--no-replace-objects', ...args],
    { cwd: fileURLToPath(root), maxBuffer: 128 * 1024 * 1024, ...options });
}

const sourceCommit = git(['rev-parse', '--verify', '--end-of-options', (ref ?? baselineCommit) + '^{commit}'],
  { encoding: 'utf8' }).trim();

function listBlobs(...scope) {
  const tree = git(['ls-tree', '-r', '-z', '--full-tree', sourceCommit, '--', ...scope], { encoding: 'utf8' });
  const blobs = new Map();
  for (const entry of tree.split('\0').filter(Boolean)) {
    const separator = entry.indexOf('\t');
    const [, type, oid] = entry.slice(0, separator).split(' ');
    if (type === 'blob') blobs.set(entry.slice(separator + 1), oid);
  }
  return blobs;
}

function readsContent(path) {
  if (curriculumRegistries.includes(path)) return true;
  if (path.startsWith('akronikl/knowledge/core-index.')) return true;
  if (!path.startsWith('courses/') || !/\.(?:json|md)$/.test(path)) return false;
  const components = path.split('/');
  return inventoryFilenames.has(components.at(-1)) ||
    components.slice(1, -1).some(directory => inventoryDirectories.has(directory));
}

function loadBlobs(entries) {
  const requested = [...new Set([...entries].filter(([path]) => readsContent(path)).map(([, oid]) => oid))];
  const response = git(['cat-file', '--batch'], { input: requested.join('\n') + '\n' });
  const blobs = new Map();
  let offset = 0;
  for (const oid of requested) {
    const headerEnd = response.indexOf(10, offset);
    assert.ok(headerEnd >= offset, `Заголовок blob ${oid}`);
    const [actualOid, type, length] = response.toString('ascii', offset, headerEnd).split(' ');
    const size = Number(length);
    assert.ok(actualOid === oid && type === 'blob' && Number.isSafeInteger(size) && size >= 0, `Blob ${oid}`);
    const end = headerEnd + 1 + size;
    assert.equal(response[end], 10, `Граница blob ${oid}`);
    blobs.set(oid, response.subarray(headerEnd + 1, end));
    offset = end + 1;
  }
  assert.equal(offset, response.length, 'Лишние данные после списка Git blob');
  return blobs;
}

const scope = listBlobs(...firstPartyContent, ...curriculumRegistries);
const blobs = loadBlobs(scope);
const exists = path => scope.has(path);
const paths = [...scope.keys()]
  .filter(path => firstPartyContent.some(prefix => path === prefix || path.startsWith(prefix + '/'))).sort();
function bytes(path) {
  const content = blobs.get(scope.get(path));
  assert.ok(content, `Файл для содержательного чтения недоступен: ${path} (${sourceCommit})`);
  return content;
}

const readRegistry = path => import('data:text/javascript;base64,' + bytes(path).toString('base64'));
const [{ goldLessonPath }, { CLARITY_COURSES }, { engineeringPreviewModules }, { LESSON_METADATA }] =
  await Promise.all(curriculumRegistries.map(readRegistry));
const jsonCache = new Map();
const read = path => {
  if (!jsonCache.has(path)) jsonCache.set(path, JSON.parse(bytes(path).toString('utf8')));
  return jsonCache.get(path);
};
const optionalJson = path => exists(path) ? read(path) : {};
const byLocale = callback => Object.fromEntries(locales.map(locale => [locale, callback(locale)]));

const catalog = read('courses/catalog.json');
const languages = read('courses/programming/languages.json');
const cppBaseline = byLocale(locale => new Set(
  read(`courses/cpp/data/lessons.${locale}.json`).lessons.map(lesson => lesson.id)));
const cppLabIndices = [
  'courses/cpp/data/gold-laboratories.json',
  'courses/cpp/data/gold-laboratories-m6.json',
].map(path => ({ path, ids: read(path).lessons }));
const cppKnowledge = byLocale(locale => new Set(
  read(`akronikl/knowledge/core-index.${locale}.json`).records.map(record => record.lessonId)));
const onecGuide = byLocale(locale => new Set(
  read(`courses/onec-education/guide-index.${locale}.json`).courses.flatMap(course =>
    course.lessons.map(lesson => lesson.topicId))));

function resource(kind, path, key) {
  if (exists(path)) return key === undefined ? { kind, path } : { kind, path, key };
  return { kind, path, missing: true };
}

function sourceDigest(path) {
  return createHash('sha256').update(bytes(path)).digest('hex');
}

function loadModules(id, curriculum) {
  const entries = id === 'cpp' ? curriculum.sections : curriculum.modules;
  return entries.map(module => {
    const moduleId = module.id ?? module.moduleId;
    const topics = id === 'cpp'
      ? module.lessonIds.map(id => curriculum.lessons.find(lesson => lesson.id === id))
      : module.topics;
    return { id: moduleId, prerequisites: module.prerequisites ?? [], required: topics };
  });
}

function present(value) {
  return typeof value === 'string' ? value.trim().length > 0
    : value !== null && typeof value === 'object' && Object.keys(value).length > 0;
}

function edition(id, topic, locale) {
  const topicId = topic.id ?? topic.topicId;
  const folder = `courses/${id}`;
  const filename = `${topicId}.${locale}.json`;
  let resources;
  if (legacyClarityCourses.has(id)) {
    const config = CLARITY_COURSES[topicId];
    assert.equal(config?.courseId, id, `Отсутствует тема в реестре Clarity: ${topicId}`);
    const rendered = resource(config.pilot ? 'preserved-reference' : 'generated-lesson',
      `courses/${config.pilot ? 'cpp-clarity-r3' : 'clarity'}/lessons/${filename}`);
    resources = [rendered];
    if (id === 'cpp') {
      resources.push(resource('gold-authoring', goldLessonPath(topicId, locale)));
      if (cppBaseline[locale].has(topicId)) {
        resources.push(resource('legacy-container-entry', `courses/cpp/data/lessons.${locale}.json`, topicId));
      }
      const lab = cppLabIndices.find(index => Object.hasOwn(index.ids, topicId));
      if (lab) resources.push(resource('laboratory-index-entry', lab.path, topicId));
      if (cppKnowledge[locale].has(topicId)) {
        resources.push(resource('akronikl-knowledge-entry', `akronikl/knowledge/core-index.${locale}.json`, topicId));
      }
    } else {
      const courseSource = `${folder}/${topic.content[locale]}`;
      resources.push(resource('course-authoring', courseSource));
      const adaptation = `courses/clarity/authoring/${filename}`;
      if (!config.pilot || exists(adaptation)) resources.push(resource('clarity-authoring', adaptation));
      if (onecGuide[locale].has(topicId)) {
        resources.push(resource('generated-guide-entry', `courses/onec-education/guide-index.${locale}.json`, topicId));
      }
      const codePath = optionalJson(courseSource).codeFile;
      if (codePath) resources.push(resource('bsl-source', `courses/onec-education/${codePath}`));
    }
  } else if (engineeringCourses.has(id)) {
    const slug = topicId.slice(id.length + 1);
    resources = [
      resource('authored-lesson', `${folder}/lessons/${slug}.${locale}.md`),
      resource('generated-preview', `${folder}/preview/lessons/${slug}.${locale}.json`),
    ];
    const diagramIndex = `${folder}/preview/diagrams.json`;
    const diagramKey = `${slug}.${locale}`;
    for (const key of Object.keys(optionalJson(diagramIndex))) {
      if (key !== diagramKey && !key.startsWith(diagramKey + '.')) continue;
      for (const theme of ['day', 'night']) {
        resources.push(resource('preview-diagram', `${folder}/preview/diagrams/${key}.${theme}.svg`, key));
      }
    }
  } else {
    resources = [resource('lesson', `${folder}/lessons/${filename}`)];
    if (id === 'python') {
      const source = `${folder}/solutions/${topicId}.json`;
      if (exists(source)) resources.push(resource('solution', source));
    }
  }
  const rendered = resources.find(item =>
    ['generated-lesson', 'preserved-reference', 'generated-preview', 'lesson'].includes(item.kind));
  const data = rendered.missing ? {} : read(rendered.path);
  if (present(data)) {
    assert.equal(data.id ?? data.lessonId, topicId, `ID редакции ${rendered.path}`);
    assert.equal(data.locale, locale, `Язык редакции ${rendered.path}`);
  }
  return {
    resources,
    revision: data.contentRevision ?? data.sourceSha256 ?? null,
    sourceDigests: Object.fromEntries(resources
      .filter(item => !item.missing && ['generated-lesson', 'preserved-reference', 'gold-authoring',
        'course-authoring', 'clarity-authoring', 'authored-lesson', 'generated-preview', 'lesson'].includes(item.kind))
      .map(item => [item.path, sourceDigest(item.path)])),
    contentBlocks: {
      explanation: present(data.stages?.explanation ?? data.sections),
      selfcheck: present(data.stages?.selfcheck ?? data.selfcheck),
      practice: present(data.stages?.practice ?? data.practice ?? data.practices),
    },
  };
}

function courseRecord(card) {
  const id = card.id;
  const base = { id, title: card.title, catalogStatus: card.status, route: card.route };
  if (id === 'programming') {
    return { ...base, state: 'route-entry', languageTracksFile: 'courses/programming/languages.json' };
  }
  if (!activeCourses.has(id) && !engineeringCourses.has(id)) return { ...base, state: 'planned' };
  const curriculumPath = `courses/${id}/curriculum.json`;
  const libraryPath = `courses/academy-library/${id}.json`;
  const library = read(libraryPath);
  const courseState = activeCourses.has(id) ? 'catalog-course' : 'local-preview';
  const workPaths = byLocale(locale => id === 'python'
    ? `courses/python/work.${locale}.json`
    : `courses/academy-work/${id}.${locale}.json`);
  const work = byLocale(locale => optionalJson(workPaths[locale]));
  const exercisePath = id === 'c' ? 'courses/c/exercise-workspace.json'
    : id === 'cpp' ? 'courses/clarity/exercise-workspace.json'
      : onecCourses.has(id) ? 'courses/clarity/onec-exercise-workspace.json' : null;
  const exercises = exercisePath ? read(exercisePath) : {};
  const modules = loadModules(id, read(curriculumPath)).map(({ id: moduleId, prerequisites, required }) => ({
    id: moduleId,
    prerequisites,
    ...(courseState === 'local-preview' ? {
      documentSource: byLocale(locale => resource('module-document-authoring',
        `courses/${id}/documentation/${moduleId.split('.').at(-1)}.${locale}.json`)),
    } : {}),
    topics: required.map(topic => {
      const topicId = topic.id ?? topic.topicId;
      const links = library.topics[topicId];
      const bookOrVideoIds = [...links?.reading ?? [], ...links?.video ?? [],
        ...links?.videoFallback?.reading ?? []].map(entry => typeof entry === 'string' ? entry : entry.id);
      for (const source of bookOrVideoIds) {
        assert.ok(Object.hasOwn(library.sources, source), `Библиотека ${id}: ${topicId} → ${source}`);
      }
      return {
        id: topicId,
        curriculumStatus: topic.status ?? null,
        prerequisites: topic.prerequisites ?? [],
        editions: byLocale(locale => edition(id, topic, locale)),
        library: { reading: links?.reading?.length ?? 0, videos: links?.video?.length ?? 0,
          readingFallback: links?.videoFallback?.reading?.length ?? 0 },
        practice: {
          additionalWindows: exercises[topicId]?.length ?? 0,
          workEntries: byLocale(locale => Object.hasOwn(work[locale], topicId)),
        },
        akronikl: {
          learnerMetadata: Object.hasOwn(LESSON_METADATA, topicId),
          engineeringAuthoredContext: engineeringCourses.has(id),
        },
      };
    }),
  }));
  if (courseState === 'local-preview') {
    const expectedModules = modules.map(module => ({ id: module.id, topics: module.topics.map(topic => topic.id) }));
    assert.deepEqual(expectedModules, engineeringPreviewModules(id), `Превью и программа ${id}`);
  }
  return {
    ...base, state: courseState, curriculumPath, libraryPath,
    exercisePath,
    workPaths: byLocale(locale => exists(workPaths[locale]) ? workPaths[locale] : null),
    files: paths.filter(path => path.startsWith(`courses/${id}/`)),
    modules,
  };
}

const courses = catalog.courses.map(courseRecord);
const countedCourses = courses.filter(course => course.modules);
const topics = countedCourses.flatMap(course => course.modules.flatMap(module => module.topics));
assert.equal(new Set(topics.map(topic => topic.id)).size, topics.length, 'Повторяющийся ID темы');
const sharedPaths = paths.filter(path => !countedCourses.some(course => path.startsWith(`courses/${course.id}/`)));
const unlinkedPaths = [];
const addPath = (group, path) => (group[path.split('/').slice(0, 2).join('/')] ??= []).push(path);
const shared = {};
for (const path of sharedPaths) {
  if (path.startsWith('akronikl/vendor/')) unlinkedPaths.push(path);
  else addPath(shared, path);
}
const archiveFiles = listBlobs('releases', 'release');
const summary = {};
for (const course of courses) {
  const row = summary[course.state] ??= { catalogEntries: 0, modules: 0, topics: 0,
    languageEditions: 0, requiredPathsMissing: 0, missingContentBlocks: 0 };
  row.catalogEntries++;
  for (const module of course.modules ?? []) {
    row.modules++;
    row.requiredPathsMissing += Object.values(module.documentSource ?? {}).filter(resource => resource.missing).length;
    row.topics += module.topics.length;
    for (const topic of module.topics) {
      for (const edition of Object.values(topic.editions)) {
        row.languageEditions++;
        row.requiredPathsMissing += edition.resources.filter(resource => resource.missing).length;
        row.missingContentBlocks += Object.values(edition.contentBlocks).filter(value => !value).length;
      }
    }
  }
}

const inventory = {
  schemaVersion: 1,
  sourceCommit,
  catalog: { path: 'courses/catalog.json', declaredCount: catalog.count, actualCount: courses.length },
  summary,
  languageTracks: languages.tracks,
  shared,
  vendorFileCount: unlinkedPaths.length,
  archiveFileCount: archiveFiles.size,
  courses,
};
const serialized = Buffer.from(JSON.stringify(inventory, null, 2) + '\n');
if (mode === '--check') {
  assert.ok(readFileSync(target).equals(serialized), `Сохранённый реестр отличается от дерева ${sourceCommit}`);
} else if (mode === undefined) {
  writeFileSync(target, serialized);
}
if (mode === '--ref') {
  process.stdout.write(serialized);
} else {
  console.log(JSON.stringify({ source: sourceCommit, catalog: inventory.catalog, summary, uniqueTopics: topics.length }));
}
