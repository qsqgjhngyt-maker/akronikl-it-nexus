import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const spec = JSON.parse(readFileSync(new URL('./workshop-interface.openapi.json', import.meta.url), 'utf8'));
const input = Object.freeze({ equipmentCode: 'A-17', description: 'noise' });
const emptyCounts = { requests: 0, jobs: 0 };
const oneRequest = { requests: 1, jobs: 1 };

function shapeMatches(schema, value) {
  if (schema.$ref) return shapeMatches(spec.components.schemas[schema.$ref.split('/').at(-1)], value);
  if (schema.type === 'string') {
    return typeof value === 'string'
      && value.length >= (schema.minLength ?? 0)
      && (!schema.pattern || new RegExp(schema.pattern).test(value))
      && (!schema.enum || schema.enum.includes(value));
  }
  assert.equal(schema.type, 'object', 'This teaching checker only handles strings and objects');
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && schema.required.every(key => Object.hasOwn(value, key))
    && Object.entries(value).every(([key, item]) =>
      Object.hasOwn(schema.properties, key)
        ? shapeMatches(schema.properties[key], item)
        : schema.additionalProperties !== false);
}

function response(status, body, headers = {}) {
  return { status, body, headers };
}

function failure(status, code) {
  return response(status, { code });
}

// Последовательная учебная модель. Роль приходит из окружения упражнения.
function createWorkshop() {
  const employees = new Set(['staff-a', 'staff-b']);
  const equipment = new Set(['A-17', 'A-18']);
  const requests = new Map();
  const operations = new Map();
  const jobs = new Map();
  const attempts = [];
  const acceptances = [];

  function register(actor, key, body, { commitFails = false } = {}) {
    if (!employees.has(actor)) return failure(403, 'forbidden');
    if (typeof key !== 'string' || !key.length || !shapeMatches(spec.components.schemas.RequestInput, body)) {
      return failure(400, 'invalid-request');
    }

    const operation = JSON.stringify([actor, key]);
    const priorNumber = operations.get(operation);
    if (priorNumber) {
      const prior = requests.get(priorNumber);
      const sameIntent = prior.equipmentCode === body.equipmentCode && prior.description === body.description;
      return sameIntent ? response(200, { number: priorNumber }) : failure(409, 'key-conflict');
    }
    if (!equipment.has(body.equipmentCode)) return failure(422, 'unknown-equipment');
    if (commitFails) return failure(503, 'save-failed');

    // Этот шаг моделирует уже выполненную совместную фиксацию.
    const number = 'R-' + (101 + requests.size);
    requests.set(number, { number, equipmentCode: body.equipmentCode, description: body.description });
    operations.set(operation, number);
    jobs.set(number, 'PENDING');
    return response(201, { number }, { Location: '/requests/' + number });
  }

  function read(actor, number) {
    if (actor !== 'coord') return failure(403, 'forbidden');
    const record = requests.get(number);
    return record ? response(200, { ...record }) : failure(404, 'not-found');
  }

  function dispatch(number, outcome) {
    if (jobs.get(number) !== 'PENDING') return;
    assert.ok(['unavailable', 'ack-lost', 'accepted'].includes(outcome));

    // Явная граница данных с поставщиком.
    const payload = { requestNumber: number };
    assert.ok(shapeMatches(spec.components.schemas.ProviderPayload, payload));
    attempts.push(payload);
    if (outcome === 'unavailable') return;

    acceptances.push(number);
    if (outcome === 'accepted') jobs.set(number, 'ACCEPTED');
  }

  return {
    register,
    read,
    dispatch,
    counts: () => ({ requests: requests.size, jobs: jobs.size }),
    job: number => jobs.get(number),
    provider: () => ({ attempts: attempts.map(payload => ({ ...payload })), acceptances: [...acceptances] }),
  };
}

function check(operation, method, actual, expectedStatus, expectedBody) {
  const documented = spec.paths[operation][method].responses[String(actual.status)];
  assert.ok(documented, 'Response is defined by the local contract');
  assert.ok(shapeMatches(documented.content['application/json'].schema, actual.body));
  assert.equal(actual.status, expectedStatus);
  assert.deepEqual(actual.body, expectedBody);
  if (actual.status === 201) {
    assert.ok(documented.headers.Location.required);
    assert.equal(actual.headers.Location, '/requests/' + actual.body.number);
  } else {
    assert.deepEqual(actual.headers, {});
  }
}

const create = (reply, status, body) => check('/requests', 'post', reply, status, body);
const read = (reply, status, body) => check('/requests/{number}', 'get', reply, status, body);

