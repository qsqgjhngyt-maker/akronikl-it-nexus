import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {ACTIVITY_ID, ANALYTICS_PATH, CONSENT_VERSION} from '../core/learning-analytics-contract.mjs';
import {validAnalyticsResponse} from '../server-access/bff/learning-analytics-dto.mjs';
import {controlFixture, sha} from './helpers/control-fixture.mjs';

const HOUR = 60 * 60 * 1000;
const BASELINE = 'd78d7c16fb2662cd39c58da0bdea4d09fda82943';
const scope = {courseId:'cpp', lessonId:'cpp.data-types', locale:'ru'};
const secondScope = {courseId:'c', lessonId:'c.read-input', locale:'en'};
const allScopes = [scope, secondScope,
  {courseId:'onec', lessonId:'onec.p2.topic-1', locale:'ru'},
  {courseId:'1c-enterprise', lessonId:'1c-enterprise.a2.topic-2', locale:'ru'}];

async function fixture(t) {
  const f = await controlFixture();
  t.after(() => f.close());
  const migration = new URL('../server-access/migrations/0021_learning_analytics.sql', import.meta.url);
  f.db.exec(await readFile(migration, 'utf8'));
  f.env.LEARNING_ANALYTICS_ENABLED = 'true';
  const prepare = f.env.DB.prepare;
  // As with D1, SELECT statements in a SQLite batch return rows from its transaction.
  f.env.DB.prepare = sql => {
    const statement = prepare(sql);
    if (!/^\s*SELECT\b/i.test(sql)) return statement;
    return {bind(...params) {
      const bound = statement.bind(...params);
      return {...bound, execute:() => ({success:true,results:f.db.prepare(sql).all(...params)})};
    }};
  };
  return f;
}

async function call(f, phase, payload = {}, actor = f.owner) {
  const request = {phase, ...payload};
  const result = await f.call(ANALYTICS_PATH, {actor, method:'POST', payload:request});
  if (result.status === 200) assert(validAnalyticsResponse(result.body,request), 'Недопустимый ответ для '+phase);
  return result;
}

async function ok(response, label = '') {
  const result = await response;
  assert.equal(result.status, 200, `${label} ${JSON.stringify(result.body)}`);
  assert.equal(result.headers.get('cache-control'), 'no-store', label);
  return result.body;
}

async function rejects(response, status, code) {
  const result = await response;
  assert.equal(result.status, status, JSON.stringify(result.body));
  assert.deepEqual(result.body, {error:{code}});
}

async function optIn(f, actor) {
  const result = await ok(call(f, 'activity-opt-in', {consent:CONSENT_VERSION}, actor), 'activity consent');
  return result.enrollments.find(row => row.kind === 'activity');
}

async function makeStudy(f, extra = {}) {
  const payload = {requestId:randomUUID(), title:'Синтетическое исследование способов обучения',
    purpose:'Сопоставить исходный результат, проверку после урока и отложенную проверку.',
    baseline:BASELINE, minHours:24, maxHours:72, ...extra};
  const {studyId} = await ok(call(f, 'admin-create-study', payload), 'create research');
  return {studyId, payload};
}

const openStudy = (f,studyId) => ok(call(f, 'admin-state', {studyId,version:1,state:'open'}), 'open research');
const invite = (f,studyId,options = {}) => ok(call(f, 'admin-invite',
  {studyId, ...scope, group:'A', form:'X', ...options}), 'issue research invitation');
const join = (f,actor,code) => ok(call(f, 'join', {code,consent:CONSENT_VERSION}, actor), 'research consent');
const stage = (topic = scope, extra = {}) => ({id:randomUUID(), ...topic,
  stage:'explanation', kind:'stage-open', at:Date.now(), outcome:null, activeMs:null, helpLevel:null, ...extra});

test('Worker доступен через прежнюю конфигурацию только после установки схемы',async t=>{
  const before=await controlFixture(),after=await fixture(t);
  t.after(()=>before.close());
  await rejects(call(before,'status'),503,'ANALYTICS_UNAVAILABLE');
  delete after.env.LEARNING_ANALYTICS_ENABLED;
  assert.deepEqual(await ok(call(after,'status')),{enrollments:[]});
});
const ingest = (f,actor,participant,events) => call(f, 'ingest',
  {participantId:participant.id, consent:CONSENT_VERSION, events}, actor);

function counts(f, participantId) {
  return {...f.db.prepare(`SELECT
    (SELECT count(*) FROM nexus_learning_events WHERE participant_id=?1) AS events,
    (SELECT count(*) FROM nexus_learning_presentations WHERE participant_id=?1) AS presentations,
    (SELECT count(*) FROM nexus_learning_reviews r JOIN nexus_learning_presentations x ON x.id=r.presentation_id
      WHERE x.participant_id=?1) AS reviews`).get({1:participantId})};
}

