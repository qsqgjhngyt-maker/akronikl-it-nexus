"""Run separate CLI processes against a fresh temporary SQLite file per test."""

from contextlib import closing
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import unittest

ARTIFACTS = Path(__file__).resolve().parents[2]
REQUEST = {"equipmentCode": "A-17", "description": "A panel is making noise"}


class FileStorageTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.db = Path(self.directory.name) / "workshop.db"
        self.assertEqual(self.call("init"), (0, {"status": "initialized"}))

    def call(self, *args, text=None):
        run = subprocess.run(
            [sys.executable, "-B", "-m", "service_desk", "--db", str(self.db), *args],
            cwd=ARTIFACTS,
            input=text,
            encoding="utf-8",
            capture_output=True,
            check=False,
        )
        self.assertEqual(run.stderr, "")
        return run.returncode, json.loads(run.stdout)

    def register(self, request=REQUEST, employee="staff-a", key="K-7"):
        return self.call("register", "--employee", employee, "--key", key, text=json.dumps(request))

    def counts(self):
        with closing(sqlite3.connect(self.db)) as connection:
            return connection.execute(
                "SELECT (SELECT count(*) FROM request), (SELECT count(*) FROM dispatch_job)"
            ).fetchone()

    def test_commit_and_find_in_another_process(self):
        self.assertEqual(self.register(), (0, {"status": "registered", "number": "R-101"}))
        status, result = self.call("find", "R-101")
        self.assertEqual(status, 0)
        self.assertEqual(result["request"], {"number": "R-101", **REQUEST})
        self.assertEqual(self.counts(), (1, 1))

    def test_lookup_of_missing_request(self):
        self.assertEqual(self.call("find", "R-999"), (2, {"status": "not_found"}))

    def test_invalid_json_has_no_write(self):
        result = self.call("register", "--employee", "staff-a", "--key", "K-7", text="{")
        self.assertEqual(result, (2, {"status": "invalid_request"}))
        self.assertEqual(self.counts(), (0, 0))

    def test_invalid_fields_and_equipment_have_no_write(self):
        for fields, reason in [
            ({**REQUEST, "description": " "}, "invalid_request"),
            ({**REQUEST, "employee": "staff-b"}, "invalid_request"),
            ({**REQUEST, "equipmentCode": "X-42"}, "unknown_equipment"),
        ]:
            with self.subTest(fields=fields):
                self.assertEqual(self.register(fields), (2, {"status": reason}))
                self.assertEqual(self.counts(), (0, 0))

    def test_exact_repeat_reuses_number(self):
        self.register()
        self.assertEqual(self.register(), (0, {"status": "replay", "number": "R-101"}))
        self.assertEqual(self.counts(), (1, 1))

    def test_changed_description_and_equipment_conflict(self):
        self.register()
        for fields in [{**REQUEST, "description": "Another fault"}, {**REQUEST, "equipmentCode": "A-18"}]:
            with self.subTest(fields=fields):
                self.assertEqual(self.register(fields), (2, {"status": "key_conflict"}))
        self.assertEqual(self.call("find", "R-101")[1]["request"], {"number": "R-101", **REQUEST})
        self.assertEqual(self.counts(), (1, 1))

    def test_same_key_for_other_employee_has_its_own_record(self):
        self.register()
        self.assertEqual(self.register(employee="staff-b"), (0, {"status": "registered", "number": "R-102"}))
        self.assertEqual(self.counts(), (2, 2))

    def test_second_write_failure_rolls_back_request_and_hides_number(self):
        with closing(sqlite3.connect(self.db)) as connection:
            connection.execute(
                "CREATE TRIGGER reject_dispatch BEFORE INSERT ON dispatch_job "
                "BEGIN SELECT RAISE(ABORT, 'synthetic second write failure'); END"
            )
        self.assertEqual(self.register(), (2, {"status": "storage_error"}))
        self.assertEqual(self.counts(), (0, 0))
        with closing(sqlite3.connect(self.db)) as connection:
            connection.execute("DROP TRIGGER reject_dispatch")
        self.assertEqual(self.register(), (0, {"status": "registered", "number": "R-101"}))

    def test_database_constraints_reject_duplicate_key_and_orphan_job(self):
        self.assertEqual(self.register(), (0, {"status": "registered", "number": "R-101"}))
        from service_desk.store import connect

        with closing(connect(self.db)) as connection:
            with self.assertRaisesRegex(sqlite3.IntegrityError, "UNIQUE constraint"):
                with connection:
                    connection.execute(
                        "INSERT INTO request VALUES (?, ?, ?, ?, ?)",
                        ("R-200", "staff-a", "K-7", "A-18", "Duplicate"),
                    )
            with self.assertRaisesRegex(sqlite3.IntegrityError, "FOREIGN KEY constraint"):
                with connection:
                    connection.execute("INSERT INTO dispatch_job VALUES ('R-999', 'PENDING', NULL)")
        self.assertEqual(self.counts(), (1, 1))

    def test_commit_rejected_by_live_reader_rolls_back_both_writes(self):
        from service_desk.store import connect, register

        trace = []
        with closing(connect(self.db)) as reader, closing(connect(self.db)) as writer:
            reader.execute("BEGIN")
            reader.execute("SELECT count(*) FROM request").fetchone()
            writer.execute("PRAGMA busy_timeout = 0")
            writer.set_trace_callback(trace.append)
            with self.assertRaisesRegex(sqlite3.OperationalError, "locked"):
                register(writer, "staff-a", "K-7", "A-17", "Temporary write")
            self.assertFalse(writer.in_transaction)
            reader.rollback()
        self.assertTrue(any(statement.startswith("INSERT INTO request") for statement in trace), trace)
        self.assertTrue(any(statement.startswith("INSERT INTO dispatch_job") for statement in trace), trace)
        self.assertIn("COMMIT", trace)
        self.assertIn("ROLLBACK", trace)
        self.assertEqual(self.counts(), (0, 0))
        self.assertEqual(self.register(), (0, {"status": "registered", "number": "R-101"}))

    def test_simulated_refusal_after_commit_leaves_record_available(self):
        self.register()
        status, result = self.call("observe", "R-101", "REJECTED_BEFORE_ACCEPTANCE")
        self.assertEqual(status, 0)
        self.assertEqual(result["dispatchStatus"], "PENDING")
        self.assertEqual(self.call("find", "R-101")[0], 0)
        self.assertEqual(self.counts(), (1, 1))

    def test_unknown_dispatch_remains_distinct_from_confirmed_refusal(self):
        self.register()
        self.assertEqual(self.call("observe", "R-101", "UNKNOWN"), (0, {
            "status": "recorded", "observation": "UNKNOWN", "dispatchStatus": "PENDING",
        }))
        self.assertEqual(self.counts(), (1, 1))

    def test_provider_payload_contains_one_field(self):
        self.register()
        self.assertEqual(self.call("payload", "R-101"), (0, {
            "status": "projected", "payload": {"requestNumber": "R-101"},
        }))

    def test_skipped_response_followed_by_exact_retry(self):
        # Simulate a client that never sees the registration response.
        first = subprocess.run(
            [sys.executable, "-B", "-m", "service_desk", "--db", str(self.db),
             "register", "--employee", "staff-a", "--key", "K-7"],
            cwd=ARTIFACTS,
            input=json.dumps(REQUEST),
            encoding="utf-8",
            stdout=subprocess.DEVNULL,
            stderr=subprocess.PIPE,
            check=False,
        )
        self.assertEqual((first.returncode, first.stderr), (0, ""))
        self.assertEqual(self.register(), (0, {"status": "replay", "number": "R-101"}))
        self.assertEqual(self.counts(), (1, 1))

    def test_repeat_initialization_preserves_records(self):
        self.register()
        self.assertEqual(self.call("init"), (2, {"status": "database_exists"}))
        self.assertEqual(self.counts(), (1, 1))


if __name__ == "__main__":
    unittest.main()
