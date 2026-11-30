import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {Readable} from 'node:stream';
import {ANALYTICS_PATH, ACTIVITY_ID, CONSENT_VERSION} from '../core/learning-analytics-contract.mjs';
import {GATEWAY_ORIGIN, WORKER_ORIGIN} from '../server-access/bff/account-read.mjs';
import {createAccountControlHandler} from '../server-access/bff/account-control.mjs';
import {handleAdminService} from '../server-access/worker/admin-service.mjs';
import {controlFixture} from './helpers/control-fixture.mjs';

const CONTROL = '/api/v2/account/control/';

async function setup(migrations = []) {
  const fixture = await controlFixture();
  for (const migration of [...migrations,'0021_learning_analytics']) {
    fixture.db.exec(await readFile(new URL(`../server-access/migrations/${migration}.sql`,import.meta.url),'utf8'));
  }
  const env = Object.assign(fixture.env,{
    LEARNING_ANALYTICS_ENABLED:'true',BFF_LEARNING_ANALYTICS_ENABLED:'true',ACCOUNT_SELF_DELETE_ENABLED:'true',
    ACCOUNT_CONTROL_PROXY_ENABLED:'true',PRIVATE_GATEWAY_CONFIRMED:'true',COOKIE_INGRESS_V3_ENABLED:'true'
  });
  let upstream;
  let calls = 0;
  const handler = createAccountControlHandler({env,fetchImpl:async(url,options) => {
    calls++;
    assert.equal(url,WORKER_ORIGIN+'/api/v2/account/internal/control');
    assert.equal(options.credentials,'omit');
    assert.equal(options.redirect,'error');
    assert.equal(options.cache,'no-store');
    assert.equal(options.headers.cookie,undefined);
    return upstream ? upstream() : handleAdminService(new Request(url,options),env);
  }});
  async function request(payload,{actor=fixture.owner,expected=actor.id,origin=GATEWAY_ORIGIN,path=ANALYTICS_PATH,method='POST'}={}) {
    const headers = {
      host:new URL(GATEWAY_ORIGIN).host,'x-nexus-account-expectation':expected,
      'x-yc-apigateway-operation-context':Buffer.from('{"accountControlContract":"v3"}').toString('base64'),
      ...(actor.secret ? {cookie:'__Host-nexus_session='+actor.secret} : {}),
      ...(method === 'POST' ? {origin,'content-type':'application/json','x-nexus-account-control':'1'} : {})
    };
    const req = Object.assign(Readable.from(payload ? [Buffer.from(JSON.stringify(payload))] : []),{
      url:path,method,headers,rawHeaders:Object.entries(headers).flat()
    });
    const res = {writeHead(status,headers){this.status=status;this.headers=headers;},end(raw){this.body=JSON.parse(raw);}};
    assert.equal(await handler(req,res),true);
    assert.equal(res.headers['cache-control'],'no-store');
    assert.equal(res.headers.vary,'*');
    assert.equal(res.headers['set-cookie'],undefined);
    return res;
  }
  return {...fixture,request,calls:() => calls,setUpstream(fn){upstream=fn;}};
}

