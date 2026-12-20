"""Verify the lab requirement using the real command and isolated storage."""

from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest


class FindHelpTest(unittest.TestCase):
    def test_find_help_describes_lookup_without_creating_storage(self):
        with TemporaryDirectory() as directory:
            database = Path(directory) / "help-only.sqlite3"
            result = subprocess.run(
                [sys.executable, "-B", "-m", "service_desk", "--db", str(database), "find", "--help"],
                capture_output=True, text=True, encoding="utf-8", timeout=10, check=False,
            )
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertFalse(database.exists(), "Help must leave storage untouched.")
            self.assertIn("Look up a saved request by its number.", result.stdout)


if __name__ == "__main__":
    unittest.main()
