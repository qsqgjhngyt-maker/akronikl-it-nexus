# Worked Service Desk dossier for comparison after an attempt

Compare the order of evidence with your own work. This reference demonstrates a local Service Desk summary using accepted teaching data. Your project retains the decisions and inputs of its chosen domain.

## Goal and scope

The operator needs totals for selected equipment. REF-01 defines a local read of request and pending-job counts for one code. Known equipment with no requests produces zero counts. An unknown code returns `unknown_equipment` with exit code 2. Registration, exact replay, and the external `ProviderPayload` remain under the accepted contract.

The summary is a separate command over the same file. That preserves the established registration path and makes the observed summary independently checkable. Materials in `appendices/` connect requirements, process models, data design, the prototype and prior decisions. Protocols in `evidence/` refer to identified local runs.

## Clean start and REF-01 verification

Extract the reference to a new directory. Run the commands from `examples/nexus-service-desk/`. Use Python 3.12 or later with SQLite 3.37 or later. The example creates the independent database `lab/data.sqlite3`.

```sh
python release_lab.py --lab lab verify packages/service-desk-1.0.0.zip
python release_lab.py --lab lab install packages/service-desk-1.0.0.zip
python release_lab.py --lab lab activate 1.0.0
python release_lab.py --lab lab run init
echo '{"equipmentCode":"A-17","description":"Capstone A"}' | python release_lab.py --lab lab run register --employee staff-a --key capstone-a
python capstone_report.py --db lab/data.sqlite3 --equipment A-18
python release_lab.py --lab lab backup before-capstone-update
python release_lab.py --lab lab install packages/service-desk-1.1.0.zip
python release_lab.py --lab lab activate 1.1.0
echo '{"equipmentCode":"A-18","description":"Capstone B"}' | python release_lab.py --lab lab run register --employee staff-a --key capstone-b
python capstone_report.py --db lab/data.sqlite3 --equipment A-17
python capstone_report.py --db lab/data.sqlite3 --equipment A-99
```

| Control | Expected on a clean database |
| --- | --- |
| Known `A-18` before the second request | `status=reported`, `requests=0`, `pending=0` |
| Selected `A-17` with requests on two machines | `status=reported`, `requests=1`, `pending=1` |
| Unknown `A-99` | `status=unknown_equipment`, exit code 2 |

Read the actual values from your run and preserve the version, file and exit codes. Verify the summary with a separate request readback and evidence that the file stayed unchanged. The other machine's request exposes the plausible defect of using a global total.

## Rollback and separate recovery

```sh
python release_lab.py --lab lab activate 1.0.0
python release_lab.py --lab lab run find R-101
python release_lab.py --lab lab run find R-102
echo '{"equipmentCode":"A-18","description":"Capstone B"}' | python release_lab.py --lab lab run register --employee staff-a --key capstone-b
python release_lab.py --lab lab restore before-capstone-update
python capstone_report.py --db lab/restored/before-capstone-update.sqlite3 --equipment A-18
python capstone_report.py --db lab/data.sqlite3 --equipment A-18
python -m unittest discover -s checks -v
python -m unittest discover -s capstone_checks -v
```

Expect `R-101` and `R-102` in the active database. Exact replay of `capstone-b` returns `R-102`. In the separately restored copy, `A-18` shows no requests because the snapshot predates the second request. The same query on the active file still gives one request and one pending job.

## Additional release evidence

Use accepted M5 protocols for the README change and incompatible schema. Establish that they apply to the same versions and package content. In a separate M5 incident, the operator summary defect appears after one registration. The log records `1.1.0 → 1.1.1-lab.1 → 1.1.0 → 1.1.2`. With the same database, `attention` follows `true → false → true → true`. Dedicated REF-01 checks measure zero counts, isolation across two equipment codes, and absence of writes during readback.

| Claim | Evidence to present |
| --- | --- |
| Integrity and reproducibility | `SHA256SUMS.txt`, two builds, and a separate check of a changed copy |
| Execution quality | 32 accepted M5 methods, new REF-01 checks, and a separate repeat count |
| Data preservation | Both records after rollback, exact replay, and readback of two separate files |
| Scope | Local CLI, synthetic SQLite, simulated dispatch, and R1–R4 |

During the defense, show the run for `A-17` and explain how it would detect totals across all equipment. Show both databases after program rollback. State the limitations and give the decision for the specific archive edition under test.
