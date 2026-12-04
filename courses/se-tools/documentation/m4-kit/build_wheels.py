"""Build the two fixed, local teaching wheels and their exact requirements."""

import argparse
import base64
import csv
from hashlib import sha256
from io import BytesIO, StringIO
import json
from pathlib import Path
import tomllib
from zipfile import ZIP_STORED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent
PACKAGES = {"project-a": "1.0.0", "project-b": "2.0.0"}
WHEEL_TIMESTAMP = (2026, 12, 4, 0, 0, 0)


def record_hash(content):
    digest = sha256(content).digest()
    encoded = base64.urlsafe_b64encode(digest).decode("ascii").rstrip("=")
    return "sha256=" + encoded


def make_wheel(source):
    with (source / "pyproject.toml").open("rb") as project_file:
        configuration = tomllib.load(project_file)
    metadata = configuration["project"]
    package = configuration["tool"]["nexus-academy-wheel"]["import-name"]
    dist = f"{package}-{metadata['version']}.dist-info"
    headers = [
        "Metadata-Version: 2.1",
        f"Name: {metadata['name']}",
        f"Version: {metadata['version']}",
        f"Summary: {metadata['description']}",
        f"Requires-Python: {metadata['requires-python']}",
        f"License: {metadata['license']}",
    ]
    headers.extend(f"Requires-Dist: {requirement}" for requirement in metadata["dependencies"])
    files = {
        f"{package}/__init__.py": (source / package / "__init__.py").read_bytes(),
        f"{dist}/METADATA": ("\n".join(headers) + "\n\n").encode("utf-8"),
        f"{dist}/WHEEL": (
            "Wheel-Version: 1.0\nGenerator: nexus-academy-lab\n"
            "Root-Is-Purelib: true\nTag: py3-none-any\n"
        ).encode("ascii"),
        f"{dist}/LICENSE": (ROOT / "LICENSE").read_bytes(),
    }
    record_path = f"{dist}/RECORD"
    record = StringIO(newline="")
    writer = csv.writer(record, lineterminator="\n")
    writer.writerows((path, record_hash(content), len(content)) for path, content in sorted(files.items()))
    writer.writerow((record_path, "", ""))

    result = BytesIO()
    with ZipFile(result, "w", compression=ZIP_STORED) as wheel:
        for path, content in sorted(files.items()):
            write_member(wheel, path, content)
        write_member(wheel, record_path, record.getvalue().encode("utf-8"))
    return f"{package}-{metadata['version']}-py3-none-any.whl", result.getvalue()


def write_member(wheel, path, content):
    # Fixed member order, times, attributes and no codec version dependency.
    member = ZipInfo(path, date_time=WHEEL_TIMESTAMP)
    member.create_system = 3
    member.external_attr = 0o100644 << 16
    wheel.writestr(member, content, compress_type=ZIP_STORED)


def build(output):
    wheelhouse = output / "wheelhouse"
    wheelhouse.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for project, version in PACKAGES.items():
        name, wheel = make_wheel(ROOT / "source" / version)
        wheel_path = wheelhouse / name
        wheel_path.write_bytes(wheel)
        digest = sha256(wheel).hexdigest()
        manifest[name] = digest
        requirement = output / project / "requirements.txt"
        requirement.parent.mkdir(parents=True, exist_ok=True)
        requirement.write_text(f"nexus-lab-units=={version} --hash=sha256:{digest}\n",
                               encoding="ascii", newline="\n")
    (wheelhouse / "SHA256SUMS.txt").write_text(
        "".join(f"{digest}  {name}\n" for name, digest in sorted(manifest.items())),
        encoding="ascii", newline="\n")
    return manifest


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT,
                        help="Directory for wheelhouse and the two requirements files")
    args = parser.parse_args()
    print(json.dumps(build(args.out), sort_keys=True))


if __name__ == "__main__":
    main()
