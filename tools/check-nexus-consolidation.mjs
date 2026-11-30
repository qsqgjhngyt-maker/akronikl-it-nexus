import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { buildReferenceCourses } from './build-reference-courses.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const release = 'e354972c4fa4072c944ce4e7fa1abb7304c81cee';
const releaseTree = '2d3fb852f692b4c9bc511e0290823a709e705936';
const originalMain = '1b1994b044b276b712256e9533ddbc99c37ca441';
const releaseTag = 'nexus-10.24.9-academy.1';
const git = (...args) => execFileSync('git', ['-c', 'core.longpaths=true', ...args], { cwd:root, maxBuffer:16e6 });
const readGit = (...args) => git(...args).toString('utf8').trim();
const lines = raw => raw.toString('utf8').split('\0').filter(Boolean);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

const permittedProductPaths = new Set([
  'akronikl/knowledge/core-index.en.json',
  'akronikl/knowledge/core-index.ru.json',
  'akronikl/knowledge/manifest.json',
  'akronikl/ui/knowledge-loader.js',
  'core/academy-catalog.js',
  'core/academy-course-cards.js',
  'core/app.js',
  'core/learning-views.js',
  'core/reference-course-ui.mjs',
  'courses/catalog.json',
  'sandbox/code-studio.js',
  'sandbox/code-studio-presentation.js',
  'tools/academy-card-catalog.mjs',
  'tools/build-academy-gold-laboratories.mjs',
  'tools/build-reference-courses.mjs',
  'tools/build-ui1a-release.mjs',
  'tools/nexus-audit-guest.mjs',
]);
const isAuthoring = file => /^courses\/reference\/authoring\/[\w.-]+\.(ru|en)\.json$/.test(file);
const verificationPaths = new Set([
  '.github/workflows/academy-expansion-regression.yml',
  '.github/workflows/academy-gold-cpp-module-1.yml',
  '.github/workflows/academy-gold-cpp-module-2-preflight.yml',
  '.github/workflows/academy-gold-cpp-module-3-publication.yml',
  '.github/workflows/academy-ui-unification.yml',
  '.github/workflows/cp-next-01-c-course.yml',
  '.github/workflows/cpp-clarity-01.yml',
  '.github/workflows/nexus-main-consolidation.yml',
  '.github/workflows/onec-education-candidate.yml',
  'tests/academy-gold-module6-fixture.mjs',
  'tests/academy-course-work-browser.mjs',
  'tests/academy-lesson-library-browser.mjs',
  'tests/c-course-offline-browser-check.mjs',
  'tests/code-studio-foundation-check.mjs',
  'tests/code-studio-standalone-browser-check.mjs',
  'tests/content-publication-route.test.mjs',
  'tests/helpers/consolidation-route.mjs',
  'tests/helpers/open-clarity-workspace.mjs',
  'tests/multi-file-code-studio-check.mjs',
  'tests/onec-final-route-browser.mjs',
  'tests/onec-gold-parity-browser.mjs',
  'tests/onec-learning-context-browser.mjs',
  'tests/onec-platform-browser.mjs',
  'tests/onec-integration.test.mjs',
  'tests/platform-lazy-imports.test.mjs',
  'tests/python-foundation-brain.test.mjs',
  'tests/reference-courses-browser.mjs',
  'tests/reference-courses-review-browser.mjs',
  'tests/sandbox-structure-check.mjs',
  'tests/shared-presentation-check.mjs',
  'tests/startup-intro-contract.test.mjs',
  'tools/check-nexus-consolidation.mjs',
  'tools/check-onec-regression.mjs',
]);
const isHandoff = file => /^docs\/ru\/00-project\/(NEXUS_MAIN_CONSOLIDATION_02_RU|AKRONIKL_IT_NEXUS_MASTER_HANDOFF_2026-12-01_RU)\.md$/.test(file);

assert.equal(readGit('rev-parse',release+'^{tree}'),releaseTree);
const merge = readGit('rev-parse','HEAD');
const tree = readGit('rev-parse','HEAD^{tree}');
const head = process.env.NEXUS_CONSOLIDATION_HEAD;
const base = process.env.NEXUS_CONSOLIDATION_BASE;
assert.equal(Boolean(head),Boolean(base),'Для проверки PR нужны оба SHA');
if(head){
  assert.equal(base,originalMain,'База PR консолидации изменилась');
  assert.match(head,/^[0-9a-f]{40}$/);
  assert.deepEqual(readGit('show','-s','--format=%P',merge).split(' '),[base,head]);
  assert.equal(tree,readGit('rev-parse',head+'^{tree}'),'Тестовое слияние меняет дерево кандидата');
  assert.equal(readGit('rev-parse',releaseTag+'^{commit}'),release,'Тег опубликованного выпуска сдвинулся');
}
git('merge-base','--is-ancestor',release,head??merge);
assert.equal(readGit('rev-list','--count',originalMain+'..'+release),'42','История выпуска');
const changes = lines(git('diff','--no-renames','--name-only','-z',release,merge,'--'));
assert.equal(lines(git('diff','--no-renames','--name-only','--diff-filter=DT','-z',release,merge,'--')).length,0);
for(const file of changes){
  assert.ok(permittedProductPaths.has(file)||isAuthoring(file)||verificationPaths.has(file)||isHandoff(file),file+' вне области консолидации');
}
assert.equal(changes.filter(isAuthoring).length,194);
assert.equal(readGit('status','--porcelain=v1','--untracked-files=no'),'','Проверка требует чистое рабочее дерево');

const editions = await buildReferenceCourses(root,{check:true});
assert.equal(editions,302);
const lessonPaths = lines(git('ls-tree','-r','--name-only','-z',release,'--','courses/clarity/lessons','courses/cpp-clarity-r3/lessons'));
assert.equal(lessonPaths.length,302);
const laboratoryCatalogs = [
  'courses/cpp/data/gold-laboratories.json',
  'courses/cpp/data/gold-laboratories-m6.json',
].map(file=>{
  const sha256 = digest(git('show',merge+':'+file));
  assert.equal(sha256,digest(git('show',release+':'+file)),file+' отличается от принятого каталога');
  return {file,sha256};
});
const toolFiles = git('ls-tree','-r','-z','HEAD','--','tests','tools','.github/workflows');
const report = {
  status:'PASS',kind:'consolidation-verified',publicationAuthorized:false,
  release,releaseTree,base:base??originalMain,head:head??merge,merge:head?merge:null,tree,
  toolsSha256:digest(toolFiles),editions,laboratoryCatalogs,
  changedAuthoring:changes.filter(isAuthoring).length,changedPaths:changes,
};
if(process.env.NEXUS_CONSOLIDATION_EVIDENCE){
  const path = process.env.NEXUS_CONSOLIDATION_EVIDENCE;
  await writeFile(path,JSON.stringify(report,null,2)+'\n');
  assert.equal(JSON.parse(await readFile(path,'utf8')).tree,tree);
}
console.log(JSON.stringify(report));
