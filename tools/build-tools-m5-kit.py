"""Build the bilingual debug and profiling lab packages from the authored kit."""

from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


COURSE = Path(__file__).resolve().parent.parent / "courses" / "se-tools"
DOCS = COURSE / "preview" / "documents"
KIT = COURSE / "documentation" / "m5-kit"
PROGRAMS = ("debug_report.py", "equipment_summary.py", "measure_equipment.py", "test_training.py")


def digest(data):
    return sha256(data).hexdigest()


def make_student_sources():
    files = {name: (KIT / name).read_bytes() for name in PROGRAMS}
    report = files["debug_report.py"]
    fixed = b"return raw.strip().lower()"
    if report.count(fixed) != 1:
        raise ValueError("Expected one normalization expression in the reference.")
    files["debug_report.py"] = report.replace(fixed, b"return raw.lower()")
    name = "equipment_summary.py"
    source = files[name]
    header, separator, improvement = source.partition(b"def summarize_once(records):")
    if not separator or not improvement.strip():
        raise ValueError("The optimization reference is missing.")
    files[name] = header + separator + b'''
    """Working baseline. Replace this call with a single pass over records."""
    return summarize_scan(records)
'''
    return files


def package(locale, kind):
    files = make_student_sources()
    files["README.md"] = (KIT / f"README.{locale}.md").read_bytes()
    files["lab-brief.md"] = (COURSE / f"workshop-debug-profile-case.{locale}.md").read_bytes()
    files["analysis-record.md"] = (COURSE / "artifacts" / f"debug-profile-template.{locale}.md").read_bytes()
    files["measurements-template.csv"] = (DOCS / f"m5.{locale}-measurements-template.csv").read_bytes()
    if kind == "sources":
        files.update({name: (KIT / name).read_bytes() for name in PROGRAMS})
        files["reference/analysis-record.md"] = (COURSE / "artifacts" / f"debug-profile-example.{locale}.md").read_bytes()
        files["reference/report.pdf"] = (DOCS / f"m5.{locale}-example.pdf").read_bytes()
        files["reference/measurements.csv"] = (DOCS / f"m5.{locale}-measurements.csv").read_bytes()
        # Keep the captured Windows report's line endings in the downloadable record.
        profile = (KIT / "observed-profile.json").read_text(encoding="utf-8")
        files["reference/profile.json"] = profile.replace("\n", "\r\n").encode("utf-8")
        notice = ("Эталон для сверки после самостоятельной попытки.\n\n" if locale == "ru"
                  else "Worked reference for comparison after your own attempt.\n\n")
        files["README.md"] = notice.encode() + files["README.md"]
    manifest = {"schemaVersion": 1, "variant": kind, "files": [
        {"path": name, "sha256": digest(data)} for name, data in sorted(files.items())]}
    files["SHA256.json"] = (json.dumps(manifest, indent=2) + "\n").encode()
    filename = f"m5.{locale}-{kind}.zip"
    with ZipFile(DOCS / filename, "w") as archive:
        for name, data in sorted(files.items()):
            item = ZipInfo(name, (2026, 12, 5, 0, 0, 0))
            item.external_attr = 0o100644 << 16
            archive.writestr(item, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    return filename


if __name__ == "__main__":
    index = DOCS / "index.json"
    records = [record for record in json.loads(index.read_text(encoding="utf-8"))["files"]
               if not record["file"].startswith("m5.")]
    for locale in ("ru", "en"):
        source = digest((COURSE / "documentation" / f"m5.{locale}.json").read_bytes())
        names = [f"m5.{locale}-{suffix}" for suffix in (
            "template.docx", "example.docx", "example.pdf", "measurements-template.csv", "measurements.csv")]
        names.extend(package(locale, kind) for kind in ("starter", "sources"))
        for name in names:
            data = (DOCS / name).read_bytes()
            records.append({"file": name, "sourceSha256": source, "bytes": len(data), "sha256": digest(data)})
            print(name, digest(data))
    index.write_text(json.dumps({"schemaVersion": 1, "files": records}, indent=2) + "\n",
                     encoding="utf-8", newline="\n")
