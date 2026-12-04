"""Exercise releases against a single synthetic lab directory."""

import argparse
from contextlib import closing
from datetime import datetime, timezone
import json
from pathlib import Path
import re
import sqlite3
import subprocess
import sys
from tempfile import NamedTemporaryFile, TemporaryDirectory
from zipfile import BadZipFile, ZipFile

from build_releases import PAYLOAD, digest

DOCUMENTS = {
    "README.md", "INSTALL.md", "UPDATE.md", "RELEASE_NOTES.md", "CHANGELOG.md",
    "DEPENDENCIES.md", "LIMITATIONS.md", "RELEASE.json",
}
MEMBERS = set(PAYLOAD) | DOCUMENTS
VERSION = re.compile(r"[0-9]+\.[0-9]+\.[0-9]+(?:-lab\.[0-9]+)?")
SNAPSHOT = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,47}")
COMMANDS = {"init", "register", "find", "payload", "observe", "inspect"}


class LabError(Exception):
    pass


def read_package(path):
    try:
        with ZipFile(path) as archive:
            entries = archive.infolist()
            names = {entry.filename for entry in entries}
            if len(entries) != len(names) or names != MEMBERS | {"SHA256.json"}:
                raise LabError("invalid_package")
            if sum(entry.file_size for entry in entries) > 1_000_000:
                raise LabError("invalid_package")
            manifest = json.loads(archive.read("SHA256.json"))
            files = {name: archive.read(name) for name in MEMBERS}
            if manifest != {name: digest(data) for name, data in files.items()}:
                raise LabError("digest_mismatch")
            metadata = json.loads(files["RELEASE.json"])
            version = metadata["version"]
            if not isinstance(version, str) or not VERSION.fullmatch(version):
                raise LabError("invalid_package")
            if metadata["sqliteUserVersion"] != 0 or metadata["name"] != "Nexus Service Desk":
                raise LabError("invalid_package")
            if metadata["diagnostic"] != ("-lab." in version):
                raise LabError("invalid_package")
            return version, files
    except (OSError, ValueError, KeyError, TypeError, BadZipFile) as error:
        raise LabError("invalid_package") from error


def existing_database(path):
    if not path.is_file():
        raise LabError("database_missing")
    return sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)


def require_compatible(path, expected):
    if path.exists():
        with closing(existing_database(path)) as connection:
            if connection.execute("PRAGMA user_version").fetchone()[0] != expected:
                raise LabError("incompatible_schema")


def sqlite_copy(source, target):
    target.parent.mkdir(exist_ok=True)
    if target.exists():
        raise LabError("snapshot_exists")
    with NamedTemporaryFile(dir=target.parent, suffix=".sqlite3", delete=False) as handle:
        staged = Path(handle.name)
    try:
        with closing(existing_database(source)) as origin, closing(sqlite3.connect(staged)) as destination:
            origin.backup(destination)
            if destination.execute("PRAGMA quick_check").fetchone() != ("ok",):
                raise LabError("snapshot_validation_failed")
        staged.rename(target)
    finally:
        staged.unlink(missing_ok=True)


class Lab:
    def __init__(self, root):
        self.root = root.resolve()
        self.database = self.root / "data.sqlite3"
        self.active = self.root / "active.txt"

    def event(self, operation, version, result, **detail):
        item = {"time": datetime.now(timezone.utc).isoformat(), "operation": operation,
                "version": version, "result": result, **detail}
        with (self.root / "events.jsonl").open("a", encoding="utf-8") as log:
            log.write(json.dumps(item) + "\n")

    def version(self):
        return self.active.read_text(encoding="ascii").strip() if self.active.is_file() else None

    def check_installed(self, version):
        if not version or not VERSION.fullmatch(version):
            raise LabError("version_not_installed")
        directory = self.root / "releases" / version
        if not directory.is_dir():
            raise LabError("version_not_installed")
        metadata = json.loads((directory / "RELEASE.json").read_text(encoding="utf-8"))
        require_compatible(self.database, metadata["sqliteUserVersion"])
        return directory

    def run(self, args, version):
        command = args[0] if args else ""
        if command not in COMMANDS:
            raise LabError("unsupported_command")
        directory = self.check_installed(version)
        completed = subprocess.run(
            [sys.executable, "-B", "release_cli.py", "--db", str(self.database), *args],
            cwd=directory,
            check=False,
        )
        self.event("run", version, "ok" if completed.returncode == 0 else "failed",
                   command=command, exitCode=completed.returncode)
        return completed.returncode

    def install(self, package):
        version, files = read_package(package)
        parent = self.root / "releases"
        parent.mkdir(exist_ok=True)
        destination = parent / version
        if destination.exists():
            if any(not (destination / name).is_file() or (destination / name).read_bytes() != data
                   for name, data in files.items()):
                raise LabError("installed_release_differs")
        else:
            with TemporaryDirectory(dir=parent) as stage:
                staged = Path(stage) / "release"
                for name, data in files.items():
                    target = staged / name
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(data)
                staged.rename(destination)
        return version

    def change_version(self, version):
        self.check_installed(version)
        with NamedTemporaryFile(dir=self.root, delete=False) as handle:
            staged = Path(handle.name)
            handle.write((version + "\n").encode("ascii"))
        try:
            staged.replace(self.active)
        finally:
            staged.unlink(missing_ok=True)
        return version

    def snapshot(self, name, restore):
        if not SNAPSHOT.fullmatch(name):
            raise LabError("invalid_snapshot_name")
        filename = name + ".sqlite3"
        backup = self.root / "backups" / filename
        source, target = (backup, self.root / "restored" / filename) if restore else (self.database, backup)
        sqlite_copy(source, target)
        return target.relative_to(self.root).as_posix()


def execute(lab, args):
    operation = args.action
    if operation == "verify":
        version, _ = read_package(args.package)
        return {"status": "verified", "version": version}
    lab.root.mkdir(parents=True, exist_ok=True)
    # A separate lock database serializes local lab commands and is released on process exit.
    with closing(sqlite3.connect(lab.root / "lab-lock.sqlite3", timeout=15)) as lock:
        lock.execute("BEGIN IMMEDIATE")
        version = lab.version()
        try:
            if operation == "status":
                return {"version": version, "database": lab.database.name}
            if operation == "run":
                return lab.run(args.command, version)
            if operation == "install":
                version = lab.install(args.package)
                response = {"status": "installed", "version": version}
            elif operation == "activate":
                version = lab.change_version(args.version)
                response = {"status": "active", "version": version}
            else:
                restored = operation == "restore"
                response = {"status": "restored_copy" if restored else "backed_up",
                            "file": lab.snapshot(args.name, restored)}
        except LabError:
            lab.event(operation, version, "failed")
            raise
        lab.event(operation, version, "ok")
        return response


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--lab", required=True, type=Path)
    actions = parser.add_subparsers(dest="action", required=True)
    for action in ("verify", "install"):
        actions.add_parser(action).add_argument("package", type=Path)
    actions.add_parser("activate").add_argument("version")
    actions.add_parser("status")
    actions.add_parser("run").add_argument("command", nargs=argparse.REMAINDER)
    for action in ("backup", "restore"):
        actions.add_parser(action).add_argument("name")
    args = parser.parse_args()
    try:
        result = execute(Lab(args.lab), args)
    except LabError as error:
        print(json.dumps({"status": str(error)}))
        return 2
    except (OSError, ValueError, sqlite3.Error):
        print(json.dumps({"status": "lab_storage_error"}))
        return 2
    if isinstance(result, dict):
        print(json.dumps(result))
        return 0
    return result


if __name__ == "__main__":
    sys.exit(main())
