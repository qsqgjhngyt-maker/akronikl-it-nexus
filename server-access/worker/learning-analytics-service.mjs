import {atomic, deny, first, query, random, rows, sha} from './admin-service.mjs';
import {ACTIVITY_ID, CONSENT_VERSION, EVENT_LIFETIME_MS,
  oppositeForm, validAnalyticsRequest} from '../../core/learning-analytics-contract.mjs';
import cpp from '../../courses/cpp/curriculum.json' with {type:'json'};
import c from '../../courses/c/manifest.json' with {type:'json'};
import onec from '../../courses/onec/curriculum.json' with {type:'json'};
import enterprise from '../../courses/1c-enterprise/curriculum.json' with {type:'json'};

const MAX_STUDIES = 32;
const MAX_PARTICIPANTS = 48;
const MAX_EVENTS = 10000;
const HOUR = 3600000;
const onecTopics = curriculum => curriculum.modules.flatMap(module =>
  module.topics.filter(topic=>topic.status==='IMPLEMENTED').map(topic=>topic.topicId));
const canonicalTopics = {
  cpp:new Set(cpp.lessons.map(lesson=>lesson.id)), c:new Set(c.availableTopicIds),
  onec:new Set(onecTopics(onec)), '1c-enterprise':new Set(onecTopics(enterprise))
};
const activeParticipant = "p.state='enrolled' AND p.consent_version='"+CONSENT_VERSION+"'";
const SQL_NOW = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";
const ACTIVE_ADMIN = "EXISTS(SELECT 1 FROM nexus_admin_grants g WHERE g.account_id=a.id AND g.status='active')";
const ACTIVE_MEMBER = `EXISTS(SELECT 1 FROM nexus_alpha_members m WHERE m.account_id=a.id AND m.state='active'
  AND (m.access_expires_at IS NULL OR m.access_expires_at>${SQL_NOW}))`;
const freshPasskey = at => `lm.kind='passkey' AND s.created_at<=${at}
  AND s.created_at>strftime('%Y-%m-%dT%H:%M:%fZ',${at},'-5 minutes')
  AND EXISTS(SELECT 1 FROM nexus_passkey_credentials k WHERE k.account_id=a.id AND k.login_method_id=lm.id)`;
const activeSession = (account,session,adminTime) => `EXISTS(SELECT 1 FROM account_sessions s
  JOIN account_subjects a ON a.id=s.subject_id AND a.status='active'
  JOIN account_devices d ON d.id=s.device_id AND d.subject_id=a.id AND d.status='active'
  JOIN session_login_methods slm ON slm.session_id=s.id AND slm.account_id=a.id
  JOIN login_methods lm ON lm.id=slm.login_method_id AND lm.account_id=a.id AND lm.status='active'
  WHERE a.id=${account} AND s.id=${session} AND s.status='active' AND s.revoked_at IS NULL
  AND s.auth_strength='account-method-v1' AND s.idle_expires_at>${SQL_NOW}
  AND s.absolute_expires_at>${SQL_NOW}
  AND (${adminTime ? `${ACTIVE_ADMIN} AND ${freshPasskey(adminTime)}` : `${ACTIVE_ADMIN} OR ${ACTIVE_MEMBER}`}))`;

function withAdminWriteSession(db,actor,statement,...params) {
  const check = activeSession(`?${params.length+1}`,`?${params.length+2}`,`?${params.length+3}`);
  return first(db,statement(check),...params,actor.account_id,actor.session_id,new Date(Date.now()).toISOString());
}

async function getStudy(db,id) {
  const study = await first(db,`SELECT id,kind,title,purpose,baseline,min_hours minHours,max_hours maxHours,
    state,version,created_at createdAt FROM nexus_learning_studies WHERE id=?1`,id);
  if (!study) deny('NOT_FOUND',404);
  return study;
}

async function status(db,accountId) {
  const enrollments = await rows(query(db,`SELECT p.id, p.lesson_id lessonId, p.course_id courseId, p.locale,
    p.consent_at consentAt, s.title, s.id studyId, s.kind, s.state
    FROM nexus_learning_participants p JOIN nexus_learning_studies s ON s.id=p.study_id
    WHERE p.account_id=?1 AND ${activeParticipant} ORDER BY s.state='open' DESC,p.consent_at DESC`,accountId));
  return {enrollments};
}

