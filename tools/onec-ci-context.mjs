import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const firstCurrentMain = 'cbb0a50ce9da33877023c39297f1399b774b97eb';
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 8e6 }).trim();
const sha = /^[0-9a-f]{40}$/;

function isAncestor(ancestor, descendant) {
  const result = spawnSync('git', ['merge-base', '--is-ancestor', ancestor, descendant], { cwd: root });
  if (result.error) throw result.error;
  assert.ok(result.status === 0 || result.status === 1, String(result.stderr));
  return result.status === 0;
}

export function onecCIContext() {
  const { NEXUS_SOURCE_BRANCH: branch, NEXUS_CONSOLIDATION_BASE: base, NEXUS_CONSOLIDATION_HEAD: head } = process.env;
  if (!base && !head && branch !== 'feature/nexus-main-consolidation-02-20261201') return { mode: 'historical' };
  assert.ok(sha.test(base ?? '') && sha.test(head ?? ''), 'Нужны точные base и head для проверки 1С');
  if (branch === 'feature/nexus-main-consolidation-02-20261201') return { mode: 'consolidation', base, head };
  if (!isAncestor(firstCurrentMain, base)) return { mode: 'historical' };

  const checkout = git('rev-parse', 'HEAD');
  if (checkout === head) {
    assert.ok(isAncestor(base, head), 'Локальная проверка должна включать актуальную базу 1С');
  } else {
    const parents = git('show', '-s', '--format=%P', checkout).split(' ');
    assert.deepEqual(parents, [base, head], 'Проверяется фактическое пробное слияние 1С');
  }
  return { mode: 'current', base, head, checkout };
}

const protectedPaths = [
  'server-access', 'cloudflare', 'sync', 'project-studio', 'pwa', 'runtime-packs', 'entry-assets',
  'release', 'releases', 'release-candidate.json', 'version.json', 'service-worker.js',
  'core/storage.js', 'core/account-storage.js', 'core/cpp-clarity-r3-state.mjs',
  'core/cpp-clarity-r3-session.mjs', 'courses/onec-education/studio-profile.mjs',
  'courses/onec-education/studio-store.mjs', 'courses/onec-education/model.mjs',
  'tools/classify-cpp-clarity-ci.mjs', 'tools/check-cpp-clarity-basic-policy.json',
  'docs/ru/03-content/onec/review-0305/CI_ROUTING_SCOPE.json',
];

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const context = onecCIContext();
  assert.equal(context.mode, 'current');
  const changes = git('diff', '--name-only', '--no-renames', '-z', context.base, context.checkout, '--', ...protectedPaths);
  assert.equal(changes, '', 'Изменились защищённые пути 1С: ' + changes.replaceAll('\0', ', '));
  console.log(JSON.stringify({ status: 'PASS', ...context, protectedPaths, releaseEligible: false }));
}
