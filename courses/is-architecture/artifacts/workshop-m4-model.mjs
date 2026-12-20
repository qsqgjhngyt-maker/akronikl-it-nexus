import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: true });
const schema = readFileSync(new URL('./workshop-m4-schema.sql', import.meta.url), 'utf8');
const output = [];

function roleOf(accountId) {
  return db.prepare('SELECT role FROM account WHERE account_id = ?').get(accountId)?.role;
}

function snapshot(requestId) {
  const row = db.prepare(
    'SELECT status, assignee_id AS assignee, version FROM request WHERE request_id = ?',
  ).get(requestId);
  return row && { ...row };
}

function jobStatus(requestId) {
  return db.prepare('SELECT status FROM dispatch_job WHERE request_id = ?').get(requestId)?.status;
}

function register({ number, reporter, key, equipment, description }, jobState = 'PENDING') {
  if (roleOf(reporter) !== 'EMPLOYEE') return { result: 'FORBIDDEN' };
  db.exec('BEGIN');
  try {
    const prior = db.prepare(`
      SELECT request_id, asset_code, description
      FROM request WHERE reporter_id = ? AND operation_key = ?
    `).get(reporter, key);
    if (prior) {
      const same = prior.asset_code === equipment && prior.description === description;
      db.exec('COMMIT');
      return same ? { result: 'RETRY', number: prior.request_id } : { result: 'CONFLICT' };
    }
    db.prepare(`
      INSERT INTO request (request_id, reporter_id, operation_key, asset_code, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(number, reporter, key, equipment, description);
    db.prepare('INSERT INTO dispatch_job (request_id, status) VALUES (?, ?)').run(number, jobState);
    db.exec('COMMIT');
    return { result: 'CREATED', number };
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function assign({ actor, number, technician, expectedVersion }) {
  if (roleOf(actor) !== 'COORDINATOR' || roleOf(technician) !== 'TECHNICIAN') return 'FORBIDDEN';
  const result = db.prepare(`
    UPDATE request
    SET status = 'ASSIGNED', assignee_id = ?, version = version + 1
    WHERE request_id = ? AND status = 'NEW' AND version = ?
  `).run(technician, number, expectedVersion);
  return result.changes === 1 ? 'ASSIGNED' : 'CONFLICT';
}

function close({ actor, number, expectedVersion }) {
  if (roleOf(actor) !== 'TECHNICIAN' || snapshot(number)?.assignee !== actor) return 'FORBIDDEN';
  const result = db.prepare(`
    UPDATE request
    SET status = 'CLOSED', version = version + 1
    WHERE request_id = ? AND status = 'ASSIGNED' AND version = ? AND assignee_id = ?
  `).run(number, expectedVersion, actor);
  return result.changes === 1 ? 'CLOSED' : 'CONFLICT';
}

function dispatch(number, acknowledged) {
  assert.equal(jobStatus(number), 'PENDING');
  const payload = { requestNumber: number };
  if (acknowledged) {
    const result = db.prepare(`
      UPDATE dispatch_job
      SET status = 'ACCEPTED', accepted_at = ?
      WHERE request_id = ? AND status = 'PENDING'
    `).run('2026-01-01T10:00:00Z', number);
    assert.equal(result.changes, 1);
  }
  return payload;
}

function countRows() {
  return {
    requests: db.prepare('SELECT COUNT(*) AS n FROM request').get().n,
    jobs: db.prepare('SELECT COUNT(*) AS n FROM dispatch_job').get().n,
  };
}

try {
  db.exec(schema);
  assert.equal(db.prepare('PRAGMA foreign_keys').get().foreign_keys, 1);
  db.exec(`
    INSERT INTO account VALUES
      ('staff-a', 'EMPLOYEE'), ('staff-b', 'EMPLOYEE'), ('coord', 'COORDINATOR'),
      ('tech-a', 'TECHNICIAN'), ('tech-b', 'TECHNICIAN');
    INSERT INTO equipment VALUES ('A-17'), ('A-18');
  `);
  const first = { number: 'R-101', reporter: 'staff-a', key: 'K-7', equipment: 'A-17', description: 'noise' };
  const { number } = first;

  // D1. Ошибка при второй записи откатывает обе строки.
  assert.throws(() => register(first, 'INVALID'), /CHECK constraint failed/i);
  assert.deepEqual(countRows(), { requests: 0, jobs: 0 });
  assert.deepEqual(register(first), { result: 'CREATED', number });
  assert.deepEqual(snapshot(number), { status: 'NEW', assignee: null, version: 1 });
  assert.equal(jobStatus(number), 'PENDING');
  output.push('D1 rollback=0/0 and retry creates R-101 NEW v1');

  // D2. Повтор и конфликт оставляют запись, другой автор получает свой номер.
  assert.deepEqual(register(first), { result: 'RETRY', number });
  assert.deepEqual(register({ ...first, description: 'different' }), { result: 'CONFLICT' });
  assert.deepEqual(countRows(), { requests: 1, jobs: 1 });
  assert.deepEqual(register({ ...first, number: 'R-102', reporter: 'staff-b' }),
    { result: 'CREATED', number: 'R-102' });
  assert.deepEqual(countRows(), { requests: 2, jobs: 2 });
  output.push('D2 duplicate=R-101, changed=CONFLICT, second reporter=R-102');

  // D3. Ссылка на неизвестное оборудование отклоняется.
  assert.throws(() => register({ ...first, number: 'R-103', key: 'K-8', equipment: 'unknown' }),
    /FOREIGN KEY constraint failed/i);
  assert.deepEqual(countRows(), { requests: 2, jobs: 2 });
  output.push('D3 unknown equipment rejected; rows=2/2');

  // D4. Два независимых чтения одной версии, затем два последовательных обновления.
  const firstRead = snapshot(number).version;
  const secondRead = snapshot(number).version;
  assert.equal(assign({ actor: 'coord', number, technician: 'tech-a', expectedVersion: firstRead }), 'ASSIGNED');
  assert.equal(assign({ actor: 'coord', number, technician: 'tech-b', expectedVersion: secondRead }), 'CONFLICT');
  // Подходят состояние и исполнитель. Здесь отказ доказывает проверку именно версии.
  assert.equal(close({ actor: 'tech-a', number, expectedVersion: secondRead }), 'CONFLICT');
  assert.deepEqual(snapshot(number), { status: 'ASSIGNED', assignee: 'tech-a', version: 2 });
  assert.equal(assign({ actor: 'coord', number: 'R-102', technician: 'tech-b', expectedVersion: 2 }), 'CONFLICT');
  assert.deepEqual(snapshot('R-102'), { status: 'NEW', assignee: null, version: 1 });
  output.push('D4 first=ASSIGNED; version conflicts preserve R-101/ASSIGNED/v2 and R-102/NEW/v1');

  // D5. Закрытие требует назначенного техника.
  assert.equal(close({ actor: 'tech-b', number, expectedVersion: 2 }), 'FORBIDDEN');
  assert.deepEqual(snapshot(number), { status: 'ASSIGNED', assignee: 'tech-a', version: 2 });
  assert.equal(close({ actor: 'tech-a', number, expectedVersion: 2 }), 'CLOSED');
  assert.deepEqual(snapshot(number), { status: 'CLOSED', assignee: 'tech-a', version: 3 });
  output.push('D5 wrong technician=FORBIDDEN; assigned technician=CLOSED v3');

  // D6. Два исхода отправки затрагивают только задачу отправки.
  assert.deepEqual(dispatch(number, false), { requestNumber: number });
  assert.equal(jobStatus(number), 'PENDING');
  assert.deepEqual(dispatch(number, true), { requestNumber: number });
  assert.equal(jobStatus(number), 'ACCEPTED');
  assert.deepEqual(snapshot(number), { status: 'CLOSED', assignee: 'tech-a', version: 3 });
  output.push('D6 PENDING -> ACCEPTED; request stays CLOSED v3 and payload={"requestNumber":"R-101"}');

  // D7. Проверяем неиспользуемый код, чтобы внешний ключ не подменил проверку неизменяемости.
  assert.throws(() => db.prepare('UPDATE equipment SET asset_code = ? WHERE asset_code = ?').run('A-19', 'A-18'),
    /equipment code is immutable/);
  assert.deepEqual(db.prepare('SELECT asset_code FROM equipment ORDER BY asset_code').all().map(row => row.asset_code),
    ['A-17', 'A-18']);
  assert.throws(() => db.prepare('UPDATE request SET version = ? WHERE request_id = ?').run(3.5, number),
    /cannot store REAL value in INTEGER column/);
  assert.deepEqual(snapshot(number), { status: 'CLOSED', assignee: 'tech-a', version: 3 });
  assert.deepEqual(countRows(), { requests: 2, jobs: 2 });
  output.push('D7 unused equipment code immutable; fractional version rejected; CLOSED v3 preserved');
  console.log(output.join('\n'));
} finally {
  db.close();
}