async function join(db,actor,payload,now) {
  const current = await status(db,actor.account_id);
  if (current.enrollments.some(p => p.kind === 'research' && p.state === 'open')) deny('ANALYTICS_CONFLICT',409);
  const result = await query(db,`UPDATE nexus_learning_participants SET account_id=?2,
    invitation_hash=NULL, state='enrolled', consent_version=?3, consent_at=?4
    WHERE invitation_hash=?1 AND expires_at>?4 AND state='invited' AND account_id IS NULL
    AND EXISTS(SELECT 1 FROM nexus_learning_studies s WHERE s.id=study_id AND s.state='open')
    AND NOT EXISTS(SELECT 1 FROM nexus_learning_participants p JOIN nexus_learning_studies s ON s.id=p.study_id
      WHERE p.account_id=?2 AND ${activeParticipant} AND s.kind='research' AND s.state='open')
    AND ${activeSession('?2','?5')}`,await sha(payload.code),actor.account_id,CONSENT_VERSION,now,actor.session_id).run();
  if (!result.meta.changes) deny('ANALYTICS_INVITE_INVALID',409);
  return status(db,actor.account_id);
}

async function readInvitation(db,code,now) {
  const result=await first(db,`SELECT s.title,s.purpose,p.course_id courseId,p.lesson_id lessonId,
    p.locale,s.min_hours minHours,s.max_hours maxHours FROM nexus_learning_participants p
    JOIN nexus_learning_studies s ON s.id=p.study_id WHERE p.invitation_hash=?1 AND p.expires_at>?2
    AND p.state='invited' AND s.kind='research' AND s.state='open'`,await sha(code),now);
  if (!result) deny('ANALYTICS_INVITE_INVALID',409);
  return result;
}

async function ingest(env,actor,payload,now) {
  const {DB:db} = env;
  const member = await first(db,`SELECT p.course_id,p.lesson_id,p.locale,p.consent_at,s.kind
    FROM nexus_learning_participants p JOIN nexus_learning_studies s ON s.id=p.study_id
    WHERE p.id=?1 AND p.account_id=?2 AND ${activeParticipant} AND s.state='open'`,payload.participantId,actor.account_id);
  if (!member) deny('ANALYTICS_NOT_ENROLLED',403);
  const events = payload.events.filter(event => canonicalTopics[event.courseId].has(event.lessonId)
    && event.at >= Math.max(member.consent_at,now-EVENT_LIFETIME_MS)
    && event.at <= now+2*60000 && (member.kind === 'activity' || event.courseId === member.course_id
    && event.lessonId === member.lesson_id && event.locale === member.locale));
  const sent = new Set(events.map(event => event.id));
  const discarded = payload.events.filter(event => !sent.has(event.id)).map(event => event.id);
  if (!events.length) return {accepted:[],discarded};
  const check = `SELECT 1 FROM nexus_learning_participants p JOIN nexus_learning_studies s ON s.id=p.study_id
    WHERE p.id=?1 AND p.account_id=?2 AND ${activeParticipant} AND s.state='open'`;
  const commands = events.map(event => query(db,`INSERT OR IGNORE INTO nexus_learning_events
    (participant_id,event_id,stage,kind,outcome,happened_at,active_ms,help_level,course_id,lesson_id,locale)
    SELECT ?1,?4,?5,?6,?7,?8,?9,?10,?12,?13,?14 WHERE EXISTS(${check} AND p.consent_at<=?8)
    AND ${activeSession('?2','?3')}
    AND (SELECT count(*) FROM nexus_learning_events WHERE participant_id=?1)<?11`,
  payload.participantId,actor.account_id,actor.session_id,event.id,event.stage,event.kind,event.outcome,event.at,
  event.activeMs,event.helpLevel,MAX_EVENTS,event.courseId,event.lessonId,event.locale));
  if (member.kind === 'activity') commands.unshift(query(db,`DELETE FROM nexus_learning_events WHERE participant_id=?1
    AND happened_at<?3 AND EXISTS(${check} AND ${activeSession('?2','?4')})`,
  payload.participantId,actor.account_id,now-30*24*HOUR,actor.session_id));
  await atomic(env,commands);
  const receipts = await rows(query(db,`SELECT event_id id FROM nexus_learning_events
    WHERE participant_id=?1 AND event_id IN(${events.map((_,index) => '?'+(index+3)).join(',')})
    AND EXISTS(${check})`,payload.participantId,actor.account_id,...events.map(event => event.id)));
  if (receipts.length !== events.length) {
    if (!await first(db,check,payload.participantId,actor.account_id)) deny('ANALYTICS_NOT_ENROLLED',403);
    if (!await first(db,`SELECT 1 ok WHERE ${activeSession('?1','?2')}`,actor.account_id,actor.session_id)) deny('SESSION_REQUIRED',401);
    // A full queue acknowledges what was written before the study cap and discards only the rest.
    const accepted = new Set(receipts.map(row => row.id));
    discarded.push(...events.filter(event => !accepted.has(event.id)).map(event => event.id));
  }
  return {accepted:receipts.map(row => row.id),discarded};
}

