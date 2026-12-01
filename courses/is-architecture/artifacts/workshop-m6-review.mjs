import assert from 'node:assert/strict';
import {realpathSync, readFileSync, statSync} from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';

const registry = JSON.parse(readFileSync(new URL('./workshop-traceability.json', import.meta.url), 'utf8'));
const evidence = JSON.parse(readFileSync(new URL('./workshop-defense-evidence.json', import.meta.url), 'utf8'));
const courseRoot = realpathSync(new URL('../', import.meta.url));
const observedKinds = new Set(['model-walkthrough', 'node-in-memory', 'sqlite-in-memory']);

function verificationIndex(trace) {
  const checks = new Map();
  for (const run of trace.verification) {
    for (const id of run.ids) {
      assert.ok(!checks.has(id), 'Verification ID repeated: ' + id);
      checks.set(id, run);
    }
  }
  return checks;
}

function reviewClaims(trace, packageIndex) {
  const checks = verificationIndex(trace);
  const requirements = Object.keys(trace.requirements);
  assert.deepEqual([packageIndex.projectId, packageIndex.slice], [trace.projectId, trace.slice]);
  assert.deepEqual(packageIndex.claims.map(row => row.requirement).sort(), requirements.sort());
  for (const row of packageIndex.claims) {
    const requirement = trace.requirements[row.requirement];
    assert.ok(requirement.artifacts.includes(row.artifact), 'Artifact outside requirement: ' + row.artifact);
    assert.ok(requirement.checks.includes(row.check), 'Check outside requirement: ' + row.check);
    assert.ok(observedKinds.has(row.kind), 'Claim outside observed evidence levels: ' + row.kind);
    assert.equal(checks.get(row.check)?.kind, row.kind, 'Evidence level changed for ' + row.check);
  }
}

function existingCourseFile(relative) {
  const file = realpathSync(fileURLToPath(new URL(relative, import.meta.url)));
  const position = path.relative(courseRoot, file);
  assert.ok(position && !position.startsWith('..' + path.sep) && position !== '..' && !path.isAbsolute(position),
    'Artifact outside the course');
  assert.ok(statSync(file).isFile(), 'Expected a course file');
  return file;
}

function reviewPlannedChecks(trace, packageIndex) {
  const checks = verificationIndex(trace);
  const ids = new Set();
  for (const item of packageIndex.plannedChecks) {
    assert.match(item.id, /^PLAN-[A-Z]+$/);
    assert.ok(!ids.has(item.id) && !checks.has(item.id), 'Repeated planned check: ' + item.id);
    ids.add(item.id);
    assert.equal(item.status, 'planned', 'Planned check cannot supply a result');
    assert.deepEqual(Object.keys(item).sort(), ['id','requirements','status'], 'Unexpected fields in planned check');
    assert.ok(item.requirements.length && item.requirements.every(id => Object.hasOwn(trace.requirements, id)),
      'Unknown requirement in future check: ' + item.id);
  }
  for (const required of ['PLAN-HTTP','PLAN-POSTGRESQL','PLAN-PERFORMANCE','PLAN-PROVIDER','PLAN-RELEASE']) {
    assert.ok(ids.has(required), 'Missing future check: ' + required);
  }
}

test('P1 · each requirement has one traceable example claim', () => {
  assert.equal(evidence.schemaVersion, 1);
  assert.match(evidence.baselineRevision, /^[0-9a-f]{40}$/);
  reviewClaims(registry, evidence);
});

test('P2 · registered artifacts, paired journals and local runners exist within the course', () => {
  for (const artifact of Object.values(registry.artifacts)) {
    if (artifact.source) existingCourseFile(artifact.source);
    else for (const locale of ['ru','en']) existingCourseFile(artifact[locale]);
  }
  for (const run of registry.verification) {
    for (const locale of ['ru','en']) existingCourseFile(run.journal[locale]);
    if (run.kind !== 'model-walkthrough') existingCourseFile(run.runner);
  }
});

test('P3 · HTTP, PostgreSQL, measurements, provider and release remain separate plans', () => {
  reviewPlannedChecks(registry, evidence);
});

test('P4 · review rejects a borrowed check, a changed evidence level and an invented result', () => {
  const altered = structuredClone(evidence);
  const versionClaim = altered.claims.find(claim => claim.requirement === 'R6');
  versionClaim.check = 'I1';
  assert.throws(() => reviewClaims(registry, altered), /Check outside requirement/);
  versionClaim.check = 'D4';
  versionClaim.kind = 'node-in-memory';
  assert.throws(() => reviewClaims(registry, altered), /Evidence level changed/);
  altered.plannedChecks[0].status = 'passed';
  assert.throws(() => reviewPlannedChecks(registry, altered), /Planned check cannot supply a result/);
  altered.plannedChecks[0].status = 'planned';
  altered.plannedChecks[0].result = 'passed';
  assert.throws(() => reviewPlannedChecks(registry, altered), /Unexpected fields in planned check/);
});
