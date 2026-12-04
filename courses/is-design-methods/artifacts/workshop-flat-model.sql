-- An intentionally flawed imported log. Load into an empty SQLite database.
-- The final two rows share a supposed identity but disagree on the equipment.
CREATE TABLE flat_log (
    row_id INTEGER PRIMARY KEY,
    request_id TEXT NOT NULL,
    reporter_id TEXT NOT NULL,
    operation_key TEXT NOT NULL,
    asset_code TEXT NOT NULL,
    description TEXT NOT NULL,
    outcome TEXT NOT NULL,
    evidence_ref TEXT NOT NULL
);

INSERT INTO flat_log VALUES
    (1, 'R-101', 'staff-a', 'K-7', 'A-17', 'Unusual noise', 'REJECTED_BEFORE_ACCEPTANCE', 'outage-01'),
    (2, 'R-101', 'staff-a', 'K-7', 'A-17', 'Unusual noise', 'ACKNOWLEDGED', 'ack-01'),
    (3, 'R-102', 'staff-b', 'K-7', 'A-18', 'Unusual noise', 'UNKNOWN', 'timeout-02'),
    (4, 'R-101', 'staff-a', 'K-7', 'A-18', 'Unusual noise', 'UNKNOWN', 'conflicting-row-04');