async function invite(db,actor,payload,now) {
  const study = await getStudy(db,payload.studyId);
  if (study.state === 'closed' || study.kind !== 'research' || !canonicalTopics[payload.courseId].has(payload.lessonId)) deny('ANALYTICS_SLOT_UNAVAILABLE',409);
  const secret = 'nla_'+random();
  const expiry = now+7*24*HOUR;
  const result = await withAdminWriteSession(db,actor,check => `INSERT INTO nexus_learning_participants
    (id,study_id,invitation_hash,expires_at,course_id,lesson_id,locale,cohort,form)
    SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9
    WHERE ${check} AND EXISTS(SELECT 1 FROM nexus_learning_studies WHERE id=?2 AND state IN ('draft','open'))
      AND (SELECT count(*) FROM nexus_learning_participants WHERE study_id=?2 AND (state<>'invited' OR expires_at>?10))<?11
    RETURNING id`,crypto.randomUUID(),study.id,await sha(secret),expiry,payload.courseId,payload.lessonId,
  payload.locale,payload.group,payload.form,now,MAX_PARTICIPANTS);
  if (!result) deny('ANALYTICS_SLOT_UNAVAILABLE',409);
  return {participantId:result.id,code:secret,expiresAt:expiry};
}

async function observe(db,actor,payload,now) {
  const participant = await first(db,`SELECT p.form,p.consent_at consentAt,s.kind,s.state,s.min_hours minHours,s.max_hours maxHours
    FROM nexus_learning_participants p JOIN nexus_learning_studies s ON s.id=p.study_id
    WHERE p.id=?1 AND ${activeParticipant} AND s.kind='research'`,payload.participantId);
  if (!participant || participant.state !== 'open') deny('ANALYTICS_NOT_ENROLLED',403);
  if (payload.at < participant.consentAt || payload.at > now+2*60000) deny('ANALYTICS_WINDOW_INVALID',409);
  if (payload.session==='T1') {
    const previous=await first(db,`SELECT observed_at at FROM nexus_learning_presentations WHERE participant_id=?1
      AND session='T0' AND kind='first-unassisted' AND status IN ('observed','self-reported')`,payload.participantId);
    const elapsed=previous?(payload.at-previous.at)/HOUR:-1;
    if (payload.status==='missing' ? elapsed<=participant.maxHours : elapsed<participant.minHours || elapsed>participant.maxHours) {
      deny('ANALYTICS_WINDOW_INVALID',409);
    }
  }
  const form = payload.session === 'T1' ? oppositeForm(participant.form) : participant.form;
  const result = await withAdminWriteSession(db,actor,check => `INSERT OR IGNORE INTO nexus_learning_presentations
    (id,participant_id,session,kind,form,status,artifact_hash,observed_at,active_ms,pause_ms,help_level,attempts)
    SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12
    WHERE ${check} AND EXISTS(SELECT 1 FROM nexus_learning_participants p JOIN nexus_learning_studies s ON s.id=p.study_id
      WHERE p.id=?2 AND ${activeParticipant} AND s.state='open')
    AND (?3<>'T1' OR EXISTS(SELECT 1 FROM nexus_learning_presentations WHERE participant_id=?2
      AND session='T0' AND kind='first-unassisted' AND status IN ('observed','self-reported') AND observed_at<?8))
    AND (?4='first-unassisted' OR EXISTS(SELECT 1 FROM nexus_learning_presentations WHERE participant_id=?2
      AND session=?3 AND kind='first-unassisted' AND status IN ('observed','self-reported') AND observed_at<=?8))
    RETURNING id`,crypto.randomUUID(),payload.participantId,payload.session,payload.kind,form,payload.status,
  payload.artifactHash,payload.at,payload.activeMs,payload.pauseMs,payload.helpLevel,payload.attempts);
  if (!result) deny('ANALYTICS_CONFLICT',409);
  return {presentationId:result.id};
}

