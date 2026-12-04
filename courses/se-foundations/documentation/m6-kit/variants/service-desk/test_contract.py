"""Turn an initial red check green with your own implementation of REF-01."""

from contextlib import closing
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest

ROOT = Path(__file__).resolve().parent
DATA = ROOT.parents[1] / "examples/nexus-service-desk/source/service_desk/data"


class EquipmentSummaryContract(unittest.TestCase):
    def test_scoped_summary_and_unchanged_file(self):
        cases = json.loads((ROOT / "fixtures/cases.json").read_text(encoding="utf-8"))
        with TemporaryDirectory() as work:
            database = Path(work) / "service.sqlite3"
            with closing(sqlite3.connect(database)) as connection, connection:
                for name in ("workshop-data-model.sql", "workshop-data-fixture.sql"):
                    connection.executescript((DATA / name).read_text(encoding="utf-8"))
                for index, request in enumerate(cases["requests"], 1):
                    number = f"R-{index + 100}"
                    connection.execute("INSERT INTO request VALUES (?, ?, ?, ?, ?)",
                                       (number, "staff-a", f"REF-{index}", request["equipmentCode"],
                                        request["description"]))
                    connection.execute("INSERT INTO dispatch_job(request_id, status) VALUES (?, 'PENDING')", (number,))
            stored = database.read_bytes()
            for item in cases["observations"]:
                with self.subTest(equipment=item["equipment"]):
                    result = subprocess.run(
                        [sys.executable, "-B", str(ROOT / "capstone_report.py"),
                         "--db", str(database), "--equipment", item["equipment"]],
                        capture_output=True, encoding="utf-8", timeout=20, check=False,
                    )
                    actual = json.loads(result.stdout)
                    if item.get("status") == "unknown_equipment":
                        self.assertEqual((result.returncode, actual), (2, {"status": "unknown_equipment"}))
                    else:
                        self.assertEqual((result.returncode, actual), (0, {"status": "reported", **item}))
            self.assertEqual(database.read_bytes(), stored)
