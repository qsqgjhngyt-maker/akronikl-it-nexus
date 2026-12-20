"""Create the four deterministic teaching archives using the standard library."""

import argparse
import hashlib
from io import BytesIO
import json
from pathlib import Path
from zipfile import ZIP_STORED, ZipFile, ZipInfo

PAYLOAD = (
    "release_cli.py", "intake/main.py", "intake/README.md", "intake/test_intake.py",
    "intake/fixtures/valid.json", "intake/fixtures/invalid-description.json", "service_desk/__main__.py",
    "service_desk/store.py", "service_desk/README.md", "service_desk/examples/valid.json",
    "service_desk/data/workshop-data-model.sql", "service_desk/data/workshop-data-fixture.sql",
    "service_desk/tests/test_file_storage.py", "quality_checks/test_quality.py",
)
EDITIONS = (
    ("1.0.0", None, False, "Первый рабочий выпуск R1–R4.", "First working release covering R1–R4."),
    ("1.1.0", 1, False, "Команда inspect показывает число заявок и ожидающих задач.",
     "The inspect command reports requests and pending jobs."),
    ("1.1.1-lab.1", 2, True, "Учебное отклонение в пороге attention, случай ровно одной PENDING.",
     "Teaching-only deviation in the attention threshold when exactly one job is pending."),
    ("1.1.2", 1, False, "Исправлен порог attention. Формат данных и команды сохранены.",
     "The attention threshold is corrected. Data format and commands are preserved."),
)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def json_bytes(value):
    return (json.dumps(value, sort_keys=True, indent=2) + "\n").encode("utf-8")


def document(ru, en):
    return ("# RU\n\n" + ru + "\n\n# EN\n\n" + en + "\n").encode("utf-8")


def package_payload(files, edition):
    version, threshold, diagnostic, note_ru, note_en = edition
    label = "Nexus Service Desk " + version
    return {**files,
        "RELEASE.json": json_bytes({"name": "Nexus Service Desk", "version": version,
                                    "sqliteUserVersion": 0, "diagnostic": diagnostic,
                                    "operatorSummaryThreshold": threshold}),
        "README.md": document(f"{label}. Локальный учебный CLI. Начните с INSTALL.md.",
                              f"{label}. Local teaching CLI. Start with INSTALL.md."),
        "INSTALL.md": document("Из папки лабораторной выполните `python release_lab.py --lab lab install <путь к ZIP>`, "
                               "затем `activate` с номером из RELEASE.json. Создайте новую учебную базу командой `run init`.",
                               "From the lab folder, run `python release_lab.py --lab lab install <path to ZIP>`, "
                               "then `activate` with the version from RELEASE.json. Run `run init` only for a new lab database."),
        "UPDATE.md": document("Установите пакет рядом с прежним и выберите версию через activate. "
                              "Проверьте status и find ранее сохранённой заявки. Для отката укажите старую совместимую версию. "
                              "Файл данных остаётся на месте.",
                              "Install the package next to the previous edition and use activate to select a version. "
                              "Check status and find an earlier request. Activate the preceding compatible version to roll back. "
                              "The database stays in place."),
        "RELEASE_NOTES.md": document(f"{label}. {note_ru}", f"{label}. {note_en}"),
        "CHANGELOG.md": document(
            "\n".join(f"- {item[0]} · {item[3]}" for item in EDITIONS[:EDITIONS.index(edition) + 1]),
            "\n".join(f"- {item[0]} · {item[4]}" for item in EDITIONS[:EDITIONS.index(edition) + 1])),
        "DEPENDENCIES.md": document("Требуются Python 3.12+ и SQLite 3.37+ (STRICT). Дополнительных пакетов нет. "
                                   "Python распространяется по лицензии PSF, SQLite — public domain. "
                                   "В ZIP входят только учебные исходники, без интерпретатора и библиотеки SQLite.",
                                   "Requires Python 3.12+ and SQLite 3.37+ for STRICT tables. No add-on packages. "
                                   "Python uses the PSF license; SQLite is public domain. "
                                   "The ZIP includes teaching sources, without the interpreter or SQLite binary."),
        "LIMITATIONS.md": document("SQLite ограничена согласованным форматом user_version=0. Учебный пакет работает "
                                   "на синтетических данных и не отправляет уведомления. В диагностической редакции "
                                   "маркер attention в ответе отличается при одной ожидающей задаче.",
                                   "SQLite uses the agreed user_version=0. The lab uses synthetic data and simulates observations. "
                                   "In the diagnostic edition, attention is incorrect when a single item is pending."),
    }


def build_set(files):
    artifacts = {}
    for edition in EDITIONS:
        version, _, diagnostic, *_ = edition
        payload = package_payload(files, edition)
        hashes = {name: digest(data) for name, data in payload.items()}
        stream = BytesIO()
        with ZipFile(stream, "w", compression=ZIP_STORED) as archive:
            # Stable order, timestamps and storage mode yield exact bytes across repeat builds.
            for name, data in sorted({**payload, "SHA256.json": json_bytes(hashes)}.items()):
                entry = ZipInfo(name, (2026, 12, 4, 0, 0, 0))
                entry.create_system = 0
                archive.writestr(entry, data)
        folder = "diagnostic/" if diagnostic else ""
        artifacts[f"{folder}service-desk-{version}.zip"] = stream.getvalue()
    listing = "".join(f"{digest(data)}  {name}\n" for name, data in sorted(artifacts.items()))
    return {**artifacts, "SHA256SUMS.txt": listing.encode("ascii")}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    arguments = parser.parse_args()
    files = {name: (arguments.source / name).read_bytes() for name in PAYLOAD}
    for name, data in build_set(files).items():
        output = arguments.out / name
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_bytes(data)


if __name__ == "__main__":
    main()
