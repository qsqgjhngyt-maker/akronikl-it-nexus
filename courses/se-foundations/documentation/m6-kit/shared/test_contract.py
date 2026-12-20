"""Execute the variant's case matrix in a clean folder and separate processes."""

import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

ROOT = Path(__file__).resolve().parent


class ProjectContract(unittest.TestCase):
    def test_given_cases_and_persisted_rows(self):
        fixture = json.loads((ROOT / "fixtures/cases.json").read_text(encoding="utf-8"))
        with TemporaryDirectory() as folder:
            database = Path(folder) / "project.sqlite3"
            self.assertEqual(self.call(database, "init"), (0, {"status": "initialized"}))
            for case in fixture["steps"]:
                with self.subTest(case=case["id"]):
                    code, actual = self.call(database, "apply", case["input"])
                    self.assertEqual(actual["status"], case["status"])
                    self.assertEqual(code, case["exitCode"])
            self.assertEqual(self.call(database, "list"),
                             (0, {"status": "listed", "rows": fixture["savedRows"]}))

    def call(self, database, command, body=None):
        result = subprocess.run(
            [sys.executable, "-B", str(ROOT / "app.py"), "--db", str(database), command],
            input=json.dumps(body) if body is not None else None,
            capture_output=True, encoding="utf-8", timeout=20, check=False,
        )
        self.assertEqual(result.stderr, "")
        return result.returncode, json.loads(result.stdout)
