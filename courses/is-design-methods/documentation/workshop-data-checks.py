"""Execute the M4 verification scenarios on temporary in-memory SQLite databases."""

from contextlib import closing
from pathlib import Path
import sqlite3
import sys


def script(folder, name):
    return (folder / name).read_text(encoding="utf-8")


def open_model(folder):
    db = sqlite3.connect(":memory:")
    db.executescript(script(folder, "workshop-data-model.sql"))
    assert db.execute("PRAGMA foreign_keys").fetchone() == (1,)
    db.executescript(script(folder, "workshop-data-fixture.sql"))
    return db


def register(db, number, reporter, key, asset, description):
    with db:
        existing = db.execute(
            "SELECT request_id, asset_code, description FROM request "
            "WHERE reporter_id = ? AND operation_key = ?", (reporter, key)
        ).fetchone()
        if existing:
            if existing[1:] != (asset, description):
                raise ValueError("changed fields under the same operation key")
            return existing[0]
        db.execute("INSERT INTO request VALUES (?, ?, ?, ?, ?)",
                   (number, reporter, key, asset, description))
        db.execute("INSERT INTO dispatch_job VALUES (?, 'PENDING', NULL)", (number,))
    return number


def observe(db, request_id, outcome, evidence):
    db.execute("INSERT INTO dispatch_observation(request_id, outcome, evidence_ref) VALUES (?, ?, ?)",
               (request_id, outcome, evidence))


def confirm(db, request_id):
    db.execute("UPDATE dispatch_job SET status = 'ACCEPTED', accepted_at = ? WHERE request_id = ?",
               ("2026-12-01T12:00:00Z", request_id))


def rejected(code, action):
    try:
        action()
    except sqlite3.IntegrityError as error:
        assert error.sqlite_errorname == code, (code, error.sqlite_errorname)
        return
    raise AssertionError("expected " + code)


BASE = ("R-101", "staff-a", "K-7", "A-17", "Unusual noise")
OTHER = ("R-102", "staff-b", "K-7", "A-18", "Unusual noise")


def check_registration(db, _folder):
    assert register(db, *BASE) == "R-101"
    assert register(db, "R-109", *BASE[1:]) == "R-101"
    assert register(db, *OTHER) == "R-102"
    for asset, description in [("A-18", BASE[-1]), ("A-17", "Different description")]:
        try:
            register(db, "R-109", "staff-a", "K-7", asset, description)
        except ValueError:
            pass
        else:
            raise AssertionError("changed fields under the same key must conflict")
    assert db.execute("SELECT asset_code, description FROM request WHERE request_id='R-101'").fetchone() == BASE[-2:]
    assert db.execute("SELECT request_id, status FROM dispatch_job ORDER BY request_id").fetchall() == [
        ("R-101", "PENDING"), ("R-102", "PENDING")
    ]


def check_foreign_key(db, _folder):
    for data in [
        ("R-101", "missing-user", "K-7", "A-17", "Noise"),
        ("R-101", "staff-a", "K-7", "missing-asset", "Noise"),
    ]:
        rejected("SQLITE_CONSTRAINT_FOREIGNKEY", lambda: db.execute("INSERT INTO request VALUES (?, ?, ?, ?, ?)", data))
    rejected("SQLITE_CONSTRAINT_FOREIGNKEY", lambda: observe(db, "missing-job", "UNKNOWN", "timeout"))
    assert db.execute("SELECT count(*) FROM request").fetchone() == (0,)


def check_unique(db, _folder):
    register(db, *BASE)
    rejected("SQLITE_CONSTRAINT_UNIQUE",
             lambda: db.execute("INSERT INTO request VALUES (?, ?, ?, ?, ?)", ("R-109", *BASE[1:])))
    rejected("SQLITE_CONSTRAINT_PRIMARYKEY",
             lambda: db.execute("INSERT INTO dispatch_job VALUES ('R-101', 'PENDING', NULL)"))
    assert register(db, *OTHER) == "R-102"


def check_required(db, _folder):
    for index in (0, 1, 2, 3, 4):
        data = list(BASE)
        data[index] = None
        rejected("SQLITE_CONSTRAINT_NOTNULL", lambda: db.execute("INSERT INTO request VALUES (?, ?, ?, ?, ?)", data))
    register(db, *BASE)
    assert db.execute("SELECT accepted_at FROM dispatch_job").fetchone() == (None,)


def check_domains(db, _folder):
    register(db, *BASE)
    rejected("SQLITE_CONSTRAINT_CHECK", lambda: db.execute("UPDATE dispatch_job SET status='SENT'"))
    rejected("SQLITE_CONSTRAINT_CHECK",
             lambda: db.execute("UPDATE dispatch_job SET accepted_at='2026-12-01T12:00:00Z'"))
    rejected("SQLITE_CONSTRAINT_CHECK", lambda: observe(db, "R-101", "READ", "message"))
    rejected("SQLITE_CONSTRAINT_CHECK", lambda: observe(db, "R-101", "ACKNOWLEDGED", " "))
    observe(db, "R-101", "UNKNOWN", "timeout-01")
    assert db.execute("SELECT status FROM dispatch_job").fetchone() == ("PENDING",)


