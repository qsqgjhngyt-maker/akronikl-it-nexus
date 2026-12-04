"""File-backed storage for a synthetic workshop."""

from contextlib import closing
from pathlib import Path
import sqlite3

DATA = Path(__file__).with_name("data")


def initialize(path):
    schema = (DATA / "workshop-data-model.sql").read_text(encoding="utf-8")
    fixture = (DATA / "workshop-data-fixture.sql").read_text(encoding="utf-8")
    with path.open("xb"):
        pass
    try:
        with closing(connect(path)) as connection:
            connection.executescript("BEGIN IMMEDIATE;\n" + schema + "\n" + fixture + "\nCOMMIT;")
    except sqlite3.Error:
        path.unlink()
        raise


def connect(path):
    connection = sqlite3.connect(path.resolve().as_uri() + "?mode=rw", uri=True)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def register(connection, employee, key, equipment, description):
    with connection:
        # Serialize the read, allocation and two writes in the local database.
        connection.execute("BEGIN IMMEDIATE")
        if connection.execute("SELECT 1 FROM account WHERE account_id = ?", (employee,)).fetchone() is None:
            return "unknown_employee", None
        existing = connection.execute(
            "SELECT request_id, asset_code, description FROM request WHERE reporter_id = ? AND operation_key = ?",
            (employee, key),
        ).fetchone()
        if existing is not None:
            if (existing["asset_code"], existing["description"]) != (equipment, description):
                return "key_conflict", None
            return "replay", existing["request_id"]
        if connection.execute("SELECT 1 FROM equipment WHERE asset_code = ?", (equipment,)).fetchone() is None:
            return "unknown_equipment", None
        next_number = connection.execute(
            "SELECT COALESCE(MAX(CAST(substr(request_id, 3) AS INTEGER)), 100) + 1 FROM request"
        ).fetchone()[0]
        number = f"R-{next_number}"
        connection.execute(
            "INSERT INTO request(request_id, reporter_id, operation_key, asset_code, description) VALUES (?, ?, ?, ?, ?)",
            (number, employee, key, equipment, description),
        )
        connection.execute("INSERT INTO dispatch_job(request_id, status) VALUES (?, 'PENDING')", (number,))
    # The context manager commits successfully before this result is published.
    return "registered", number


def lookup(connection, number):
    row = connection.execute(
        "SELECT request_id AS number, asset_code AS equipmentCode, description FROM request WHERE request_id = ?",
        (number,),
    ).fetchone()
    return dict(row) if row is not None else None


def provider_payload(connection, number):
    row = connection.execute("SELECT * FROM provider_request WHERE requestNumber = ?", (number,)).fetchone()
    return dict(row) if row is not None else None


def record_dispatch_observation(connection, number, outcome):
    with connection:
        connection.execute("BEGIN IMMEDIATE")
        job = connection.execute(
            "SELECT request_id, status FROM dispatch_job WHERE request_id = ?", (number,)
        ).fetchone()
        if job is None:
            return None
        connection.execute(
            "INSERT INTO dispatch_observation(request_id, outcome, evidence_ref) VALUES (?, ?, ?)",
            (number, outcome, "local teaching simulation"),
        )
    return {"observation": outcome, "dispatchStatus": job["status"]}
