"""Capture a local capstone demonstration in a clean lab with synthetic data."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent


def capture():
    transcript = []
    with TemporaryDirectory() as work:
        lab = Path(work) / "lab"
        database = lab / "data.sqlite3"

        def run(script, *args, body=None, code=0):
            process = subprocess.run(
                [sys.executable, "-B", script, *map(str, args)],
                cwd=ROOT, encoding="utf-8", capture_output=True, check=False, timeout=30,
                input=json.dumps(body) if body is not None else None,
            )
            if process.returncode != code or process.stderr:
                raise RuntimeError(f"Unexpected result from {script}: {process.returncode}")
            transcript.append({"script": script, "args": [str(arg).replace(str(lab), "<lab>") for arg in args],
                               "exitCode": process.returncode, "reply": json.loads(process.stdout)})
            return transcript[-1]["reply"]

        def release(*args, body=None):
            return run("release_lab.py", "--lab", lab, *args, body=body)

        def select(version, diagnostic=False):
            folder = "packages/diagnostic" if diagnostic else "packages"
            release("install", f"{folder}/service-desk-{version}.zip")
            release("activate", version)

        select("1.0.0")
        release("run", "init")
        release("run", "register", "--employee", "staff-a", "--key", "CAP-1",
                body={"equipmentCode": "A-17", "description": "Workbench vibration"})
        release("backup", "before-update")
        select("1.1.0")
        healthy = release("run", "inspect")
        select("1.1.1-lab.1", diagnostic=True)
        diagnostic = release("run", "inspect")
        select("1.1.2")
        fixed = release("run", "inspect")
        assert [state["attention"] for state in (healthy, diagnostic, fixed)] == [True, False, True]
        release("run", "register", "--employee", "staff-a", "--key", "CAP-2",
                body={"equipmentCode": "A-18", "description": "Instrument check"})
        release("activate", "1.0.0")
        assert release("run", "find", "R-101")["request"]["equipmentCode"] == "A-17"
        assert release("run", "find", "R-102")["request"]["equipmentCode"] == "A-18"
        release("restore", "before-update")
        checksum = sha256(database.read_bytes()).hexdigest()
        active = run("capstone_report.py", "--db", database, "--equipment", "A-18")
        snapshot = run("capstone_report.py", "--db", lab / "restored/before-update.sqlite3",
                       "--equipment", "A-18")
        assert active["requests"] == active["pending"] == 1
        assert snapshot["requests"] == snapshot["pending"] == 0
        assert sha256(database.read_bytes()).hexdigest() == checksum
    return {"python": sys.version.split()[0], "sqlite": sqlite3.sqlite_version, "steps": transcript,
            "liveSnapshotDifference": {"activeRequests": 1, "restoredRequests": 0},
            "reportPreservesDatabase": True}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", required=True, type=Path)
    output = parser.parse_args().out
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(capture(), indent=2) + "\n", encoding="utf-8", newline="\n")