def check_history(db, _folder):
    register(db, *BASE)
    with db:
        observe(db, "R-101", "REJECTED_BEFORE_ACCEPTANCE", "outage-01")
        observe(db, "R-101", "UNKNOWN", "timeout-01")
        assert db.execute("SELECT status FROM dispatch_job").fetchone() == ("PENDING",)
        assert db.execute("SELECT request_id FROM request").fetchone() == ("R-101",)
        observe(db, "R-101", "ACKNOWLEDGED", "ack-01")
        confirm(db, "R-101")
    assert db.execute("SELECT status, accepted_at FROM dispatch_job").fetchone() == (
        "ACCEPTED", "2026-12-01T12:00:00Z")
    rejected("SQLITE_CONSTRAINT_TRIGGER", lambda: db.execute("UPDATE dispatch_observation SET evidence_ref='other'"))
    rejected("SQLITE_CONSTRAINT_TRIGGER", lambda: db.execute("DELETE FROM dispatch_observation"))
    rejected("SQLITE_CONSTRAINT_TRIGGER", lambda: db.execute(
        "INSERT OR REPLACE INTO dispatch_observation VALUES (1, 'R-101', 'UNKNOWN', 'other')"))
    assert db.execute("SELECT outcome, evidence_ref FROM dispatch_observation ORDER BY observation_id").fetchall() == [
        ("REJECTED_BEFORE_ACCEPTANCE", "outage-01"), ("UNKNOWN", "timeout-01"), ("ACKNOWLEDGED", "ack-01")]


def check_boundary(db, _folder):
    register(db, *BASE)
    projection = db.execute("SELECT * FROM provider_request")
    assert [column[0] for column in projection.description] == ["requestNumber"]
    assert projection.fetchall() == [("R-101",)]
    counterexample = db.execute(
        "SELECT request_id AS requestNumber, asset_code FROM request")
    assert [column[0] for column in counterexample.description] == ["requestNumber", "asset_code"]


def check_import(db, folder):
    with closing(sqlite3.connect(":memory:")) as flat:
        flat.executescript(script(folder, "workshop-flat-model.sql"))
        # One update leaves another row for the same request unchanged.
        with flat:
            flat.execute("UPDATE flat_log SET description='Changed' WHERE row_id=1")
            assert flat.execute(
                "SELECT count(DISTINCT description) FROM flat_log WHERE request_id='R-101'"
            ).fetchone() == (2,)
            flat.execute("UPDATE flat_log SET description='Unusual noise' WHERE row_id=1")
        rows = flat.execute("SELECT * FROM flat_log ORDER BY row_id").fetchall()

    reports = {}
    approved_rows = []
    held_rows = []
    for row_id, number, reporter, key, asset, description, outcome, evidence in rows:
        identity = (reporter, key)
        snapshot = (number, asset, description)
        if identity in reports and reports[identity] != snapshot:
            held_rows.append(row_id)
            continue
        reports[identity] = snapshot
        approved_rows.append((number, reporter, key, asset, description, outcome, evidence))
    # In this exercise rows 1–3 have been checked against the original register.
    # The contradictory row is held for review, not treated as a new observation.
    assert held_rows == [4]
    for number, reporter, key, asset, description, outcome, evidence in approved_rows:
        register(db, number, reporter, key, asset, description)
        with db:
            observe(db, number, outcome, evidence)
            if outcome == "ACKNOWLEDGED":
                confirm(db, number)
    assert db.execute("SELECT request_id, asset_code FROM request ORDER BY request_id").fetchall() == [
        ("R-101", "A-17"), ("R-102", "A-18")]
    assert db.execute("SELECT request_id, status FROM dispatch_job ORDER BY request_id").fetchall() == [
        ("R-101", "ACCEPTED"), ("R-102", "PENDING")]
    assert db.execute("SELECT count(*) FROM dispatch_observation").fetchone() == (3,)


def check_atomicity_and_evidence(db, _folder):
    register(db, *BASE)
    register(db, *OTHER)
    with db:
        observe(db, "R-102", "ACKNOWLEDGED", "ack-02")
        confirm(db, "R-102")
        observe(db, "R-101", "UNKNOWN", "timeout-01")
    rejected("SQLITE_CONSTRAINT_TRIGGER", lambda: confirm(db, "R-101"))
    db.rollback()

    def fail_registration():
        with db:
            db.execute("INSERT INTO request VALUES ('R-103', 'staff-a', 'K-8', 'A-17', 'Noise')")
            db.execute("INSERT INTO dispatch_job VALUES ('R-103', 'ACCEPTED', '2026-12-01T12:00:00Z')")

    rejected("SQLITE_CONSTRAINT_TRIGGER", fail_registration)
    assert db.execute("SELECT request_id, status FROM dispatch_job ORDER BY request_id").fetchall() == [
        ("R-101", "PENDING"), ("R-102", "ACCEPTED")]
    assert db.execute("SELECT count(*) FROM request WHERE request_id='R-103'").fetchone() == (0,)


CHECKS = (
    check_registration, check_foreign_key, check_unique, check_required,
    check_domains, check_history, check_boundary, check_import, check_atomicity_and_evidence,
)


def main(folder):
    if not __debug__:
        raise SystemExit("Run the checks without Python -O.")
    print(f"SQLite {sqlite3.sqlite_version} (in memory; sequential scenarios)")
    for number, check in enumerate(CHECKS, 1):
        with closing(open_model(folder)) as db:
            check(db, folder)
            assert db.execute("PRAGMA foreign_key_check").fetchall() == []
            assert db.execute("PRAGMA integrity_check").fetchone() == ("ok",)
        print(f"MD-{number:02d} PASS {check.__name__.removeprefix('check_')}")


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent)
