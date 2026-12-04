"""Package the Tools M2 lab from the accepted Service Desk example."""

from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


COURSE = Path(__file__).resolve().parent.parent / "courses" / "se-tools"
DOCUMENTS = COURSE / "preview" / "documents"
KIT = COURSE / "documentation" / "m2-kit"
EXAMPLE = "examples/nexus-service-desk/"
RELEASE = EXAMPLE + "packages/service-desk-1.1.2.zip"
RELEASE_SHA256 = "3cb8a9eff05833a11f3aa45d4ce93b942e6b11888ab614013c68dbd155513b84"


def digest(data):
    return sha256(data).hexdigest()


def package(locale, kind):
    baseline = DOCUMENTS / f"m1.{locale}-starter.zip"
    with ZipFile(baseline) as accepted:
        files = {name: accepted.read(name) for name in accepted.namelist()
                 if name.startswith(EXAMPLE) and not name.endswith("/")}
    if digest(files[RELEASE]) != RELEASE_SHA256:
        raise ValueError("The accepted training release changed.")

    script = "starter" if kind == "starter" else "reference"
    readme = (KIT / f"README.{locale}.md").read_text(encoding="utf-8")
    if kind == "sources":
        statement = ("Вы открыли эталон. Используйте его для сверки после самостоятельной попытки."
                     if locale == "ru" else "This is the worked example. Use it to compare after your own attempt.")
        heading, remainder = readme.split("\n\n", 1)
        readme = f"{heading}\n\n{statement}\n\n{remainder}"
        files["reference/verification-record.pdf"] = (DOCUMENTS / f"m2.{locale}-example.pdf").read_bytes()
        files["reference/verification-source.json"] = (COURSE / "documentation" / f"m2.{locale}.json").read_bytes()
        files["courses/se-tools/preview/beginner/vscode-workspace.png"] = (
            COURSE / "preview" / "beginner" / "vscode-workspace.png").read_bytes()

    files["README.md"] = readme.encode("utf-8")
    files["terminal-commands.md"] = (KIT / f"terminal-commands.{locale}.md").read_bytes()
    files["lab-brief.md"] = (COURSE / f"workshop-terminal-case.{locale}.md").read_bytes()
    files["terminal-run-template.md"] = (COURSE / "artifacts" / f"terminal-run-template.{locale}.md").read_bytes()
    files["check-workspace.ps1"] = (KIT / script / "check-workspace.ps1").read_bytes()
    files["negative-cases/failing_test.py"] = (KIT / "failing_test.py").read_bytes()
    manifest = {
        "schemaVersion": 1,
        "source": baseline.name,
        "sourceSha256": digest(baseline.read_bytes()),
        "files": [{"path": name, "sha256": digest(data)} for name, data in sorted(files.items())],
    }
    files["SHA256.json"] = (json.dumps(manifest, indent=2) + "\n").encode("utf-8")
    filename = f"m2.{locale}-{kind}.zip"
    destination = DOCUMENTS / filename
    with ZipFile(destination, "w") as archive:
        for name, data in sorted(files.items()):
            entry = ZipInfo(name, (2026, 12, 4, 0, 0, 0))
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    return filename


if __name__ == "__main__":
    index_file = DOCUMENTS / "index.json"
    records = json.loads(index_file.read_text(encoding="utf-8"))["files"]
    records = [record for record in records if not record["file"].startswith("m2.")]
    for language in ("ru", "en"):
        source_sha = digest((COURSE / "documentation" / f"m2.{language}.json").read_bytes())
        archives = [package(language, kind) for kind in ("starter", "sources")]
        formats = [f"m2.{language}-{suffix}" for suffix in ("template.docx", "example.docx", "example.pdf")]
        for filename in formats + archives:
            contents = (DOCUMENTS / filename).read_bytes()
            records.append({"file": filename, "sourceSha256": source_sha, "bytes": len(contents),
                            "sha256": digest(contents)})
            print(filename, digest(contents))
    with index_file.open("w", encoding="utf-8", newline="\n") as stream:
        json.dump({"schemaVersion": 1, "files": records}, stream, indent=2)
        stream.write("\n")
