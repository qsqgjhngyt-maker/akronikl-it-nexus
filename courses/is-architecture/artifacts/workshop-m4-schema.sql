CREATE TABLE account (
    account_id TEXT PRIMARY KEY NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('EMPLOYEE', 'COORDINATOR', 'TECHNICIAN'))
);

CREATE TABLE equipment (
    asset_code TEXT PRIMARY KEY NOT NULL
);

CREATE TRIGGER equipment_code_immutable
BEFORE UPDATE OF asset_code ON equipment
WHEN NEW.asset_code <> OLD.asset_code
BEGIN
    SELECT RAISE(ABORT, 'equipment code is immutable');
END;

CREATE TABLE request (
    request_id TEXT PRIMARY KEY NOT NULL,
    reporter_id TEXT NOT NULL REFERENCES account (account_id),
    operation_key TEXT NOT NULL,
    asset_code TEXT NOT NULL REFERENCES equipment (asset_code),
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'ASSIGNED', 'CLOSED')),
    assignee_id TEXT REFERENCES account (account_id),
    version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
    UNIQUE (reporter_id, operation_key),
    CHECK (
        (status = 'NEW' AND assignee_id IS NULL)
        OR (status IN ('ASSIGNED', 'CLOSED') AND assignee_id IS NOT NULL)
    )
) STRICT;

CREATE TABLE dispatch_job (
    request_id TEXT PRIMARY KEY NOT NULL REFERENCES request (request_id),
    status TEXT NOT NULL CHECK (status IN ('PENDING', 'ACCEPTED')),
    accepted_at TEXT,
    CHECK (
        (status = 'PENDING' AND accepted_at IS NULL)
        OR (status = 'ACCEPTED' AND accepted_at IS NOT NULL)
    )
);