const observation = (participantId,session,at,extra = {}) => ({participantId, session, at,
  kind:'first-unassisted', artifactHash:sha('synthetic artifact '+session), status:'observed',
  activeMs:24000, pauseMs:1000, helpLevel:0, attempts:1, ...extra});
const record = (f, payload) => call(f, 'admin-observe', payload);
const score = (f,presentationId,slot,reviewerCode,extra = {}) => call(f, 'admin-review', {presentationId,slot,
  reviewerCode,score:{p:2,e:1,r:2},evidenceHash:sha('synthetic rubric '+slot), ...extra});

test('явное согласие включает статистику четырёх курсов, повтор сохраняет первое событие', async t => {
  const f = await fixture(t);
  const learner = f.seed('synthetic-analytics-learner');
  assert.deepEqual(await ok(call(f, 'status', {}, learner)), {enrollments:[]});
  await rejects(ingest(f,learner,{id:randomUUID()},[stage()]), 403, 'ANALYTICS_NOT_ENROLLED');
  await rejects(call(f, 'activity-opt-in', {consent:'obsolete'}, learner), 400, 'INVALID_INPUT');
  const participation = await optIn(f,learner);
  assert.equal(participation.studyId, ACTIVITY_ID);
  assert.equal(participation.lessonId, null, 'согласие на статистику не назначает тему исследования');
  assert.equal((await optIn(f,learner)).id, participation.id, 'повторный запрос не создаёт ещё один набор');
  const rows = allScopes.map(topic => stage(topic));
  const old = stage(scope,{at:participation.consentAt-1});
  const future = stage(scope,{at:Date.now()+3*60000});
  const absent = stage({courseId:'cpp',lessonId:'cpp.synthetic-unknown-topic',locale:'ru'});
  const first = await ok(ingest(f,learner,participation,[...rows,old,future,absent]));
  assert.deepEqual(new Set(first.accepted), new Set(rows.map(row => row.id)));
  assert.deepEqual(new Set(first.discarded), new Set([old.id,future.id,absent.id]));
  const replay = {...rows[0], ...secondScope, stage:'practice', kind:'completion', outcome:'studied'};
  assert.deepEqual(await ok(ingest(f,learner,participation,[replay])), {accepted:[replay.id],discarded:[]});
  assert.equal(counts(f,participation.id).events, 4);
  await rejects(ingest(f,learner,participation,[rows[0],rows[0]]),400,'INVALID_INPUT');
  await rejects(ingest(f,learner,participation,[{...stage(),source:'синтетический частный текст'}]),400,'INVALID_INPUT');
  const report = await ok(call(f, 'admin-activity'));
  assert.equal(report.truncated, false);
  assert.deepEqual(new Set(report.topics.map(row => row.lessonId)),new Set(allScopes.map(row => row.lessonId)));
  assert(report.topics.every(row => row.participants === 1 && row.views === 1 && row.studied === 0));
  assert(!JSON.stringify(report).includes(participation.id));
  assert(!JSON.stringify(report).includes(learner.id));
  assert.deepEqual(await ok(call(f,'admin-activity-export')),report);
});