test('analytics BFF preserves private ingress, rights and error codes before serving validated results',async() => {
  const f = await setup();
  try {
    const account = f.seed('synthetic-analytics-learner');
    assert.equal((await f.request({phase:'status',accountId:account.id})).status,400);
    assert.equal((await f.request({phase:'status'},{path:ANALYTICS_PATH+'?phase=status'})).status,400);
    assert.equal((await f.request(null,{method:'GET'})).status,400);
    assert.equal((await f.request({phase:'status'},{origin:'https://synthetic.invalid'})).status,403);
    assert.equal((await f.request({phase:'status'},{actor:{id:account.id}})).status,401);
    assert.equal(f.calls(),0);
    f.env.BFF_LEARNING_ANALYTICS_ENABLED='false';
    assert.equal((await f.request({phase:'status'})).body.error.code,'ANALYTICS_UNAVAILABLE');
    assert.equal(f.calls(),0);
    f.env.BFF_LEARNING_ANALYTICS_ENABLED='true';
    assert.equal((await f.request({phase:'status'},{actor:account,expected:f.owner.id})).body.error.code,'ACCOUNT_SESSION_CHANGED');
    assert.equal((await f.request({phase:'admin-activity'},{actor:account})).body.error.code,'ADMIN_REQUIRED');
    assert.equal((await f.request({phase:'invitation',code:'nla_'+'x'.repeat(43)},{actor:account})).body.error.code,'ANALYTICS_INVITE_INVALID');
    assert.deepEqual((await f.request({phase:'status'},{actor:account})).body,{enrollments:[]});
    const topics = Array.from({length:450},(_,index)=>({courseId:'cpp',lessonId:`cpp.synthetic-${index}`,locale:'ru',
      participants:1,views:1,activeMs:0,selfchecks:0,correct:0,runs:0,failures:0,hints:0,studied:0}));
    let dto = {topics,truncated:true};
    f.setUpstream(() => Response.json(dto,{headers:{'cache-control':'no-store',vary:'*'}}));
    assert.equal((await f.request({phase:'admin-activity'})).body.topics.length,450);
    dto = {topics:[...topics,{...topics[449],lessonId:'cpp.synthetic-450'}],truncated:true};
    assert.equal((await f.request({phase:'admin-activity'})).status,502);
    dto = {topics:[{...topics[0],accountId:account.id}],truncated:false};
    const poisoned = await f.request({phase:'admin-activity'});
    assert.equal(poisoned.status,502);
    assert.deepEqual(poisoned.body,{error:{code:'CONTROL_UNAVAILABLE'}});
    const event = {id:randomUUID(),courseId:'cpp',lessonId:'cpp.data-types',stage:'practice',locale:'ru',kind:'stage-open',
      at:Date.now(),outcome:null,activeMs:null,helpLevel:null};
    const payload = {phase:'ingest',participantId:randomUUID(),consent:CONSENT_VERSION,events:[event]};
    dto = {accepted:[randomUUID()],discarded:[]};
    assert.equal((await f.request(payload,{actor:account})).status,502);
    dto = {accepted:[event.id],discarded:[]};
    assert.deepEqual((await f.request(payload,{actor:account})).body,dto);
  } finally { f.close(); }
});

