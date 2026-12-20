"""Validate the downloaded packages through separate local CLI processes."""

from contextlib import closing
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DIAGNOSTIC = "1.1.1-lab.1"
EDITIONS = ("1.0.0", "1.1.0", DIAGNOSTIC, "1.1.2")


def package(version, directory=ROOT / "packages"):
    if version == DIAGNOSTIC:
        directory = directory / "diagnostic"
    return directory / f"service-desk-{version}.zip"


class ReleaseLabTests(unittest.TestCase):
    def setUp(self):
        folder = TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.directory = Path(folder.name)
        self.lab = self.directory / "case"
        self.db = self.lab / "data.sqlite3"

    def call(self, *args, body=None):
        result = subprocess.run(
            [sys.executable, "-B", str(ROOT / "release_lab.py"), "--lab", str(self.lab), *map(str, args)],
            encoding="utf-8", input=json.dumps(body) if body is not None else None,
            capture_output=True, timeout=45, check=False,
        )
        self.assertEqual(result.stderr, "")
        return result.returncode, json.loads(result.stdout)

    def select(self, version):
        self.assertEqual(self.call("install", package(version)), (0, {"status": "installed", "version": version}))
        self.assertEqual(self.call("activate", version), (0, {"status": "active", "version": version}))

    def begin(self, version="1.0.0"):
        self.select(version)
        self.assertEqual(self.call("run", "init"), (0, {"status": "initialized"}))

    def register(self, key, description):
        return self.call("run", "register", "--employee", "staff-a", "--key", key,
                         body={"equipmentCode": "A-17", "description": description})

    def rows(self, database):
        with closing(sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True)) as connection:
            return connection.execute("SELECT request_id, description FROM request ORDER BY request_id").fetchall()

    def test_package_hash_detects_changed_readme(self):
        original = package("1.0.0")
        self.assertEqual(self.call("verify", original), (0, {"status": "verified", "version": "1.0.0"}))
        changed = self.directory / "changed.zip"
        with ZipFile(original) as source, ZipFile(changed, "w") as output:
            for name in source.namelist():
                data = source.read(name)
                output.writestr(name, data + b"\nEdited locally for the integrity check.\n" if name == "README.md" else data)
        self.assertEqual(self.call("verify", changed), (2, {"status": "digest_mismatch"}))
        self.assertEqual(self.call("install", changed), (2, {"status": "digest_mismatch"}))
        self.assertFalse((self.lab / "releases").exists())

    def test_repeat_builds_match_downloads(self):
        for destination in ("first", "second"):
            subprocess.run([sys.executable, "-B", str(ROOT / "build_releases.py"), "--source", str(ROOT / "source"),
                            "--out", str(self.directory / destination)], check=True, timeout=45)
        for version in EDITIONS:
            with self.subTest(version=version):
                first = package(version, self.directory / "first").read_bytes()
                self.assertEqual(first, package(version, self.directory / "second").read_bytes())
                self.assertEqual(first, package(version).read_bytes())
                self.assertEqual(self.call("verify", package(version)), (0, {"status": "verified", "version": version}))
        self.assertEqual((self.directory / "first/SHA256SUMS.txt").read_bytes(),
                         (ROOT / "packages/SHA256SUMS.txt").read_bytes())

    def test_install_and_update_retain_data(self):
        self.begin()
        self.assertEqual(self.register("old", "First request"), (0, {"status": "registered", "number": "R-101"}))
        self.assertEqual(self.call("run", "find", "R-101"),
                         (0, {"status": "found", "request": {"number": "R-101", "equipmentCode": "A-17",
                                                           "description": "First request"}}))
        self.assertEqual(self.call("run", "inspect"), (2, {"status": "unsupported_command"}))
        self.select("1.1.0")
        self.assertEqual(self.call("status"), (0, {"version": "1.1.0", "database": "data.sqlite3"}))
        self.assertEqual(self.rows(self.db), [("R-101", "First request")])
        self.assertEqual(self.register("new", "Second request"), (0, {"status": "registered", "number": "R-102"}))
        self.assertEqual(self.call("run", "find", "R-102")[1]["request"]["description"], "Second request")

    def test_operator_incident_and_corrective_release(self):
        self.begin("1.1.0")
        description = "Private-synthetic-test-description"
        self.register("local-example-key", description)
        wanted = {"status": "inspected", "requests": 1, "pending": 1, "attention": True}
        self.assertEqual(self.call("run", "inspect"), (0, wanted))
        before = self.db.read_bytes()
        self.select(DIAGNOSTIC)
        self.assertEqual(self.call("run", "inspect"), (0, {**wanted, "attention": False}))
        self.assertEqual(self.call("activate", "1.1.0")[0], 0)
        self.assertEqual(self.call("run", "inspect"), (0, wanted))
        self.select("1.1.2")
        self.assertEqual(self.call("run", "inspect"), (0, wanted))
        self.assertEqual(self.db.read_bytes(), before)
        log = (self.lab / "events.jsonl").read_text(encoding="utf-8")
        self.assertNotIn(description, log)
        self.assertNotIn("local-example-key", log)
        self.assertNotIn("R-101", log)
        events = [json.loads(line) for line in log.splitlines()]
        suspect = [item for item in events if item["version"] == DIAGNOSTIC and item.get("command") == "inspect"]
        self.assertEqual(len(suspect), 1)
        self.assertEqual(suspect[0]["exitCode"], 0)

    def test_rollback_keeps_new_rows_and_allows_next_write(self):
        self.begin()
        self.register("old", "First request")
        self.select("1.1.0")
        self.register("new", "Second request")
        self.assertEqual(self.call("activate", "1.0.0"), (0, {"status": "active", "version": "1.0.0"}))
        self.assertEqual(self.rows(self.db), [("R-101", "First request"), ("R-102", "Second request")])
        self.assertEqual(self.call("run", "find", "R-102")[1]["request"]["number"], "R-102")
        self.assertEqual(self.register("new", "Second request"), (0, {"status": "replay", "number": "R-102"}))
        self.assertEqual(len(self.rows(self.db)), 2)
        self.assertEqual(self.register("third", "Third request"), (0, {"status": "registered", "number": "R-103"}))

    def test_incompatible_schema_leaves_selection_and_data_intact(self):
        self.begin()
        self.register("old", "First request")
        self.assertEqual(self.call("install", package("1.1.0"))[0], 0)
        with closing(sqlite3.connect(self.db)) as connection:
            connection.execute("PRAGMA user_version = 1")
        before = self.db.read_bytes()
        self.assertEqual(self.call("activate", "1.1.0"), (2, {"status": "incompatible_schema"}))
        self.assertEqual(self.call("status"), (0, {"version": "1.0.0", "database": "data.sqlite3"}))
        self.assertEqual(self.call("run", "find", "R-101"), (2, {"status": "incompatible_schema"}))
        self.assertEqual(self.db.read_bytes(), before)

    def test_restore_creates_separate_copy_without_replacing_active_data(self):
        self.begin()
        self.register("old", "First request")
        self.assertEqual(self.call("backup", "before-update"),
                         (0, {"status": "backed_up", "file": "backups/before-update.sqlite3"}))
        self.select("1.1.0")
        self.register("new", "Second request")
        self.assertEqual(self.call("restore", "before-update"),
                         (0, {"status": "restored_copy", "file": "restored/before-update.sqlite3"}))
        self.assertEqual(self.rows(self.lab / "restored/before-update.sqlite3"), [("R-101", "First request")])
        self.assertEqual(self.rows(self.db), [("R-101", "First request"), ("R-102", "Second request")])
        self.assertEqual(self.call("backup", "before-update"), (2, {"status": "snapshot_exists"}))
        self.assertEqual(self.call("restore", "before-update"), (2, {"status": "snapshot_exists"}))

    def test_prior_twenty_five_tests_pass_in_packaged_corrective_edition(self):
        self.select("1.1.2")
        edition = self.lab / "releases/1.1.2"
        suites = {"service_desk/tests": 15, "quality_checks": 3, "intake": 7}
        for suite, count in suites.items():
            with self.subTest(suite=suite):
                result = subprocess.run(
                    [sys.executable, "-B", "-m", "unittest", "discover", "-s", suite, "-v"],
                    cwd=edition, encoding="utf-8", capture_output=True, check=False, timeout=90,
                )
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertIn(f"Ran {count} tests", result.stderr)


if __name__ == "__main__":
    unittest.main()
