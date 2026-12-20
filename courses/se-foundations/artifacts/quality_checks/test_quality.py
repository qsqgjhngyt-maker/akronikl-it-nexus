"""Check three observable contracts in both M4 archives."""

from contextlib import closing
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
DESCRIPTION = "Panel vibration"
REQUEST = {"equipmentCode": "A-17", "description": DESCRIPTION}


class ServiceDeskQualityChecks(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.db = Path(directory.name) / "quality.db"
        self.assertEqual(self.cli("init"), (0, {"status": "initialized"}))

    def cli(self, *args, request=None):
        result = subprocess.run(
            [sys.executable, "-B", "-m", "service_desk", "--db", str(self.db), *args],
            cwd=ROOT,
            encoding="utf-8",
            input=json.dumps(request) if request is not None else None,
            capture_output=True,
            timeout=15,
            check=False,
        )
        self.assertEqual(result.stderr, "")
        return result.returncode, json.loads(result.stdout)

    def register(self, key, request=REQUEST):
        return self.cli("register", "--employee", "staff-a", "--key", key, request=request)

    def rows(self, query, *params):
        with closing(sqlite3.connect(self.db.resolve().as_uri() + "?mode=ro", uri=True)) as connection:
            return connection.execute(query, params).fetchall()

    def test_d01_lookup_preserves_trailing_zero(self):
        for number in range(101, 111):
            self.assertEqual(self.register(f"QUALITY-{number}"),
                             (0, {"status": "registered", "number": f"R-{number}"}))
        self.assertEqual(self.rows("SELECT description FROM request WHERE request_id = ?", "R-110"),
                         [(DESCRIPTION,)])
        self.assertEqual(self.cli("find", "R-110"),
                         (0, {"status": "found", "request": {"number": "R-110", **REQUEST}}))

    def test_d02_changed_description_with_same_key_is_conflict(self):
        self.assertEqual(self.register("QUALITY"), (0, {"status": "registered", "number": "R-101"}))
        reply = self.register("QUALITY", {**REQUEST, "description": DESCRIPTION + " "})
        self.assertEqual(self.rows("SELECT request_id, description FROM request"), [("R-101", DESCRIPTION)])
        self.assertEqual(self.rows("SELECT request_id, status FROM dispatch_job"), [("R-101", "PENDING")])
        self.assertEqual(reply, (2, {"status": "key_conflict"}))

    def test_d03_unknown_keeps_its_own_label_after_refusal(self):
        self.assertEqual(self.register("QUALITY"), (0, {"status": "registered", "number": "R-101"}))
        refusal = "REJECTED_BEFORE_ACCEPTANCE"
        self.assertEqual(self.cli("observe", "R-101", refusal),
                         (0, {"status": "recorded", "observation": refusal, "dispatchStatus": "PENDING"}))
        reply = self.cli("observe", "R-101", "UNKNOWN")
        self.assertEqual(self.rows("SELECT outcome FROM dispatch_observation ORDER BY observation_id"),
                         [(refusal,), ("UNKNOWN",)])
        self.assertEqual(self.rows("SELECT status FROM dispatch_job WHERE request_id = ?", "R-101"), [("PENDING",)])
        self.assertEqual(reply, (0, {"status": "recorded", "observation": "UNKNOWN", "dispatchStatus": "PENDING"}))
