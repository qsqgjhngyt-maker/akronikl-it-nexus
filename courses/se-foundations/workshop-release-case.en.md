# Workshop case. Releasing and maintaining Nexus Service Desk

The workshop will maintain a local teaching request register. Release the baseline, preserve old data across an update, and verify program rollback. Use a separate lab to investigate an operator summary defect and accept a verified corrective release.

## Prepare the environment

Extract the starter from Documents and templates into a new directory. Open a terminal in `examples/nexus-service-desk/`, which contains `release_lab.py` and `packages`. You need Python 3.12 or later with its standard library and SQLite 3.37 or later for `STRICT` tables. The commands below use separate `lab` and `incident-lab` directories and synthetic values only. Use new directory names for repeat runs and retain your previous report.

| Version | Package path | Purpose |
| --- | --- | --- |
| 1.0.0 | `packages/service-desk-1.0.0.zip` | Working baseline with a CLI and file-backed SQLite |
| 1.1.0 | `packages/service-desk-1.1.0.zip` | Compatible update that adds `inspect` |
| 1.1.1-lab.1 | `packages/diagnostic/service-desk-1.1.1-lab.1.zip` | Deliberately faulty training edition for the separate incident |
| 1.1.2 | `packages/service-desk-1.1.2.zip` | Corrective release |

Compare one ZIP digest with `packages/SHA256SUMS.txt`. The first command prints the file's SHA-256. The `verify` command checks archive contents against the internal manifest. A reference digest obtained earlier establishes integrity relative to that reference. Confirming the publisher requires a separately trusted channel or signature verification. The local exercise needs neither public distribution nor signing.

```sh
python -c "import hashlib,pathlib; print(hashlib.sha256(pathlib.Path('packages/service-desk-1.0.0.zip').read_bytes()).hexdigest())"
python release_lab.py --lab lab verify packages/service-desk-1.0.0.zip
```

Build your own set from the supplied unmodified sources in a new `rebuilt` directory. Compare the rebuilt ZIP digests with the references. Look at `SHA256.json` inside a selected ZIP and note which files it describes. Explain the difference between an external ZIP digest and the internal content digests in your report.

```sh
python build_releases.py --source source --out rebuilt
```

## Run A. Install, update compatibly and return

The `echo` examples use ASCII only and work in Bash and PowerShell. After each step read the JSON and exit status. If the starting database already exists, choose another `--lab` directory. A fresh database assigns `R-101` to the first request. The following commands assume this initial condition.

```sh
python release_lab.py --lab lab install packages/service-desk-1.0.0.zip
python release_lab.py --lab lab activate 1.0.0
python release_lab.py --lab lab status
python release_lab.py --lab lab run init
echo '{"equipmentCode":"A-17","description":"First training issue"}' | python release_lab.py --lab lab run register --employee staff-a --key release-first
python release_lab.py --lab lab run find R-101
python release_lab.py --lab lab backup before-update
```

The snapshot was taken with one record. Install and activate `1.1.0`, read the original fields and add a second request using another key.

```sh
python release_lab.py --lab lab verify packages/service-desk-1.1.0.zip
python release_lab.py --lab lab install packages/service-desk-1.1.0.zip
python release_lab.py --lab lab activate 1.1.0
python release_lab.py --lab lab status
python release_lab.py --lab lab run find R-101
echo '{"equipmentCode":"A-18","description":"Second training issue"}' | python release_lab.py --lab lab run register --employee staff-a --key release-second
python release_lab.py --lab lab run find R-102
python release_lab.py --lab lab run inspect
```

Return to `1.0.0`. Look up each record in its own process and replay the second original input. The reply should be `replay` with number `R-102`. Check that `requestNumber` is the sole key inside `payload`.

```sh
python release_lab.py --lab lab activate 1.0.0
python release_lab.py --lab lab status
python release_lab.py --lab lab run find R-101
python release_lab.py --lab lab run find R-102
echo '{"equipmentCode":"A-18","description":"Second training issue"}' | python release_lab.py --lab lab run register --employee staff-a --key release-second
python release_lab.py --lab lab run payload R-102
python release_lab.py --lab lab restore before-update
```

Open both databases in read-only mode. Expect one row in the separate snapshot and two in the active file. Checking the first record's fields establishes that you are reading the intended snapshot. The second record's presence in the active file after `restore` confirms it stayed in place.

```sh
python -c "
from contextlib import closing
from pathlib import Path
import sqlite3

query = 'SELECT request_id, asset_code, description FROM request ORDER BY request_id'
for name in ('lab/data.sqlite3', 'lab/restored/before-update.sqlite3'):
    url = Path(name).resolve().as_uri() + '?mode=ro'
    with closing(sqlite3.connect(url, uri=True)) as database:
        print(name, database.execute(query).fetchall())
"
python release_lab.py --lab lab run find R-102
```

## Run B. The one-job defect

Use a separate `incident-lab`. After one registration, all three editions should see one record and one `PENDING` job. Working editions should show `attention: true`. The defective edition shows `false` under the same conditions even though it exits with 0. Another registration before reproduction hides the required case.

```sh
python release_lab.py --lab incident-lab install packages/service-desk-1.1.0.zip
python release_lab.py --lab incident-lab activate 1.1.0
python release_lab.py --lab incident-lab run init
echo '{"equipmentCode":"A-17","description":"A pending training task"}' | python release_lab.py --lab incident-lab run register --employee staff-a --key incident-first
python release_lab.py --lab incident-lab run inspect
python release_lab.py --lab incident-lab verify packages/diagnostic/service-desk-1.1.1-lab.1.zip
python release_lab.py --lab incident-lab install packages/diagnostic/service-desk-1.1.1-lab.1.zip
python release_lab.py --lab incident-lab activate 1.1.1-lab.1
python release_lab.py --lab incident-lab status
python release_lab.py --lab incident-lab run inspect
python release_lab.py --lab incident-lab run find R-101
python release_lab.py --lab incident-lab activate 1.1.0
python release_lab.py --lab incident-lab run inspect
python release_lab.py --lab incident-lab verify packages/service-desk-1.1.2.zip
python release_lab.py --lab incident-lab install packages/service-desk-1.1.2.zip
python release_lab.py --lab incident-lab activate 1.1.2
python release_lab.py --lab incident-lab status
python release_lab.py --lab incident-lab run inspect
python release_lab.py --lab incident-lab run find R-101
```

Find the `activate` entries for the three versions in `incident-lab/events.jsonl` and the `run` entries with `command: inspect`. Retain their `time`, `version`, `result` and `exitCode` fields. Record the summary output separately. The buggy execution exits with the same status as the correct one, so compare `attention`.

## An acceptance decision another engineer can check

Retain the observed logs from both labs. In a separate fresh lab, exercise `inspect` with zero jobs. Register two requests and check it again. Run the kit's tests from the same directory. They include a changed package file, an unsupported configuration and regression of the 25 accepted test methods on the corrected release. For rejection checks, record where the procedure stops and which files remain accessible afterward.

```sh
python -m unittest discover -s checks -v
```

Write your conclusion using the [template](artifacts/release-lab-template.en.md). Compare your work with the review example in the Academy documents panel after the experiment.
