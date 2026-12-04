"""Exercise the board rules without changing the starter files."""

import json
from pathlib import Path
import subprocess
import sys
import unittest

from check_board import validate_board

FOLDER = Path(__file__).resolve().parent


def example_board():
    return json.loads((FOLDER.parent / "delivery-board.en.json").read_text(encoding="utf-8"))


class BoardTests(unittest.TestCase):
    def test_starter(self):
        self.assertEqual(validate_board(example_board()), [])

    def test_number_waits_for_persistence(self):
        plan = example_board()
        plan["tasks"][2]["state"] = "doing"
        self.assertIn("P03: waiting for P02.", validate_board(plan))

    def test_done_needs_evidence(self):
        plan = example_board()
        plan["tasks"][0]["evidence"] = ""
        self.assertIn("P01: done requires a reference to observed evidence.", validate_board(plan))

    def test_review_counts_toward_wip(self):
        plan = example_board()
        plan["wipLimit"] = 1
        plan["tasks"][0]["state"] = "review"
        plan["tasks"][1]["state"] = "doing"
        self.assertIn("WIP 2 exceeds the limit of 1.", validate_board(plan))

    def test_missing_dependency(self):
        plan = example_board()
        plan["tasks"][1]["dependsOn"] = ["P90"]
        self.assertIn("P02: unknown dependencies P90.", validate_board(plan))

    def test_dependency_cycle(self):
        plan = example_board()
        plan["tasks"][1]["dependsOn"] = ["P03"]
        self.assertIn("A dependency cycle blocks the remaining tasks.", validate_board(plan))

    def test_cli_reports_invalid_json_and_status(self):
        run = subprocess.run(
            [sys.executable, str(FOLDER / "check_board.py")],
            input="{",
            encoding="utf-8",
            capture_output=True,
            check=False,
        )
        self.assertEqual(run.returncode, 2)
        self.assertEqual(json.loads(run.stdout)["status"], "board_invalid")


if __name__ == "__main__":
    unittest.main()