test('I1 R1 · registration and readback from a second client', () => {
  const workshop = createWorkshop();
  create(workshop.register('staff-a', 'K-7', input), 201, { number: 'R-101' });
  read(workshop.read('coord', 'R-101'), 200, { number: 'R-101', ...input });
  assert.deepEqual(workshop.counts(), oneRequest);
  assert.equal(workshop.job('R-101'), 'PENDING');
});

test('I2 R2 · a lost reply and an exact replay preserve one result', () => {
  const workshop = createWorkshop();
  workshop.register('staff-a', 'K-7', input);
  const retryBody = { description: 'noise', equipmentCode: 'A-17' };
  create(workshop.register('staff-a', 'K-7', retryBody), 200, { number: 'R-101' });
  assert.deepEqual(workshop.counts(), oneRequest);
});

test('I3 R2 · different data with the same scoped key conflicts', () => {
  const workshop = createWorkshop();
  workshop.register('staff-a', 'K-7', input);
  create(workshop.register('staff-a', 'K-7', { ...input, equipmentCode: 'A-18' }),
    409, { code: 'key-conflict' });
  create(workshop.register('staff-a', 'K-7', { ...input, description: 'noise ' }),
    409, { code: 'key-conflict' });
  read(workshop.read('coord', 'R-101'), 200, { number: 'R-101', ...input });
  assert.deepEqual(workshop.counts(), oneRequest);
});

test('I4 R2 · another trusted actor uses the same key independently', () => {
  const workshop = createWorkshop();
  workshop.register('staff-a', 'K-7', input);
  create(workshop.register('staff-b', 'K-7', input), 201, { number: 'R-102' });
  assert.deepEqual(workshop.counts(), { requests: 2, jobs: 2 });
});

test('I5 R1 R3 · joint save failure creates neither record nor dispatch job', () => {
  const workshop = createWorkshop();
  create(workshop.register('staff-a', 'K-7', input, { commitFails: true }),
    503, { code: 'save-failed' });
  assert.deepEqual(workshop.counts(), emptyCounts);
  read(workshop.read('coord', 'R-101'), 404, { code: 'not-found' });
  workshop.dispatch('R-101', 'accepted');
  assert.deepEqual(workshop.provider(), { attempts: [], acceptances: [] });
  create(workshop.register('staff-a', 'K-7', input), 201, { number: 'R-101' });
});

test('I6 R1 R3 R4 · provider outage leaves a readable request and pending job', () => {
  const workshop = createWorkshop();
  workshop.register('staff-a', 'K-7', input);
  workshop.dispatch('R-101', 'unavailable');
  assert.equal(workshop.job('R-101'), 'PENDING');
  assert.deepEqual(workshop.provider(), { attempts: [{ requestNumber: 'R-101' }], acceptances: [] });
  read(workshop.read('coord', 'R-101'), 200, { number: 'R-101', ...input });
  assert.deepEqual(workshop.counts(), oneRequest);
});

test('I7 R3 R4 · lost provider acknowledgement can cause duplicate acceptance', () => {
  const workshop = createWorkshop();
  workshop.register('staff-a', 'K-7', input);
  workshop.dispatch('R-101', 'ack-lost');
  assert.deepEqual(workshop.provider().acceptances, ['R-101']);
  assert.equal(workshop.job('R-101'), 'PENDING');

  workshop.dispatch('R-101', 'accepted');
  assert.equal(workshop.job('R-101'), 'ACCEPTED');
  workshop.dispatch('R-101', 'accepted');
  assert.deepEqual(workshop.provider(), {
    attempts: [{ requestNumber: 'R-101' }, { requestNumber: 'R-101' }],
    acceptances: ['R-101', 'R-101'],
  });
  assert.deepEqual(workshop.counts(), oneRequest);
});

test('I8 R1 · invalid inputs and forbidden access leave stored data unchanged', () => {
  const workshop = createWorkshop();
  create(workshop.register('coord', 'K-7', input), 403, { code: 'forbidden' });
  create(workshop.register('staff-a', 'K-7', { ...input, role: 'coord' }),
    400, { code: 'invalid-request' });
  create(workshop.register('staff-a', '', input), 400, { code: 'invalid-request' });
  create(workshop.register('staff-a', 'K-7', { ...input, equipmentCode: 'A-99' }),
    422, { code: 'unknown-equipment' });
  assert.deepEqual(workshop.counts(), emptyCounts);

  workshop.register('staff-a', 'K-7', input);
  const denied = workshop.read('staff-b', 'R-101');
  read(denied, 403, { code: 'forbidden' });
  assert.deepEqual(workshop.read('staff-b', 'R-909'), denied);
  read(workshop.read('coord', 'R-909'), 404, { code: 'not-found' });
  assert.deepEqual(workshop.counts(), oneRequest);
});
