"""Create bilingual M4 archives from the checked wheelhouse and approved Service Desk."""

from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo


COURSE = Path(__file__).resolve().parent.parent / "courses" / "se-tools"
DOCS = COURSE / "preview" / "documents"
KIT = COURSE / "documentation" / "m4-kit"
EXAMPLE = "examples/nexus-service-desk/"
RELEASE = "packages/service-desk-1.1.2.zip"
RELEASE_SHA256 = "3cb8a9eff05833a11f3aa45d4ce93b942e6b11888ab614013c68dbd155513b84"
BASELINE_SHA256 = {
    "ru": "6d676d09f91d914abb7ec89d8b16ccc33f6354620aff8a45d82de17989ec1614",
    "en": "ee88e3411066711b18802cd662554af86174c22a2fe442d71695b9a87693152a",
}
FILES = ("README.md", "LICENSE", "build_wheels.py", "wheelhouse/SHA256SUMS.txt")


def digest(data):
    return sha256(data).hexdigest()


def teaching_files():
    names = list(FILES)
    for project, version in (("project-a", "1.0.0"), ("project-b", "2.0.0")):
        wheel = f"nexus_lab_units-{version}-py3-none-any.whl"
        wheel_path = "wheelhouse/" + wheel
        requirements = project + "/requirements.txt"
        locked = f"nexus-lab-units=={version} --hash=sha256:{digest((KIT / wheel_path).read_bytes())}"
        if (KIT / requirements).read_text(encoding="utf-8").strip() != locked:
            raise ValueError(f"Requirements and wheel do not match for {project}.")
        names.extend((wheel_path, requirements, project + "/app.py",
                      f"source/{version}/pyproject.toml", f"source/{version}/nexus_lab_units/__init__.py"))
    return {name: (KIT / name).read_bytes() for name in names}


def accepted_service_desk(locale):
    source = DOCS / f"m2.{locale}-starter.zip"
    baseline = source.read_bytes()
    if digest(baseline) != BASELINE_SHA256[locale]:
        raise ValueError(f"Expected the accepted M2 archive for {locale}.")
    prefix = EXAMPLE + "source/"
    with ZipFile(BytesIO(baseline)) as archive:
        files = {"service-desk/" + name.removeprefix(prefix): archive.read(name)
                 for name in archive.namelist() if name.startswith(prefix) and not name.endswith("/")}
        release = archive.read(EXAMPLE + RELEASE)
    if len(files) != 14 or digest(release) != RELEASE_SHA256:
        raise ValueError("The approved Service Desk package changed.")
    with ZipFile(BytesIO(release)) as archive:
        dependencies, = [name for name in archive.namelist() if name.endswith("/DEPENDENCIES.md") or name == "DEPENDENCIES.md"]
        files["service-desk/DEPENDENCIES.md"] = archive.read(dependencies)
    files["service-desk/" + RELEASE] = release
    return files


def package(locale, kind):
    files = teaching_files()
    files.update(accepted_service_desk(locale))
    files["lab-brief.md"] = (COURSE / f"workshop-dependencies-case.{locale}.md").read_bytes()
    files["dependency-passport.md"] = (COURSE / "artifacts" / f"dependency-passport-template.{locale}.md").read_bytes()
    files["service-desk/README-m4.md"] = (KIT / f"service-desk.{locale}.md").read_bytes()
    if kind == "sources":
        files["reference/passport.md"] = (COURSE / "artifacts" / f"dependency-passport-example.{locale}.md").read_bytes()
        files["reference/verification-record.pdf"] = (DOCS / f"m4.{locale}-example.pdf").read_bytes()
        files["reference/verification-source.json"] = (COURSE / "documentation" / f"m4.{locale}.json").read_bytes()
    manifest = {
        "schemaVersion": 1,
        "serviceDeskVersion": "1.1.2",
        "serviceDeskSourceSha256": BASELINE_SHA256[locale],
        "files": [{"path": name, "sha256": digest(data)} for name, data in sorted(files.items())],
    }
    files["SHA256.json"] = (json.dumps(manifest, indent=2) + "\n").encode("utf-8")
    filename = f"m4.{locale}-{kind}.zip"
    with ZipFile(DOCS / filename, "w") as archive:
        for name, data in sorted(files.items()):
            item = ZipInfo(name, (2026, 12, 5, 0, 0, 0))
            item.external_attr = 0o100644 << 16
            archive.writestr(item, data, compress_type=ZIP_DEFLATED, compresslevel=9)
    return filename


if __name__ == "__main__":
    index = DOCS / "index.json"
    records = json.loads(index.read_text(encoding="utf-8"))["files"]
    records = [record for record in records if not record["file"].startswith("m4.")]
    for locale in ("ru", "en"):
        source_hash = digest((COURSE / "documentation" / f"m4.{locale}.json").read_bytes())
        names = [f"m4.{locale}-{suffix}" for suffix in ("template.docx", "example.docx", "example.pdf")]
        names.extend(package(locale, kind) for kind in ("starter", "sources"))
        for filename in names:
            data = (DOCS / filename).read_bytes()
            records.append({"file": filename, "sourceSha256": source_hash, "bytes": len(data), "sha256": digest(data)})
            print(filename, digest(data))
    with index.open("w", encoding="utf-8", newline="\n") as stream:
        json.dump({"schemaVersion": 1, "files": records}, stream, indent=2)
        stream.write("\n")