async function review(db,actor,payload) {
  const result = await withAdminWriteSession(db,actor,check => `INSERT OR IGNORE INTO nexus_learning_reviews
    (presentation_id,slot,reviewer_code,p,e,r,evidence_hash)
    SELECT ?1,?2,?3,?4,?5,?6,?7
    WHERE ${check} AND EXISTS(SELECT 1 FROM nexus_learning_presentations t JOIN nexus_learning_participants p ON p.id=t.participant_id
      JOIN nexus_learning_studies s ON s.id=p.study_id WHERE t.id=?1 AND ${activeParticipant}
      AND s.state='open' AND t.status IN ('observed','self-reported'))
    AND (?2<>'consensus' OR (SELECT count(*) FROM nexus_learning_reviews
      WHERE presentation_id=?1 AND slot IN ('one','two'))=2) RETURNING slot`,payload.presentationId,
  payload.slot,payload.reviewerCode,payload.score.p,payload.score.e,payload.score.r,payload.evidenceHash);
  if (!result) deny(payload.slot === 'consensus' ? 'ANALYTICS_REVIEW_REQUIRED' : 'ANALYTICS_CONFLICT',409);
  return {ok:true};
}

async function report(env,studyId) {
  const study = await getStudy(env.DB,studyId);
  const statements = [
    query(env.DB,`SELECT id,course_id courseId,lesson_id lessonId,locale,cohort AS "group",form,state,
      CASE WHEN state='invited' THEN expires_at END expiresAt FROM nexus_learning_participants
      WHERE study_id=?1 AND (state<>'invited' OR expires_at>?2) ORDER BY lesson_id,cohort,form,id`,study.id,Date.now()),
    query(env.DB,`SELECT x.id,x.participant_id participantId,x.session,x.kind,x.form,x.status,x.observed_at observedAt,
      x.active_ms activeMs,x.pause_ms pauseMs,x.help_level helpLevel,x.attempts,r.p,r.e,r.r,
      (SELECT count(*) FROM nexus_learning_reviews v WHERE v.presentation_id=x.id AND v.slot IN ('one','two')) reviews
      FROM nexus_learning_presentations x JOIN nexus_learning_participants p ON p.id=x.participant_id
      LEFT JOIN nexus_learning_reviews r ON r.presentation_id=x.id AND r.slot='consensus'
      WHERE p.study_id=?1 ORDER BY x.participant_id,x.observed_at,x.id`,study.id),
    query(env.DB,`SELECT e.participant_id participantId,sum(e.kind='stage-open') views,coalesce(sum(e.active_ms),0) activeMs,
      sum(e.kind='selfcheck') selfchecks,coalesce(sum(e.kind='selfcheck' AND e.outcome IN ('correct','pass')),0) correct,
      sum(e.kind='practice-run') runs,coalesce(sum(e.kind='practice-run' AND e.outcome IN ('fail','compile-error','runtime-error')),0) failures,
      sum(e.kind='hint') hints,sum(e.kind='completion') studied
      FROM nexus_learning_events e JOIN nexus_learning_participants p ON p.id=e.participant_id WHERE p.study_id=?1
      GROUP BY e.participant_id ORDER BY e.participant_id`,study.id)
  ];
  // D1 batch holds a single snapshot, including concurrent revocation.
  const [participants,presentations,activity] = await env.DB.batch(statements);
  return {study,participants:participants.results,presentations:presentations.results,activity:activity.results};
}

async function activityReport(db,now) {
  const limit = 450;
  const topics = await rows(query(db,`SELECT e.course_id courseId,e.lesson_id lessonId,e.locale,
    count(DISTINCT e.participant_id) participants,sum(e.kind='stage-open') views,coalesce(sum(e.active_ms),0) activeMs,
    sum(e.kind='selfcheck') selfchecks,coalesce(sum(e.kind='selfcheck' AND e.outcome IN ('correct','pass')),0) correct,
    sum(e.kind='practice-run') runs,coalesce(sum(e.kind='practice-run' AND e.outcome IN ('fail','compile-error','runtime-error')),0) failures,
    sum(e.kind='hint') hints,sum(e.kind='completion') studied
    FROM nexus_learning_events e JOIN nexus_learning_participants p ON p.id=e.participant_id
    WHERE p.study_id=?1 AND ${activeParticipant} AND e.happened_at>=?2
    GROUP BY e.course_id,e.lesson_id,e.locale ORDER BY e.course_id,e.lesson_id,e.locale LIMIT ?3`,
  ACTIVITY_ID,now-30*24*HOUR,limit+1));
  return {topics:topics.slice(0,limit),truncated:topics.length>limit};
}