test('analytics writes recheck admin grant, session and fresh Passkey in the mutating statement',async () => {
  const races = [
    ['admin-create-study',/^INSERT OR IGNORE INTO nexus_learning_studies/,
      `UPDATE nexus_admin_grants SET status='revoked' WHERE account_id=?`,owner=>owner.id],
    ['admin-state',/^UPDATE nexus_learning_studies/,
      `UPDATE account_sessions SET status='revoked',revoked_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?`,owner=>owner.session],
    ['admin-invite',/^INSERT INTO nexus_learning_participants/,
      `UPDATE account_sessions SET created_at=strftime('%Y-%m-%dT%H:%M:%fZ','now','-301 seconds') WHERE id=?`,owner=>owner.session],
    ['admin-observe',/^INSERT OR IGNORE INTO nexus_learning_presentations/,
      `UPDATE account_devices SET status='revoked' WHERE subject_id=?`,owner=>owner.id],
    ['admin-review',/^INSERT OR IGNORE INTO nexus_learning_reviews/,
      `DELETE FROM nexus_passkey_credentials WHERE login_method_id=?`,owner=>owner.method]
  ];
  for (const [phase,statement,mutate,binding] of races) {
    const f = await setup();
    try {
      const learner = f.seed('synthetic-analytics-admin-race');
      const studyId = randomUUID(), participantId = randomUUID(), presentationId = randomUUID();
      const createdAt = Date.now()-1000, baseline = 'a'.repeat(40);
      f.db.prepare(`INSERT INTO nexus_learning_studies(id,kind,title,purpose,baseline,min_hours,max_hours,state,request_id,created_at)
        VALUES(?,'research','Синтетика','Проверка прав',?,24,72,?,?,?)`)
        .run(studyId,baseline,phase === 'admin-state' ? 'draft' : 'open',randomUUID(),createdAt);
      f.db.prepare(`INSERT INTO nexus_learning_participants(id,study_id,account_id,expires_at,course_id,lesson_id,
        locale,cohort,form,state,consent_version,consent_at) VALUES(?,?,?,0,'cpp','cpp.data-types','ru','A','X','enrolled',?,?)`)
        .run(participantId,studyId,learner.id,CONSENT_VERSION,createdAt);
      f.db.prepare(`INSERT INTO nexus_learning_presentations(id,participant_id,session,kind,form,status,artifact_hash,
        observed_at,active_ms,pause_ms,help_level,attempts) VALUES(?,?,'T0','first-unassisted','X','observed',?,?,1000,0,0,1)`)
        .run(presentationId,participantId,'b'.repeat(64),createdAt);
      const snapshot = () => ['studies','participants','presentations','reviews'].map(table =>
        f.db.prepare(`SELECT * FROM nexus_learning_${table} ORDER BY rowid`).all());
      const before = snapshot();
      const payload = {
        'admin-create-study':{requestId:randomUUID(),title:'Другое исследование',purpose:'Синтетика',baseline,minHours:24,maxHours:72},
        'admin-state':{studyId,version:1,state:'open'},
        'admin-invite':{studyId,courseId:'cpp',lessonId:'cpp.data-types',locale:'ru',group:'A',form:'X'},
        'admin-observe':{participantId,session:'baseline',kind:'first-unassisted',status:'observed',artifactHash:'d'.repeat(64),
          at:Date.now(),activeMs:1000,pauseMs:0,helpLevel:0,attempts:1},
        'admin-review':{presentationId,slot:'one',reviewerCode:randomUUID(),score:{p:2,e:1,r:2},evidenceHash:'c'.repeat(64)}
      }[phase];
      const prepare = f.env.DB.prepare;
      let reachedWrite = false;
      f.env.DB.prepare = sql => {
        if (!reachedWrite && statement.test(sql)) {
          reachedWrite = true;
          f.db.prepare(mutate).run(binding(f.owner));
        }
        return prepare(sql);
      };
      const result = await f.request({phase,...payload});
      assert(reachedWrite,`${phase} should pass initial authorization and reach the write`);
      assert.equal(result.status,409,JSON.stringify(result.body));
      assert.deepEqual(snapshot(),before,phase);
    } finally { f.close(); }
  }
});

function activityRow(db, participant) {
  db.prepare(`INSERT INTO nexus_learning_events(participant_id,event_id,course_id,lesson_id,locale,stage,kind,happened_at)
    VALUES(?,?, 'cpp','cpp.data-types','ru','explanation','stage-open',?)`).run(participant,randomUUID(),Date.now());
}

