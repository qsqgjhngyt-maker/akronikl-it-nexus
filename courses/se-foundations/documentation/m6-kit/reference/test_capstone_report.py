"""Run focal capstone checks against the unchanged M5 release in new processes."""

from contextlib import closing
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

ROOT = Path(__file__).resolve().parents[1]


class EquipmentReportTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.lab = Path(folder.name) / "lab"
        self.database = self.lab / "data.sqlite3"
        self.assertEqual(self.release("install", "packages/service-desk-1.1.2.zip")[0], 0)
        self.assertEqual(self.release("activate", "1.1.2")[0], 0)
        self.assertEqual(self.release("run", "init"), (0, {"status": "initialized"}))

    def invoke(self, script, *args, body=None):
        result = subprocess.run(
            [sys.executable, "-B", script, *map(str, args)],
            cwd=ROOT, encoding="utf-8", input=json.dumps(body) if body is not None else None,
            capture_output=True, check=False, timeout=30,
        )
        self.assertEqual(result.stderr, "")
        return result.returncode, json.loads(result.stdout)

    def release(self, *args, body=None):
        return self.invoke("release_lab.py", "--lab", self.lab, *args, body=body)

    def register(self, equipment, key):
        return self.release("run", "register", "--employee", "staff-a", "--key", key,
                            body={"equipmentCode": equipment, "description": "Synthetic equipment check"})

    def report(self, equipment):
        return self.invoke("capstone_report.py", "--db", self.database, "--equipment", equipment)

    def test_reports_only_selected_equipment_and_does_not_change_database(self):
        self.assertEqual(self.register("A-17", "A")[0], 0)
        self.assertEqual(self.register("A-18", "B")[0], 0)
        self.assertEqual(self.register("A-18", "C")[0], 0)
        # This seeded local acknowledgement exercises the accepted-state filter.
        with closing(sqlite3.connect(self.database)) as connection, connection:
            connection.execute("PRAGMA foreign_keys = ON")
            connection.execute(
                "INSERT INTO dispatch_observation(request_id, outcome, evidence_ref) VALUES (?, ?, ?)",
                ("R-102", "ACKNOWLEDGED", "synthetic capstone check"),
            )
            connection.execute("UPDATE dispatch_job SET status = 'ACCEPTED', accepted_at = ? WHERE request_id = ?",
                               ("2026-12-04T00:00:00Z", "R-102"))
        before = self.database.read_bytes()
        self.assertEqual(self.report("A-17"),
                         (0, {"status": "reported", "equipment": "A-17", "requests": 1, "pending": 1}))
        self.assertEqual(self.report("A-18"),
                         (0, {"status": "reported", "equipment": "A-18", "requests": 2, "pending": 1}))
        self.assertEqual(self.database.read_bytes(), before)

    def test_distinguishes_known_zero_unknown_and_blank(self):
        self.assertEqual(self.report("A-17"),
                         (0, {"status": "reported", "equipment": "A-17", "requests": 0, "pending": 0}))
        self.assertEqual(self.report("X-99"), (2, {"status": "unknown_equipment"}))
        self.assertEqual(self.report(" "), (2, {"status": "invalid_equipment"}))

    def test_rejects_incompatible_schema_and_does_not_create_missing_database(self):
        before = self.database.parent / "nonexistent.sqlite3"
        missing = self.invoke("capstone_report.py", "--db", before, "--equipment", "A-17")
        self.assertEqual(missing, (2, {"status": "storage_error"}))
        self.assertFalse(before.exists())
        with closing(sqlite3.connect(self.database)) as connection:
            connection.execute("PRAGMA user_version = 2")
        content = self.database.read_bytes()
        self.assertEqual(self.report("A-17"), (2, {"status": "incompatible_schema"}))
        self.assertEqual(self.database.read_bytes(), content)