test('исследование требует отдельного приглашения, согласия и своей темы', async t => {
  const f = await fixture(t);
  const learner = f.seed('synthetic-research-a'), peer = f.seed('synthetic-research-b');
  const participation = await optIn(f,learner);
  assert.deepEqual(await ok(call(f, 'admin-list')), {studies:[]}, 'отменённый пилот не создаёт исследование');
  const {studyId,payload} = await makeStudy(f);
  assert.equal((await ok(call(f, 'admin-create-study', payload))).studyId, studyId);
  const issued = await invite(f,studyId);
  await rejects(call(f, 'join', {code:issued.code,consent:CONSENT_VERSION}, learner), 409, 'ANALYTICS_INVITE_INVALID');
  await openStudy(f,studyId);
  const consentDescription = await ok(call(f,'invitation',{code:issued.code},learner));
  assert.deepEqual(consentDescription,{title:payload.title,purpose:payload.purpose,...scope,minHours:24,maxHours:72});
  assert.deepEqual(await ok(call(f,'status',{},learner)),{enrollments:[participation]});
  await rejects(call(f, 'join', {code:issued.code,consent:'obsolete'}, learner),400,'INVALID_INPUT');
  const result = await join(f,learner,issued.code);
  const research = result.enrollments.find(row => row.kind === 'research');
  assert.equal(research.id, issued.participantId);
  assert.equal(result.enrollments.find(row => row.kind === 'activity').id, participation.id);
  await rejects(call(f, 'join', {code:issued.code,consent:CONSENT_VERSION}, peer),409,'ANALYTICS_INVITE_INVALID');
  await rejects(ingest(f,peer,research,[stage()]),403,'ANALYTICS_NOT_ENROLLED');
  await rejects(ingest(f,peer,participation,[stage()]),403,'ANALYTICS_NOT_ENROLLED');
  const chosen = stage(), wrongLesson = stage(secondScope), wrongLocale = stage({...scope,locale:'en'});
  const resultRows = await ok(ingest(f,learner,research,[chosen,wrongLesson,wrongLocale]));
  assert.deepEqual(resultRows.accepted, [chosen.id]);
  assert.deepEqual(new Set(resultRows.discarded),new Set([wrongLesson.id,wrongLocale.id]));
  assert.equal(counts(f,research.id).events,1);
  assert.equal(counts(f,participation.id).events,0);
  const madeForOther = await invite(f,studyId,{...secondScope,group:'B',form:'Y'});
  await rejects(call(f, 'join', {code:madeForOther.code,consent:CONSENT_VERSION}, learner),409,'ANALYTICS_CONFLICT');
  assert.deepEqual((await join(f,peer,madeForOther.code)).enrollments.map(row=>row.id),[madeForOther.participantId]);
  await rejects(call(f,'admin-state',{studyId,version:1,state:'closed'}),409,'ANALYTICS_CONFLICT');
  await ok(call(f,'admin-state',{studyId,version:2,state:'closed'}));
  await rejects(ingest(f,learner,research,[stage()]),403,'ANALYTICS_NOT_ENROLLED');
  assert.deepEqual((await ok(call(f,'admin-study',{studyId}))).activity.map(row=>row.participantId),[research.id]);
});

test('административная статистика, экспорт и слепая выборка защищены отдельной ролью', async t => {
  const f = await fixture(t);
  const learner = f.seed('synthetic-role-learner'), moderator = f.seed('synthetic-role-moderator');
  f.db.prepare('INSERT INTO feedback_permissions(account_id,can_moderate) VALUES(?,1)').run(moderator.id);
  const permissions = await ok(f.call('/api/v2/account/control/capabilities',{actor:moderator}));
  assert.equal(permissions.canModerate,true);
  assert.equal(permissions.canManage,false);
  const {studyId} = await makeStudy(f);
  for (const actor of [learner, moderator]) {
    for (const phase of ['admin-list','admin-activity','admin-activity-export']) {
      await rejects(call(f,phase,{},actor),403,'ADMIN_REQUIRED');
    }
    for (const phase of ['admin-study','admin-export','admin-blind']) {
      await rejects(call(f,phase,{studyId},actor),403,'ADMIN_REQUIRED');
    }
  }
  f.db.prepare('UPDATE account_sessions SET created_at=? WHERE id=?')
    .run(new Date(Date.now()-301000).toISOString(),f.owner.session);
  await ok(call(f,'admin-study',{studyId}), 'admin may read without a fresh passkey');
  await rejects(call(f,'admin-export',{studyId}),401,'ADMIN_FRESH_PASSKEY_REQUIRED');
  await rejects(call(f,'admin-activity-export'),401,'ADMIN_FRESH_PASSKEY_REQUIRED');
  await rejects(call(f,'admin-blind',{studyId}),401,'ADMIN_FRESH_PASSKEY_REQUIRED');
  f.env.LEARNING_ANALYTICS_ENABLED = 'false';
  await rejects(call(f,'status',{},learner),503,'ANALYTICS_UNAVAILABLE');
});

