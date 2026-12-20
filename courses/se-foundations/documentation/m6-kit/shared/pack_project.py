"""Build a deterministic ZIP from the files you select for your capstone."""

import argparse
from hashlib import sha256
import json
from pathlib import Path
import re
from zipfile import ZIP_STORED, ZipFile, ZipInfo


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--version", required=True)
    parser.add_argument("files", nargs="+")
    args = parser.parse_args()
    if re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", args.version) is None:
        parser.error("The teaching release uses major.minor.patch")
    root = args.root.resolve()
    payload = {}
    for name in args.files:
        source = (root / name).resolve()
        if not source.is_relative_to(root) or not source.is_file() or source == args.out.resolve():
            parser.error(f"Choose an existing source file within --root: {name}")
        relative = source.relative_to(root).as_posix()
        if relative in {"SHA256.json", "VERSION.txt"}:
            parser.error(f"Reserved archive name: {relative}")
        payload[relative] = source.read_bytes()
    payload["VERSION.txt"] = (args.version + "\n").encode("ascii")
    manifest = {name: sha256(data).hexdigest() for name, data in payload.items()}
    payload["SHA256.json"] = (json.dumps(manifest, sort_keys=True, indent=2) + "\n").encode("utf-8")
    with ZipFile(args.out, "x", compression=ZIP_STORED) as archive:
        for name, data in sorted(payload.items()):
            entry = ZipInfo(name, date_time=(2026, 12, 4, 0, 0, 0))
            entry.create_system = 0
            archive.writestr(entry, data)
    print(sha256(args.out.read_bytes()).hexdigest(), args.out.name)


if __name__ == "__main__":
    main()
