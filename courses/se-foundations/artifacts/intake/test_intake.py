"""Verify the program outcome and exit code with synthetic inputs."""

import json
from pathlib import Path
import subprocess
import sys
import unittest

SOURCE = Path(__file__).parent


class IntakeTests(unittest.TestCase):
    def run_intake(self, input_text):
        run = subprocess.run(
            [sys.executable, str(SOURCE / "main.py")],
            input=input_text,
            text=True,
            encoding="utf-8",
            capture_output=True,
            check=False,
        )
        self.assertEqual(run.stderr, "")
        return run.returncode, json.loads(run.stdout)

    def check_fails(self, input_text, *errors):
        self.assertEqual(self.run_intake(input_text), (2, {"status": "invalid", "errors": list(errors)}))

    def test_valid_request_returns_exact_result(self):
        sample = (SOURCE / "fixtures" / "valid.json").read_text(encoding="utf-8")
        self.assertEqual(self.run_intake(sample), (0, {"status": "ready_to_save"}))

    def test_empty_description_is_rejected(self):
        sample = (SOURCE / "fixtures" / "invalid-description.json").read_text(encoding="utf-8")
        self.check_fails(sample, {"field": "description", "reason": "required_text"})

    def test_numeric_equipment_code_is_rejected(self):
        sample = '{"reporter":"staff-a","equipment_code":17,"description":"Screen is dark"}'
        self.check_fails(sample, {"field": "equipment_code", "reason": "required_text"})

    def test_missing_reporter_and_description_are_both_reported(self):
        self.check_fails(
            '{"equipment_code":"A-17"}',
            {"field": "reporter", "reason": "required_text"},
            {"field": "description", "reason": "required_text"},
        )

    def test_rejects_an_input_that_supplies_its_own_request_number(self):
        sample = '{"reporter":"staff-a","equipment_code":"A-17","description":"Screen is dark","requestNumber":"R-101"}'
        self.check_fails(sample, {"field": "input", "reason": "unexpected_field"})

    def test_rejects_invalid_json(self):
        self.check_fails('{"reporter":', {"field": "input", "reason": "invalid_json"})

    def test_rejects_non_object(self):
        self.check_fails('[]', {"field": "input", "reason": "expected_object"})


if __name__ == "__main__":
    unittest.main()
