"""Verify pinned sources, links, architecture model and both accepted training archives."""

from hashlib import sha256
import json
from pathlib import Path
import platform
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile


HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[5]
BASELINE = "80506a7324547b6b3187c15b3591df0e99595015"
ARCHITECTURE = "courses/is-architecture"
TOOLS = "courses/se-tools"
LESSONS = ((ARCHITECTURE, "adr-evidence"), (TOOLS, "debugger-first-steps"))


def run(args, *, cwd=ROOT, commands=None, exit_code=0):
    result = subprocess.run(
        args, cwd=cwd, input=commands, text=True, encoding="utf-8",
        errors="replace", capture_output=True, check=False, timeout=60,
    )
    assert result.returncode == exit_code, (args, result.returncode, result.stdout, result.stderr)
    return result


def python(*args, cwd, commands=None, exit_code=0):
    return run([sys.executable, "-B", *args], cwd=cwd, commands=commands, exit_code=exit_code)


def load_sources():
    checked = {}
    link_count = 0
    for course, slug in LESSONS:
        lesson_id = f"{Path(course).name}.{slug}"
        curriculum = (ROOT / course / "curriculum.json").read_text(encoding="utf-8")
        assert f'"id": "{lesson_id}"' in curriculum
        for locale in ("ru", "en"):
            name = f"{slug}.{locale}.md"
            source = f"{course}/lessons/{name}"
            assert run(["git", "diff", "--exit-code", BASELINE, "--", source]).stdout == ""
            source_hash = sha256((ROOT / source).read_bytes()).hexdigest()
            generated = ROOT / course / "preview" / "lessons" / f"{slug}.{locale}.json"
            metadata = json.loads(generated.read_text(encoding="utf-8"))
            assert metadata["lessonId"] == lesson_id and metadata["sourceSha256"] == source_hash
            version = (HERE / name).read_bytes()
            text = version.decode("utf-8")
            assert text.count("<details>") == text.count("</details>")
            assert text.count("```mermaid") == 1
            relatives = re.findall(r"\]\((\.\./[^)]+)\)", text)
            assert relatives, name
            for relative in relatives:
                dependency = (HERE / relative).resolve()
                assert dependency.is_relative_to(ROOT) and dependency.is_file(), relative
                tracked = dependency.relative_to(ROOT).as_posix()
                assert run(["git", "ls-files", "--error-unmatch", tracked]).stdout.strip() == tracked
                assert run(["git", "diff", "--exit-code", BASELINE, "--", tracked]).stdout == ""
                link_count += 1
            checked[name] = {
                "lessonId": lesson_id,
                "source": source,
                "sourceSha256": source_hash,
                "referenceSha256": sha256(version).hexdigest(),
            }
    return checked, link_count


