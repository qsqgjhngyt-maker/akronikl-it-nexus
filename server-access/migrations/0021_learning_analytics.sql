CREATE TABLE nexus_learning_studies (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK(kind IN ('activity','research')),
  title TEXT NOT NULL CHECK(length(title) BETWEEN 1 AND 120),
  purpose TEXT NOT NULL CHECK(length(purpose) BETWEEN 1 AND 500),
  baseline TEXT NOT NULL CHECK(length(baseline)=40),
  min_hours INTEGER NOT NULL CHECK(min_hours BETWEEN 1 AND 720),
  max_hours INTEGER NOT NULL CHECK(max_hours BETWEEN min_hours AND 720),
  state TEXT NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','open','closed')),
  version INTEGER NOT NULL DEFAULT 1,
  request_id TEXT NOT NULL UNIQUE,
  created_at INTEGER NOT NULL
);

INSERT INTO nexus_learning_studies(id,kind,title,purpose,baseline,min_hours,max_hours,state,request_id,created_at)
VALUES('nexus-learning-activity','activity','Учебная статистика Nexus',
  'Измерение использования уроков','d78d7c16fb2662cd39c58da0bdea4d09fda82943',1,1,'open','nexus-learning-activity',0);

CREATE TABLE nexus_learning_participants (
  id TEXT PRIMARY KEY,
  study_id TEXT NOT NULL REFERENCES nexus_learning_studies(id) ON DELETE CASCADE,
  account_id TEXT REFERENCES account_subjects(id) ON DELETE SET NULL,
  invitation_hash TEXT UNIQUE,
  expires_at INTEGER NOT NULL,
  course_id TEXT CHECK(course_id IN ('cpp','c','onec','1c-enterprise')),
  lesson_id TEXT,
  locale TEXT CHECK(locale IN ('ru','en')),
  cohort TEXT CHECK(cohort IN ('A','B','C','control')),
  form TEXT CHECK(form IN ('X','Y')),
  state TEXT NOT NULL DEFAULT 'invited' CHECK(state IN ('invited','enrolled','withdrawn')),
  consent_version TEXT,
  consent_at INTEGER,
  UNIQUE(study_id,account_id)
);
CREATE INDEX nexus_learning_active_account ON nexus_learning_participants(account_id) WHERE state='enrolled';
CREATE INDEX nexus_learning_participants_study ON nexus_learning_participants(study_id,lesson_id,cohort,form);

CREATE TABLE nexus_learning_events (
  participant_id TEXT NOT NULL REFERENCES nexus_learning_participants(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL,
  course_id TEXT NOT NULL CHECK(course_id IN ('cpp','c','onec','1c-enterprise')),
  lesson_id TEXT NOT NULL,
  locale TEXT NOT NULL CHECK(locale IN ('ru','en')),
  stage TEXT NOT NULL,
  kind TEXT NOT NULL,
  outcome TEXT,
  happened_at INTEGER NOT NULL,
  active_ms INTEGER,
  help_level INTEGER,
  PRIMARY KEY (participant_id,event_id)
);

CREATE TABLE nexus_learning_presentations (
  id TEXT PRIMARY KEY,
  participant_id TEXT NOT NULL REFERENCES nexus_learning_participants(id) ON DELETE CASCADE,
  session TEXT NOT NULL CHECK(session IN ('baseline','T0','T1')),
  kind TEXT NOT NULL CHECK(kind IN ('first-unassisted','after-help')),
  form TEXT NOT NULL CHECK(form IN ('X','Y')),
  status TEXT NOT NULL CHECK(status IN ('observed','self-reported','environment-failure','missing')),
  artifact_hash TEXT,
  observed_at INTEGER NOT NULL,
  active_ms INTEGER NOT NULL,
  pause_ms INTEGER NOT NULL,
  help_level INTEGER NOT NULL,
  attempts INTEGER NOT NULL,
  UNIQUE(participant_id,session,kind)
);

CREATE TABLE nexus_learning_reviews (
  presentation_id TEXT NOT NULL REFERENCES nexus_learning_presentations(id) ON DELETE CASCADE,
  slot TEXT NOT NULL CHECK(slot IN ('one','two','consensus')),
  reviewer_code TEXT,
  p INTEGER NOT NULL CHECK(p BETWEEN 0 AND 2),
  e INTEGER NOT NULL CHECK(e BETWEEN 0 AND 2),
  r INTEGER NOT NULL CHECK(r BETWEEN 0 AND 2),
  evidence_hash TEXT NOT NULL CHECK(length(evidence_hash)=64),
  PRIMARY KEY (presentation_id,slot),
  UNIQUE(presentation_id,reviewer_code)
);

-- The same cleanup covers withdrawal and an existing Account hard delete.
CREATE TRIGGER nexus_learning_privacy_unlink
AFTER UPDATE OF account_id ON nexus_learning_participants
WHEN OLD.account_id IS NOT NULL AND NEW.account_id IS NULL
BEGIN
  DELETE FROM nexus_learning_events WHERE participant_id=NEW.id;
  DELETE FROM nexus_learning_presentations WHERE participant_id=NEW.id;
  UPDATE nexus_learning_participants SET state='withdrawn',consent_version=NULL,
    consent_at=NULL,invitation_hash=NULL WHERE id=NEW.id;
  DELETE FROM nexus_learning_participants WHERE id=NEW.id AND study_id='nexus-learning-activity';
END;
