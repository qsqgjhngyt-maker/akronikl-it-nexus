"""Package the IDE lab from the accepted M2 copy of Service Desk 1.1.2."""

from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


COURSE = Path(__file__).resolve().parent.parent / "courses" / "se-tools"
DOCUMENTS = COURSE / "preview" / "documents"
KIT = COURSE / "documentation" / "m3-kit"
PROJECT = "examples/nexus-service-desk/source/"
ENTRY = "workspace/service_desk/__main__.py"
PARSER = b"        command = commands.add_parser(name)"
HELP = b'        if name == "find":\n            command.description = "Look up a saved request by its number."'


def digest(data):
    return sha256(data).hexdigest()


def package(locale, kind):
    baseline = DOCUMENTS / f"m2.{locale}-starter.zip"
    with ZipFile(baseline) as accepted:
        files = {"workspace/" + name.removeprefix(PROJECT): accepted.read(name)
                 for name in accepted.namelist() if name.startswith(PROJECT) and not name.endswith("/")}
    if files[ENTRY].count(PARSER) != 1:
        raise ValueError("The accepted Service Desk entry point changed.")

    files["README.md"] = (KIT / f"README.{locale}.md").read_bytes()
    files["ide-operations.md"] = (KIT / f"ide-operations.{locale}.md").read_bytes()
    files["lab-brief.md"] = (COURSE / f"workshop-ide-case.{locale}.md").read_bytes()
    files["ide-change-template.md"] = (COURSE / "artifacts" / f"ide-change-template.{locale}.md").read_bytes()
    files["workspace/checks/test_m3_find_help.py"] = (KIT / "test_m3_find_help.py").read_bytes()
    if kind == "sources":
        newline = b"\r\n" if b"\r\n" in files[ENTRY] else b"\n"
        files[ENTRY] = files[ENTRY].replace(PARSER, PARSER + newline + HELP.replace(b"\n", newline))
        files["reference/verification-record.pdf"] = (DOCUMENTS / f"m3.{locale}-example.pdf").read_bytes()
        files["reference/verification-source.json"] = (COURSE / "documentation" / f"m3.{locale}.json").read_bytes()
        readme = files["README.md"].decode("utf-8")
        heading, remainder = readme.split("\n\n", 1)
        notice = ("Вы открыли эталон. Сравните его со своей работой после самостоятельной попытки."
                  if locale == "ru" else "This archive contains the worked example. Compare it after your own attempt.")
        files["README.md"] = f"{heading}\n\n{notice}\n\n{remainder}".encode("utf-8")

    for image in (COURSE / "preview" / "ide").glob("*.png"):
        files["screenshots/" + image.name] = image.read_bytes()
    manifest = {
        "schemaVersion": 1,
        "source": baseline.name,
        "sourceSha256": digest(baseline.read_bytes()),
        "files": [{"path": name, "sha256": digest(data)} for name, data in sorted(files.items())],
    }
    files["SHA256.json"] = (json.dumps(manifest, indent=2) + "\n").encode("utf-8")
    filename = f"m3.{locale}-{kind}.zip"
    with ZipFile(DOCUMENTS / filename, "w") as archive:
        for name, data in sorted(files.items()):
            entry = ZipInfo(name, (2026, 12, 4, 0, 0, 0))
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    return filename


if __name__ == "__main__":
    index_file = DOCUMENTS / "index.json"
    records = json.loads(index_file.read_text(encoding="utf-8"))["files"]
    records = [record for record in records if not record["file"].startswith("m3.")]
    for language in ("ru", "en"):
        source_sha = digest((COURSE / "documentation" / f"m3.{language}.json").read_bytes())
        archives = [package(language, kind) for kind in ("starter", "sources")]
        formats = [f"m3.{language}-{suffix}" for suffix in ("template.docx", "example.docx", "example.pdf")]
        for filename in formats + archives:
            contents = (DOCUMENTS / filename).read_bytes()
            records.append({"file": filename, "sourceSha256": source_sha, "bytes": len(contents),
                            "sha256": digest(contents)})
            print(filename, digest(contents))
    with index_file.open("w", encoding="utf-8", newline="\n") as stream:
        json.dump({"schemaVersion": 1, "files": records}, stream, indent=2)
        stream.write("\n")
