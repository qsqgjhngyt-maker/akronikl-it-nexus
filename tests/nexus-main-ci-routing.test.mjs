import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const workflow = name => readFileSync(new URL('../.github/workflows/' + name, import.meta.url), 'utf8')
  .replaceAll('\r\n', '\n');

const historical = [
  'academy-gold-cpp-module-1.yml',
  'academy-gold-cpp-module-2-preflight.yml',
  'academy-gold-cpp-module-3-publication.yml',
  'academy-gold-cpp-m4-acceptance.yml',
  'academy-gold-cpp-m5-acceptance.yml',
  'academy-gold-cpp-module-5-preflight.yml',
  'academy-gold-cpp-module-6-preflight.yml',
  'cpp-course-final.yml',
];

test('Исторические workflow закреплены за feature-ветками и совместимым раннером', () => {
  for (const name of historical) {
    const source = workflow(name);
    const branches = /^  push:\n    branches: \[([^\n]+)\]$/m.exec(source)?.[1].split(', ');
    assert.ok(branches?.length, name);
    assert.ok(branches.every(branch => branch.startsWith('feature/')), name);
    assert.ok(!source.includes('runs-on: ubuntu-latest'), name);
    if (source.includes('  pull_request:')) {
      assert.ok(source.includes("contains(fromJSON('" + JSON.stringify(branches) + "'), github.head_ref || github.ref_name)"), name);
    }
  }
});

test('Проверка main и PR использует реальные контракты и браузерные сценарии на ubuntu-24.04', () => {
  const current = workflow('nexus-main-consolidation.yml');
  for (const event of ['push', 'pull_request']) {
    assert.ok(current.includes('  ' + event + ":\n    branches: [main]\n    paths-ignore: ['**/*.md']"));
  }
  assert.match(current, /    needs: scope/);
  assert.match(current, /node tools\/check-nexus-consolidation\.mjs/);
  assert.match(current, /node --test tests\/course-final-automatic\.test\.mjs .* tests\/course-final-client\.test\.mjs/);
  assert.match(current, /suite: \[academy, runtime, b3, b4, b5, b6\]/);
  assert.match(current, /node tests\/c-course-offline-browser-check\.mjs/);
  assert.match(current, /runs-on: ubuntu-24\.04/);
  assert.match(current, /permissions:\n  contents: read/);
  assert.doesNotMatch(current, /continue-on-error|actions\/deploy-pages|gh release|wrangler deploy/);
  const intro = workflow('startup-intro-refresh.yml');
  assert.match(intro, /push:\n    branches: \[[^\n]+, main,/);
  assert.match(intro, /pull_request:\n    branches: \[main\]/);
  assert.match(intro, /runs-on: ubuntu-24\.04/);
  assert.match(intro, /node tests\/startup-intro-launch-browser-check\.mjs --refresh-only --entry-autoplay/);
});

test('Исторический CPP-CLARITY переключается на актуальную регрессию по проверенной базе и сохраняет Qt', () => {
  const clarity = workflow('cpp-clarity-01.yml');
  assert.match(clarity, /\[\[ "\$NEXUS_SOURCE_BRANCH" == 'feature\/nexus-corrective-01-20261201' \]\]/);
  assert.match(clarity, /git merge-base --is-ancestor cbb0a50ce9da33877023c39297f1399b774b97eb "\$NEXUS_CONSOLIDATION_BASE"/);
  assert.match(clarity, /test "\$\(git show -s --format=%P HEAD\)" = "\$NEXUS_CONSOLIDATION_BASE \$NEXUS_CONSOLIDATION_HEAD"/);
  assert.match(clarity, /test -n "\$\(git diff --name-only "\$NEXUS_CONSOLIDATION_BASE" HEAD -- core\/learning-views\.js\)"/);
  assert.equal([...clarity.matchAll(/':\(exclude,literal\)([^']+)'/g)].length,12);
  assert.doesNotMatch(clarity,/':\(exclude,literal\)(?:courses|pwa|server-access)\//);
  assert.match(clarity, /git diff --exit-code "\$NEXUS_CONSOLIDATION_BASE" HEAD -- \.github\/workflows\/nexus-main-consolidation\.yml/);
  assert.match(clarity, /CURRENT_MAIN_REGRESSION[\s\S]+node tools\/classify-cpp-clarity-ci\.mjs --output ci-profile\.json/);
  const qt = clarity.slice(clarity.indexOf('\n  events-qt:'),clarity.indexOf('\n  module_basic:'));
  assert.doesNotMatch(qt,/profile != 'CONSOLIDATION'/);
  assert.match(qt,/node tests\/cpp-clarity-b6-qt-browser\.mjs/);
});