export async function learningAnalyticsOperation(env,value,{requireAdmin}) {
  if (env.LEARNING_ANALYTICS_ENABLED === 'false') deny('ANALYTICS_UNAVAILABLE',503);
  if (value.method !== 'POST' || !validAnalyticsRequest(value.payload)) deny('INVALID_INPUT');
  const {actor,payload} = value, {DB:db} = env, now = Date.now();
  // The existing Worker settings remain pinned across a release and its rollback.
  if (!await first(db,"SELECT 1 ready FROM sqlite_schema WHERE type='trigger' AND name='nexus_learning_privacy_unlink'")) {
    deny('ANALYTICS_UNAVAILABLE',503);
  }
  if (payload.phase === 'status') return status(db,actor.account_id);
  if (payload.phase === 'invitation') return readInvitation(db,payload.code,now);
  if (payload.phase === 'activity-opt-in') {
    await query(db,`INSERT OR IGNORE INTO nexus_learning_participants
      (id,study_id,account_id,expires_at,state,consent_version,consent_at)
      SELECT ?1,?2,?3,0,'enrolled',?4,?5 WHERE ${activeSession('?3','?6')}`,
    crypto.randomUUID(),ACTIVITY_ID,actor.account_id,CONSENT_VERSION,now,actor.session_id).run();
    const result = await status(db,actor.account_id);
    if (!result.enrollments.some(row => row.kind === 'activity')) deny('SESSION_REQUIRED',401);
    return result;
  }
  if (payload.phase === 'join') return join(db,actor,payload,now);
  if (payload.phase === 'ingest') return ingest(env,actor,payload,now);
  if (payload.phase === 'withdraw') {
    const result = await query(db,`UPDATE nexus_learning_participants SET account_id=NULL
      WHERE id=?1 AND account_id=?2 AND state='enrolled' AND ${activeSession('?2','?3')}`,
    payload.participantId,actor.account_id,actor.session_id).run();
    if (!result.meta.changes) deny('ANALYTICS_NOT_ENROLLED',403);
    return status(db,actor.account_id);
  }
  await requireAdmin(env,actor,!['admin-list','admin-study','admin-activity'].includes(payload.phase));
  switch (payload.phase) {
    case 'admin-list': return {studies:await rows(query(db,`SELECT id,kind,title,state,version FROM nexus_learning_studies
      WHERE kind='research' ORDER BY created_at DESC,id LIMIT ${MAX_STUDIES}`))};
    case 'admin-activity':
    case 'admin-activity-export': return activityReport(db,now);
    case 'admin-study':
    case 'admin-export': return report(env,payload.studyId);
    case 'admin-blind': {
      await getStudy(db,payload.studyId);
      const items = await rows(query(db,`SELECT x.id presentationId,x.form,x.artifact_hash artifactHash
        FROM nexus_learning_presentations x JOIN nexus_learning_participants p ON p.id=x.participant_id
        WHERE p.study_id=?1 AND x.artifact_hash IS NOT NULL ORDER BY x.id`,payload.studyId));
      return {items};
    }
    case 'admin-create-study': {
      const earlier = await withAdminWriteSession(db,actor,check => `SELECT id FROM nexus_learning_studies
        WHERE request_id=?1 AND ${check}`,payload.requestId);
      if (earlier) return {studyId:earlier.id};
      const id = crypto.randomUUID();
      const created = await withAdminWriteSession(db,actor,check => `INSERT OR IGNORE INTO nexus_learning_studies
        (id,kind,title,purpose,baseline,min_hours,max_hours,request_id,created_at)
        SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9 WHERE ${check}
        AND (SELECT count(*) FROM nexus_learning_studies WHERE kind='research')<?10
        RETURNING id`,id,'research',payload.title,payload.purpose,payload.baseline,payload.minHours,
      payload.maxHours,payload.requestId,now,MAX_STUDIES);
      if (!created) {
        const existing = await withAdminWriteSession(db,actor,check => `SELECT id FROM nexus_learning_studies
          WHERE (request_id=?1 OR id=?2) AND ${check}`,payload.requestId,id);
        if (!existing) deny('ANALYTICS_CONFLICT',409);
        return {studyId:existing.id};
      }
      return {studyId:created.id};
    }
    case 'admin-state': {
      const result = await withAdminWriteSession(db,actor,check => `UPDATE nexus_learning_studies SET state=?1,version=version+1
        WHERE id=?2 AND version=?3 AND ${check}
        AND kind='research' AND (state='draft' AND ?1='open' OR state='open' AND ?1='closed')
        RETURNING id`,payload.state,payload.studyId,payload.version);
      if (!result) deny('ANALYTICS_CONFLICT',409);
      return {ok:true};
    }
    case 'admin-invite': return invite(db,actor,payload,now);
    case 'admin-observe': return observe(db,actor,payload,now);
    case 'admin-review': return review(db,actor,payload);
    default: deny('INVALID_INPUT');
  }
}