test('purge preview rechecks analytics and unlinks only the deleting account in a complete schema',async() => {
  const f = await setup(['0016_blog_media_parts','0018_course_final','0019_akronikl']);
  try {
    const a = f.seed('synthetic-analytics-delete'), b = f.seed('synthetic-analytics-keep');
    const study = randomUUID(), aResearch = randomUUID(), bResearch = randomUUID(), aActivity = randomUUID(), observation = randomUUID();
    f.db.prepare(`INSERT INTO nexus_learning_studies(id,kind,title,purpose,baseline,min_hours,max_hours,state,request_id,created_at)
      VALUES(?,'research','Синтетика','Проверка удаления',?,24,72,'open',?,?)`).run(study,'a'.repeat(40),randomUUID(),Date.now());
    const research = f.db.prepare(`INSERT INTO nexus_learning_participants(id,study_id,account_id,expires_at,course_id,lesson_id,
      locale,cohort,form,state,consent_version,consent_at) VALUES(?,?,?,0,'cpp','cpp.data-types','ru','A','X','enrolled',?,?)`);
    research.run(aResearch,study,a.id,CONSENT_VERSION,Date.now());
    research.run(bResearch,study,b.id,CONSENT_VERSION,Date.now());
    f.db.prepare(`INSERT INTO nexus_learning_participants(id,study_id,account_id,expires_at,state,consent_version,consent_at)
      VALUES(?,?,?,0,'enrolled',?,?)`).run(aActivity,ACTIVITY_ID,a.id,CONSENT_VERSION,Date.now());
    for (const participant of [aResearch,aActivity,bResearch]) activityRow(f.db,participant);
    f.db.prepare(`INSERT INTO nexus_learning_presentations(id,participant_id,session,kind,form,status,artifact_hash,
      observed_at,active_ms,pause_ms,help_level,attempts) VALUES(?,?,'T0','first-unassisted','X','observed',?,?,1000,0,0,1)`)
      .run(observation,aResearch,'a'.repeat(64),Date.now());
    f.db.prepare(`INSERT INTO nexus_learning_reviews(presentation_id,slot,reviewer_code,p,e,r,evidence_hash)
      VALUES(?,'one',?,1,1,1,?)`).run(observation,randomUUID(),'b'.repeat(64));

    const preview = () => f.request({requestId:randomUUID(),version:1},{path:CONTROL+'self-delete-preview',actor:a});
    const execute = plan => f.request({requestId:randomUUID(),version:1,approvalToken:plan.approvalToken,confirmation:plan.confirmation},
      {path:CONTROL+'self-delete',actor:a});
    const first = await preview();
    assert.equal(first.status,200,JSON.stringify(first.body));
    assert.deepEqual(first.body.counts,{projects:0,workspaces:0,feedback:0,keys:1,providers:0,
      courseFinalAttempts:0,courseFinalBytes:0,assistantRecords:0,assistantConnections:0,assistantApiKeys:0,
      learningParticipants:2,learningEvents:2,learningPresentations:1,learningReviews:1});
    f.beforeBatch(() => activityRow(f.db,aResearch));
    assert.equal((await execute(first.body)).status,409);
    const next = await preview();
    assert.equal(next.status,200);
    assert.equal(next.body.counts.learningEvents,3);
    assert.equal((await execute(next.body)).status,200);
    const enrollments = f.db.prepare('SELECT id,account_id,state,consent_at FROM nexus_learning_participants ORDER BY state').all();
    assert.equal(enrollments.length,2);
    assert.equal(enrollments[0].id,bResearch);
    assert.equal(enrollments[0].account_id,b.id);
    assert.equal(enrollments[1].id,aResearch);
    assert.equal(enrollments[1].account_id,null);
    assert.equal(enrollments[1].state,'withdrawn');
    assert.equal(enrollments[1].consent_at,null);
    assert.deepEqual(f.db.prepare('SELECT participant_id id FROM nexus_learning_events').all().map(row=>row.id),[bResearch]);
    assert.equal(f.db.prepare('SELECT count(*) n FROM nexus_learning_reviews').get().n,0);
    assert.equal(f.db.prepare('SELECT count(*) n FROM nexus_learning_presentations').get().n,0);
    assert.deepEqual(f.db.prepare('PRAGMA foreign_key_check').all(),[]);
    const legacy = await f.call(CONTROL+'self-delete-preview',
      {method:'POST',actor:b,dtoVersion:1,payload:{requestId:randomUUID(),version:1}});
    assert.equal(legacy.status,200,JSON.stringify(legacy.body));
    assert.deepEqual(legacy.body.counts,{projects:0,workspaces:0,feedback:0,keys:1,providers:0,
      courseFinalAttempts:0,courseFinalBytes:0,assistantRecords:0,assistantConnections:0,assistantApiKeys:0});
    assert.equal(f.db.prepare('SELECT count(*) n FROM nexus_learning_events WHERE participant_id=?').get(bResearch).n,1);
    f.db.exec('DROP TRIGGER nexus_learning_privacy_unlink');
    const suspect = await f.request({requestId:randomUUID(),version:1},{path:CONTROL+'self-delete-preview',actor:b});
    assert.equal(suspect.body.error.code,'PURGE_SCHEMA_REVIEW_REQUIRED');
  } finally { f.close(); }
});
