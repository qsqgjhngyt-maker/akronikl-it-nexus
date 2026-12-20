"""Assemble Tools M6 using the accepted M4/M5 files and M6 source materials."""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path, PurePosixPath
import posixpath
import re
import sys
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


COURSE = Path(__file__).resolve().parent.parent / "courses" / "se-tools"
DOCUMENTS = COURSE / "preview" / "documents"
ACCEPTED = {
    "m4.ru-starter.zip": "95913f406c2c981925f6614aa2b6798d275aa63859342e6ab8d240c8e23debc2",
    "m5.ru-starter.zip": "505f2139ae2f304cb804f7c74c96242430e7e1fba649de551b327d34943e4695",
    "m5.ru-sources.zip": "c5dbae38778ec71c75534b9389e73adea60aa50fa0aede1953c3b062e04fe8dd",
}
SLUGS = (
    "reproducible-developer-workspace", "deploy-existing-project",
    "diagnose-and-restore-environment", "handoff-developer-workspace",
)
PROGRAMS = {"debug_report.py", "equipment_summary.py", "measure_equipment.py", "test_training.py"}
LOCALES = ("ru", "en")


def digest(data):
    return sha256(data).hexdigest()


def accepted(name):
    raw = (DOCUMENTS / name).read_bytes()
    if digest(raw) != ACCEPTED[name]:
        raise ValueError(f"Accepted archive has changed: {name}")
    with ZipFile(BytesIO(raw)) as source:
        rows = json.loads(source.read("SHA256.json"))["files"]
        if len(rows) + 1 != len(source.namelist()):
            raise ValueError(f"Unexpected contents: {name}")
        files = {}
        for row in rows:
            filename = row["path"]
            path = PurePosixPath(filename)
            if (not path.parts or path.is_absolute() or ".." in path.parts
                    or "\\" in filename or filename in files):
                raise ValueError(f"Invalid archive member: {filename}")
            data = source.read(filename)
            if digest(data) != row["sha256"]:
                raise ValueError(f"Incorrect member checksum: {filename}")
            files[filename] = data
        return files


def training_input(reference):
    m4 = accepted("m4.ru-starter.zip")
    m5_name = "m5.ru-sources.zip" if reference else "m5.ru-starter.zip"
    m5 = accepted(m5_name)
    a = {"variant-a-service-desk/" + name.removeprefix("service-desk/"): data
         for name, data in m4.items() if name.startswith("service-desk/")}
    b = {"variant-b-packages/" + name: data for name, data in m4.items()
         if name.startswith(("project-a/", "project-b/", "wheelhouse/", "source/"))
         or name in {"README.md", "LICENSE", "build_wheels.py"}}
    c = {"variant-c-debugging/" + name: m5[name] for name in PROGRAMS}
    if len(a) != 17 or len(b) != 14 or len(c) != 4:
        raise ValueError("Expected the accepted inputs for all three variants.")
    return a | b | c


def text(path):
    return path.read_text(encoding="utf-8").replace("\r\n", "\n")


def workspace_guides(reference):
    paths = (
        [f"lessons/{slug}.{locale}.md" for slug in SLUGS for locale in LOCALES]
        + [f"workshop-workspace-handoff-case.{locale}.md" for locale in LOCALES]
        + [f"artifacts/workspace-handoff-template.{locale}.md" for locale in LOCALES]
    )
    if reference:
        paths.extend(f"artifacts/workspace-handoff-example.{locale}.md" for locale in LOCALES)
    available = set(paths)

    def offline_link(source, match):
        label, target = match.groups()
        if target.startswith("https://"):
            return match[0]
        dest = posixpath.normpath(posixpath.join(posixpath.dirname(source), target))
        return match[0] if dest in available else label

    guides = {}
    for filename in paths:
        guides["guides/" + filename] = re.sub(
            r"\[([^\]]+)\]\(([^)]+)\)",
            lambda match: offline_link(filename, match), text(COURSE / filename),
        ).encode("utf-8")
    return guides


def build_archive(locale, kind):
    reference = kind == "sources"
    files = training_input(reference) | workspace_guides(reference)
    csv_name = "verification.csv" if reference else "verification-template.csv"
    files[csv_name] = (DOCUMENTS / f"m6.{locale}-{csv_name}").read_bytes()
    for language in LOCALES:
        files[f"START.{language}.md"] = text(COURSE / f"documentation/m6-kit/START.{language}.md").encode("utf-8")
        if reference:
            files[f"reference/report.{language}.pdf"] = (DOCUMENTS / f"m6.{language}-example.pdf").read_bytes()
            notice = ("Сверьте после самостоятельной попытки.\n\n" if language == "ru"
                      else "Use for comparison after your own attempt.\n\n")
            files[f"START.{language}.md"] = notice.encode("utf-8") + files[f"START.{language}.md"]
    manifest = {"schemaVersion": 1, "variant": kind, "primaryLocale": locale,
                "files": [{"path": name, "sha256": digest(blob)} for name, blob in sorted(files.items())]}
    files["SHA256.json"] = (json.dumps(manifest, indent=2) + "\n").encode("utf-8")
    stream = BytesIO()
    with ZipFile(stream, "w") as archive:
        for name, data in sorted(files.items()):
            item = ZipInfo(name, (2026, 12, 5, 0, 0, 0))
            item.external_attr = 0o100644 << 16
            archive.writestr(item, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    return stream.getvalue()


def build(check):
    index = DOCUMENTS / "index.json"
    records = [record for record in json.loads(text(index))["files"]
               if not record["file"].startswith("m6.")]
    for locale in LOCALES:
        source = digest((COURSE / "documentation" / f"m6.{locale}.json").read_bytes())
        stem = f"m6.{locale}-"
        starter = build_archive(locale, "starter")
        outputs = {
            stem + "starter.zip": starter,
            stem + "starter.sha256.txt": f"{digest(starter)}  {stem}starter.zip\n".encode("ascii"),
            stem + "sources.zip": build_archive(locale, "sources"),
        }
        for filename, data in outputs.items():
            file = DOCUMENTS / filename
            if check:
                if file.read_bytes() != data:
                    raise ValueError(f"Archive or checksum drift: {filename}")
            else:
                file.write_bytes(data)
        names = [stem + suffix for suffix in (
            "template.docx", "example.docx", "example.pdf", "verification-template.csv", "verification.csv")]
        for filename in [*names, *outputs]:
            data = (DOCUMENTS / filename).read_bytes()
            records.append({"file": filename, "sourceSha256": source, "bytes": len(data), "sha256": digest(data)})
    new_index = json.dumps({"schemaVersion": 1, "files": records}, indent=2) + "\n"
    if check:
        if text(index) != new_index:
            raise ValueError("Document index drift.")
    else:
        index.write_text(new_index, encoding="utf-8", newline="\n")
    print(f"{len(LOCALES) * 8} M6 documents, packages and checksums {'checked' if check else 'indexed'}.")


if __name__ == "__main__":
    if sys.argv[1:] not in ([], ["--check"]):
        raise SystemExit("Usage: build-tools-m6-kit.py [--check]")
    build("--check" in sys.argv)
