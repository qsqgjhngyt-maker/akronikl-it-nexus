import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';

const limitMs = 200;
const targetPercent = 90;
const retryMinutes = [0, 5, 15];
const alertAgeMinutes = 20;
const providerSchema = JSON.parse(readFileSync(new URL('./workshop-interface.openapi.json', import.meta.url), 'utf8'))
  .components.schemas.ProviderPayload;

function registrationSli(observations) {
  const eligible = observations.filter(row => row.eligible);
  const good = eligible.filter(row => row.numberReceived && row.readable && row.durationMs <= limitMs).length;
  const total = eligible.length;
  return {good, total, value:total ? good / total : null, meetsTarget:total ? good * 100 >= total * targetPercent : null};
}

function readRequest({role}, record, log) {
  // Роль даёт окружение сценария. Здесь проверяется только решение о доступе.
  const outcome = role !== 'COORDINATOR' ? 'denied' : record ? 'ok' : 'not-found';
  log.push({event:'request.read', outcome});
  if (outcome === 'denied') return {status:403, body:{code:'forbidden'}};
  if (outcome === 'not-found') return {status:404, body:{code:'not-found'}};
  const {number, equipmentCode, description} = record;
  return {status:200, body:{number, equipmentCode, description}};
}

function simulateDispatch(snapshot, outcomes) {
  const {job} = snapshot;
  assert.equal(job.status, 'PENDING');
  const attempts = [];
  let status = job.status;
  let action = 'retry-scheduled';
  for (const [index, outcome] of outcomes.slice(0, retryMinutes.length).entries()) {
    assert.ok(['rejected-before-acceptance', 'unknown', 'acknowledged'].includes(outcome));
    attempts.push({
      minute:job.committedAt + retryMinutes[index],
      payload:{requestNumber:job.requestNumber},
    });
    if (outcome === 'acknowledged') {
      status = 'ACCEPTED';
      action = 'done';
      break;
    }
    if (outcome === 'unknown') {
      action = 'reconcile';
      break;
    }
    if (attempts.length === retryMinutes.length) action = 'retry-limit';
  }
  return {...snapshot, job:{...job, status}, attempts, action};
}

function observeQueue(jobs, nowMinute) {
  if (jobs === null) return {state:'no-data', ageMinutes:null, alert:null};
  const pending = jobs.filter(job => job.status === 'PENDING');
  if (!pending.length) return {state:'empty', ageMinutes:null, alert:false};
  const ageMinutes = nowMinute - Math.min(...pending.map(job => job.committedAt));
  return {state:'observed', ageMinutes, alert:ageMinutes >= alertAgeMinutes};
}

function reconcileConfirmedReceipt(result, confirmed) {
  if (result.action !== 'reconcile' || !confirmed) return result;
  return {...result, job:{...result.job, status:'ACCEPTED'}, action:'done'};
}

const journey = [75, 100, 120, 150, 200, 201].map(durationMs =>
  ({eligible:true, numberReceived:true, readable:true, durationMs}));
const rejected = 'rejected-before-acceptance';
const saved = Object.freeze({number:'R-101', equipmentCode:'A-17', description:'учебный шум'});
const snapshot = Object.freeze({
  request:Object.freeze({...saved, status:'CLOSED', assignee:'tech-a', version:3}),
  job:Object.freeze({requestNumber:saved.number, status:'PENDING', committedAt:0}),
});
const coordinator = {role:'COORDINATOR'};

test('Q1 R8 · 200 ms counts, 201 ms misses and a non-eligible request is excluded', () => {
  const excluded = {eligible:false, numberReceived:false, readable:false, durationMs:250};
  assert.deepEqual(registrationSli([...journey, excluded]), {good:5, total:6, value:5 / 6, meetsTarget:false});
  assert.equal(registrationSli(journey.slice(0, 5)).meetsTarget, true);
  assert.equal(registrationSli([...Array(9).fill(journey[0]), journey.at(-1)]).meetsTarget, true);
});

test('Q2 R8 · a fast internal failure remains in the denominator and no-data is distinct', () => {
  const failure = {...journey[2], numberReceived:false, readable:false};
  const sample = journey.with(2, failure);
  assert.deepEqual(registrationSli(sample), {good:4, total:6, value:4 / 6, meetsTarget:false});
  assert.deepEqual(registrationSli([]), {good:0, total:0, value:null, meetsTarget:null});
});

test('Q3 R10 · the same record is readable only by the coordinator; the log is minimal', () => {
  const log = [];
  assert.deepEqual(readRequest({role:'EMPLOYEE'}, snapshot.request, log), {status:403, body:{code:'forbidden'}});
  assert.deepEqual(readRequest(coordinator, snapshot.request, log), {status:200, body:saved});
  assert.deepEqual(log, [{event:'request.read', outcome:'denied'}, {event:'request.read', outcome:'ok'}]);
});

test('Q4 R3 R4 R9 R10 · two explicit rejections then acknowledgement at minute 15', () => {
  const afterRejection = simulateDispatch(snapshot, [rejected]);
  assert.equal(afterRejection.job.status, 'PENDING');
  assert.deepEqual(readRequest(coordinator, afterRejection.request, []), {status:200, body:saved});
  const result = simulateDispatch(snapshot, [rejected, rejected, 'acknowledged']);
  assert.equal(result.job.status, 'ACCEPTED');
  assert.equal(result.action, 'done');
  assert.deepEqual(result.attempts.map(attempt => attempt.minute), [0, 5, 15]);
  assert.equal(providerSchema.additionalProperties, false);
  for (const {payload} of result.attempts) {
    assert.deepEqual(Object.keys(payload), providerSchema.required);
    assert.deepEqual(payload, {requestNumber:'R-101'});
  }
  assert.deepEqual(readRequest(coordinator, result.request, []), {status:200, body:saved});
  assert.deepEqual(result.request, {...saved, status:'CLOSED', assignee:'tech-a', version:3});
});

test('Q5 R9 R10 · the cap leaves the job pending and the age crosses the threshold', () => {
  const result = simulateDispatch(snapshot, [rejected, rejected, rejected, 'acknowledged']);
  assert.equal(result.attempts.length, 3);
  assert.equal(result.action, 'retry-limit');
  assert.equal(result.job.status, 'PENDING');
  assert.equal(observeQueue([result.job], 19).alert, false);
  const younger = {...result.job, committedAt:5};
  assert.deepEqual(observeQueue([younger, result.job], 20), {state:'observed', ageMinutes:20, alert:true});
  assert.deepEqual(observeQueue([{...result.job, status:'ACCEPTED'}, younger], 20),
    {state:'observed', ageMinutes:15, alert:false});
  assert.deepEqual(observeQueue([], 20), {state:'empty', ageMinutes:null, alert:false});
  assert.deepEqual(observeQueue(null, 20), {state:'no-data', ageMinutes:null, alert:null});
});

test('Q6 R3 R9 · unknown acceptance stops before another automatic attempt', () => {
  const result = simulateDispatch(snapshot, ['unknown', 'acknowledged']);
  assert.deepEqual(result.attempts.map(attempt => attempt.minute), [0]);
  assert.equal(result.job.status, 'PENDING');
  assert.equal(result.action, 'reconcile');
  assert.equal(reconcileConfirmedReceipt(result, false).job.status, 'PENDING');
  const recovered = reconcileConfirmedReceipt(result, true);
  assert.equal(recovered.job.status, 'ACCEPTED');
  assert.equal(recovered.action, 'done');
  assert.equal(recovered.attempts.length, 1);
  assert.deepEqual(recovered.request, snapshot.request);
});
