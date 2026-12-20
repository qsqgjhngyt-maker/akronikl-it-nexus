-- M4. Local teaching projection for R1-R4. Load into an empty SQLite database.
PRAGMA foreign_keys = ON;

CREATE TABLE account (
    account_id TEXT PRIMARY KEY NOT NULL
) STRICT;

CREATE TABLE equipment (
    asset_code TEXT PRIMARY KEY NOT NULL
) STRICT;

CREATE TABLE request (
    request_id TEXT PRIMARY KEY NOT NULL,
    reporter_id TEXT NOT NULL REFERENCES account(account_id),
    operation_key TEXT NOT NULL,
    asset_code TEXT NOT NULL REFERENCES equipment(asset_code),
    description TEXT NOT NULL,
    UNIQUE (reporter_id, operation_key)
) STRICT;

CREATE INDEX request_by_asset ON request(asset_code);

CREATE TABLE dispatch_job (
    request_id TEXT PRIMARY KEY NOT NULL REFERENCES request(request_id),
    status TEXT NOT NULL CHECK (status IN ('PENDING', 'ACCEPTED')),
    accepted_at TEXT,
    CHECK (
        (status = 'PENDING' AND accepted_at IS NULL)
        OR (status = 'ACCEPTED' AND accepted_at IS NOT NULL AND length(trim(accepted_at)) > 0)
    )
) STRICT;

CREATE TABLE dispatch_observation (
    observation_id INTEGER PRIMARY KEY,
    request_id TEXT NOT NULL REFERENCES dispatch_job(request_id),
    outcome TEXT NOT NULL CHECK (outcome IN ('REJECTED_BEFORE_ACCEPTANCE', 'UNKNOWN', 'ACKNOWLEDGED')),
    evidence_ref TEXT NOT NULL CHECK (length(trim(evidence_ref)) > 0)
) STRICT;

-- A new job starts pending. Later acceptance requires evidence for that job.
CREATE TRIGGER dispatch_starts_pending
BEFORE INSERT ON dispatch_job
WHEN NEW.status = 'ACCEPTED'
BEGIN
    SELECT RAISE(ABORT, 'start the job in PENDING');
END;

CREATE TRIGGER dispatch_acknowledgement
BEFORE UPDATE OF status, accepted_at ON dispatch_job
WHEN NEW.status = 'ACCEPTED' AND NOT EXISTS (
    SELECT 1 FROM dispatch_observation
    WHERE request_id = NEW.request_id AND outcome = 'ACKNOWLEDGED'
)
BEGIN
    SELECT RAISE(ABORT, 'acknowledgement required for this job');
END;

-- History is append-only within this teaching schema, including replacement.
CREATE TRIGGER observation_no_replace
BEFORE INSERT ON dispatch_observation
WHEN EXISTS (SELECT 1 FROM dispatch_observation WHERE observation_id = NEW.observation_id)
BEGIN
    SELECT RAISE(ABORT, 'keep the original observation');
END;

CREATE TRIGGER observation_no_update
BEFORE UPDATE ON dispatch_observation
BEGIN
    SELECT RAISE(ABORT, 'append a new observation');
END;

CREATE TRIGGER observation_no_delete
BEFORE DELETE ON dispatch_observation
BEGIN
    SELECT RAISE(ABORT, 'keep observation history');
END;

-- Projection at the provider boundary. No network requests are made.
CREATE VIEW provider_request AS
SELECT request_id AS requestNumber FROM dispatch_job;