test('отзыв одного согласия удаляет только этот набор и связанные оценки', async t => {
  const f = await fixture(t);
  const learner = f.seed('synthetic-withdraw-a'), peer = f.seed('synthetic-withdraw-b');
  const ownActivity = await optIn(f,learner), otherActivity = await optIn(f,peer);
  const {studyId} = await makeStudy(f);
  await openStudy(f,studyId);
  const issued = await invite(f,studyId);
  const ownResearch = (await join(f,learner,issued.code)).enrollments.find(row => row.kind === 'research');
  const issuedPeer = await invite(f,studyId,{group:'B'});
  const otherResearch = (await join(f,peer,issuedPeer.code)).enrollments.find(row => row.kind === 'research');
  for (const [actor, participation] of [[learner,ownActivity],[learner,ownResearch],
    [peer,otherActivity],[peer,otherResearch]]) await ok(ingest(f,actor,participation,[stage()]));
  const mine = await ok(record(f,observation(ownResearch.id,'baseline',Date.now())));
  const theirs = await ok(record(f,observation(otherResearch.id,'baseline',Date.now())));
  await ok(score(f,mine.presentationId,'one',randomUUID()));
  await ok(score(f,theirs.presentationId,'one',randomUUID()));
  await rejects(call(f,'withdraw',{participantId:ownResearch.id},peer),403,'ANALYTICS_NOT_ENROLLED');
  assert.deepEqual(counts(f,ownResearch.id), {events:1,presentations:1,reviews:1});
  const remaining = await ok(call(f,'withdraw',{participantId:ownResearch.id},learner));
  assert.deepEqual(remaining.enrollments.map(row => row.id), [ownActivity.id]);
  assert.deepEqual(counts(f,ownResearch.id), {events:0,presentations:0,reviews:0});
  assert.deepEqual(counts(f,ownActivity.id), {events:1,presentations:0,reviews:0});
  assert.deepEqual(counts(f,otherActivity.id), {events:1,presentations:0,reviews:0});
  assert.deepEqual(counts(f,otherResearch.id), {events:1,presentations:1,reviews:1});
  await rejects(ingest(f,learner,ownResearch,[stage()]),403,'ANALYTICS_NOT_ENROLLED');
  assert.deepEqual(await ok(call(f,'withdraw',{participantId:ownActivity.id},learner)), {enrollments:[]});
  assert.deepEqual(counts(f,ownActivity.id), {events:0,presentations:0,reviews:0});
  assert.equal(counts(f,otherActivity.id).events,1);
  const latestConsent = await optIn(f,learner);
  assert.notEqual(latestConsent.id,ownActivity.id);
  assert.equal(counts(f,latestConsent.id).events,0);
  assert.deepEqual(f.db.prepare('PRAGMA foreign_key_check').all(), []);
});

test('результаты до и после обучения, отложенное окно и закрытый DTO оценивания', async t => {
  const f = await fixture(t);
  const learner = f.seed('synthetic-analytics-observed'), technical = f.seed('synthetic-analytics-technical');
  const missed = f.seed('synthetic-analytics-missed');
  const started = Date.now();
  let clock = started;
  t.mock.method(Date,'now', () => clock);
  const at = value => {
    clock = value;
    f.db.prepare('UPDATE account_sessions SET created_at=? WHERE id=?')
      .run(new Date(clock).toISOString(),f.owner.session);
  };
  at(started);
  const {studyId} = await makeStudy(f);
  await openStudy(f,studyId);
  const one = await invite(f,studyId), two = await invite(f,studyId,{group:'B',form:'Y'});
  const three = await invite(f,studyId,{group:'control',form:'Y'});
  await join(f,learner,one.code);
  await join(f,technical,two.code);
  await join(f,missed,three.code);
  const id = one.participantId, failedId = two.participantId, missedId = three.participantId;
  await rejects(record(f,observation(id,'T1',started)),409,'ANALYTICS_WINDOW_INVALID');
  await rejects(record(f,observation(id,'baseline',started-1)),409,'ANALYTICS_WINDOW_INVALID');
  await rejects(record(f,observation(id,'baseline',started,{kind:'after-help',helpLevel:1})),409,'ANALYTICS_CONFLICT');
  const baseline = await ok(record(f,observation(id,'baseline',started)));
  const immediate = started + 1000;
  at(immediate);
  const t0 = await ok(record(f,observation(id,'T0',immediate)));
  await ok(record(f,observation(failedId,'T0',immediate,{status:'environment-failure',artifactHash:null})));
  await ok(record(f,observation(missedId,'T0',immediate)));
  await ok(record(f,observation(id,'T0',immediate,{kind:'after-help',helpLevel:2,artifactHash:sha('synthetic assisted')})));
  const firstAllowed = immediate + 24*HOUR, lastAllowed = immediate + 72*HOUR;
  at(firstAllowed);
  await rejects(record(f,observation(id,'T1',firstAllowed-1)),409,'ANALYTICS_WINDOW_INVALID');
  await rejects(record(f,observation(failedId,'T1',firstAllowed)),409,'ANALYTICS_WINDOW_INVALID');
  const missing = {status:'missing',artifactHash:null,activeMs:0,pauseMs:0,attempts:0};
  await rejects(record(f,observation(missedId,'T1',firstAllowed,missing)),409,'ANALYTICS_WINDOW_INVALID');
  at(lastAllowed+1);
  await rejects(record(f,observation(id,'T1',lastAllowed+1)),409,'ANALYTICS_WINDOW_INVALID');
  const t1 = await ok(record(f,observation(id,'T1',lastAllowed)));
  const missedT1 = await ok(record(f,observation(missedId,'T1',lastAllowed+1,missing)));
  await rejects(score(f,t0.presentationId,'consensus',null),409,'ANALYTICS_REVIEW_REQUIRED');
  const assessor = randomUUID();
  await ok(score(f,t0.presentationId,'one',assessor));
  await rejects(score(f,t0.presentationId,'two',assessor),409,'ANALYTICS_CONFLICT');
  await ok(score(f,t0.presentationId,'two',randomUUID()));
  await ok(score(f,t0.presentationId,'consensus',null));
  const report = await ok(call(f,'admin-study',{studyId}));
  assert.equal(report.study.baseline,BASELINE);
  assert.deepEqual(report.presentations.filter(row => row.participantId === id).map(row => row.session),['baseline','T0','T0','T1']);
  assert.equal(report.presentations.find(row => row.id === baseline.presentationId).form,'X');
  assert.equal(report.presentations.find(row => row.id === t1.presentationId).form,'Y');
  assert.equal(report.presentations.find(row => row.id === missedT1.presentationId).status,'missing');
  const graded = report.presentations.find(row => row.id === t0.presentationId);
  assert.deepEqual([graded.p,graded.e,graded.r,graded.reviews], [2,1,2,2]);
  assert(!JSON.stringify(report).includes(learner.id));
  assert(!JSON.stringify(report).includes(assessor));
  const blinded = await ok(call(f,'admin-blind',{studyId}));
  assert.equal(blinded.items.length,5);
  for (const row of blinded.items) assert.deepEqual(Object.keys(row).sort(),['artifactHash','form','presentationId']);
  assert(!JSON.stringify(blinded).includes(id));
  assert(!JSON.stringify(blinded).includes(one.code));
});