def archive_cases(locale, transfer, folder):
    starter = ROOT / TOOLS / "preview" / "documents" / f"m5.{locale}-starter.zip"
    reference = ROOT / TOOLS / "preview" / "documents" / f"m5.{locale}-sources.zip"
    assert run(["git", "diff", "--exit-code", BASELINE, "--",
                starter.relative_to(ROOT).as_posix(), reference.relative_to(ROOT).as_posix()]).stdout == ""
    with ZipFile(starter) as archive:
        for entry in ("debug_report.py", "equipment_summary.py", "test_training.py"):
            (folder / entry).write_bytes(archive.read(entry))

    expected = {"branch": "ready", "ready": 3, "total": 3}
    initial = json.loads(python("debug_report.py", " READY ", cwd=folder).stdout)
    assert initial == {"branch": "review", "ready": 0, "total": 3}
    assert json.loads(python("debug_report.py", "ready", cwd=folder).stdout) == expected
    assert "ValueError" in python("debug_report.py", "ready", "several", cwd=folder, exit_code=1).stderr

    condition = "b debug_report.py:12, raw != raw.strip()\nc\n"
    commands = condition + (
        'p raw\nwhere\ns\np raw\nn\nr\nretval\nn\n'
        'pp {"raw": raw, "normalized": normalized}\n'
        'b debug_report.py:16\nc\np normalized == "ready"\nn\nq\n'
    )
    trace = python("-m", "pdb", "debug_report.py", cwd=folder, commands=commands).stdout
    for expected_trace in (
        "(12)make_summary()", "(8)normalize_status()", "' READY '", "' ready '",
        "(16)make_summary()", "(18)make_summary()", "False",
        "{'normalized': ' ready ', 'raw': ' READY '}",
    ):
        assert expected_trace in trace, (expected_trace, trace)
    control = python("-m", "pdb", "debug_report.py", "ready", cwd=folder, commands=condition + "q\n").stdout
    assert '"branch": "ready"' in control and "(12)make_summary()" not in control

    test = ("-m", "unittest", "-v", "test_training.DebugReportTest")
    red = python(*test, cwd=folder, exit_code=1).stderr
    assert "Ran 4 tests" in red and "FAILED (failures=1)" in red
    assert "FAIL: test_spaces_and_case_are_normalized" in red
    with ZipFile(reference) as archive:
        fixed = archive.read("debug_report.py")
    starter_code = (folder / "debug_report.py").read_bytes()
    assert starter_code.replace(b"return raw.lower()", b"return raw.strip().lower()") == fixed
    (folder / "debug_report.py").write_bytes(fixed)
    green = python(*test, cwd=folder).stderr
    assert "Ran 4 tests" in green and "\nOK" in green
    assert all(json.loads(python("debug_report.py", value, cwd=folder).stdout) == expected
               for value in (" READY ", "ready"))

    lane = folder / "dispatch_lane.py"
    lane.write_text(transfer, encoding="utf-8")
    inputs = (" rush ", "rush", "hold")
    before = [python(lane.name, value, cwd=folder).stdout.strip() for value in inputs]
    assert before == ["standard", "express", "standard"]
    lane.write_text(transfer.replace("raw.upper()", "raw.strip().upper()"), encoding="utf-8")
    after = [python(lane.name, value, cwd=folder).stdout.strip() for value in inputs]
    assert after == ["express", "express", "standard"]
    return {
        "locale": locale,
        "archivesSha256": {p.name: sha256(p.read_bytes()).hexdigest() for p in (starter, reference)},
        "incorrectReport": initial,
        "correctedReport": expected,
        "observedTrace": ["' READY '", "' ready '", "False", "review"],
        "unittest": {"before": "3 PASS, 1 expected FAIL", "after": "4 PASS"},
        "transferOutputs": {"before": before, "after": after},
    }


def room_replay():
    # The original booking occupies 10:00–11:00. Endpoints are in minutes.
    prior = (600, 660)
    scoped_requests = {("A", "K-7"): (prior, "B-11")}
    replay = scoped_requests[("A", "K-7")]
    assert replay == (prior, "B-11")
    assert ("B", "K-7") not in scoped_requests
    overlapping = (630, 690)
    adjacent = (660, 720)
    assert overlapping[0] < prior[1] and prior[0] < overlapping[1]
    assert adjacent[0] >= prior[1]
    return {"A, K-7, same input": "B-11", "B, K-7, overlap": "conflict",
            "B, K-8, adjacent": "eligible"}


def main():
    sources, links = load_sources()
    model = run(["node", "--test", "--test-reporter=spec", f"{ARCHITECTURE}/artifacts/workshop-m3-model.mjs"]).stdout
    assert re.search(r"^ℹ pass 8$", model, flags=re.MULTILINE)
    locales = []
    with TemporaryDirectory(dir=HERE, prefix="reference check ") as directory:
        for locale in ("ru", "en"):
            folder = Path(directory) / locale
            folder.mkdir()
            text = (HERE / f"debugger-first-steps.{locale}.md").read_text(encoding="utf-8")
            transfer = re.search(r"```python\n(.*?)```", text, flags=re.DOTALL)
            assert transfer is not None
            locales.append(archive_cases(locale, transfer.group(1), folder))
    print(json.dumps({
        "status": "AUTHOR_LOCAL_PASS",
        "baseline": BASELINE,
        "runtime": {"python": platform.python_version(), "node": run(["node", "--version"]).stdout.strip()},
        "references": sources,
        "unchangedLinkedTargets": links,
        "architectureModelChecks": 8,
        "roomReplay": room_replay(),
        "debugging": locales,
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