test('отзыв сессии после проверки запрещает запись пачки событий', async t => {
  const f = await fixture(t), learner = f.seed('synthetic-analytics-revoked');
  const participation = await optIn(f,learner);
  f.beforeBatch(() => f.db.prepare("UPDATE account_sessions SET status='revoked',revoked_at=? WHERE id=?")
    .run(new Date().toISOString(),learner.session));
  await rejects(ingest(f,learner,participation,[stage()]),401,'SESSION_REQUIRED');
  assert.equal(counts(f,participation.id).events,0);
});

test('штатное самоудаление аккаунта с установленной миграцией удаляет только его аналитику', async t => {
  const f = await fixture(t);
  for (const id of ['0016_blog_media_parts','0018_course_final','0019_akronikl']) {
    const migration = new URL(`../server-access/migrations/${id}.sql`,import.meta.url);
    f.db.exec(await readFile(migration,'utf8'));
  }
  f.env.ACCOUNT_SELF_DELETE_ENABLED = 'true';
  const learner = f.seed('synthetic-analytics-self-delete'), peer = f.seed('synthetic-analytics-self-delete-peer');
  const ownActivity = await optIn(f,learner), otherActivity = await optIn(f,peer);
  const {studyId} = await makeStudy(f);
  await openStudy(f,studyId);
  const issued = await invite(f,studyId);
  const ownResearch = (await join(f,learner,issued.code)).enrollments.find(row => row.kind === 'research');
  await ok(ingest(f,learner,ownActivity,[stage()]));
  await ok(ingest(f,learner,ownResearch,[stage()]));
  await ok(ingest(f,peer,otherActivity,[stage()]));
  const {presentationId} = await ok(record(f,observation(ownResearch.id,'baseline',Date.now())));
  await ok(score(f,presentationId,'one',randomUUID()));
  const accountOperation = (name,payload={}) => f.call('/api/v2/account/control/'+name,
    {actor:learner,method:'POST',payload:{requestId:randomUUID(),version:1,...payload}});
  const preview = await ok(accountOperation('self-delete-preview'), 'preview with analytics schema');
  const result = await ok(accountOperation('self-delete',
    {approvalToken:preview.approvalToken, confirmation:preview.confirmation}), 'delete with analytics schema');
  assert.equal(result.deletedServerData,true);
  assert.equal(f.db.prepare('SELECT id FROM account_subjects WHERE id=?').get(learner.id),undefined);
  assert.deepEqual(counts(f,ownActivity.id),{events:0,presentations:0,reviews:0});
  assert.deepEqual(counts(f,ownResearch.id),{events:0,presentations:0,reviews:0});
  assert.deepEqual(counts(f,otherActivity.id),{events:1,presentations:0,reviews:0});
  assert.deepEqual(f.db.prepare('PRAGMA foreign_key_check').all(), []);
});
