# Deploying and updating a software product

**Outcome.** You will install two Service Desk releases in a separate folder, identify the active version, and demonstrate that the updated release can read old requests and save new ones in the same SQLite file.

The workshop operator needs a quick answer to “Are any requests still awaiting dispatch?” Release `1.1.0` adds the operator command `inspect`. The operator already has requests in the database. Before switching, they need evidence that the new release preserves access to those records and that the usual registration and lookup commands still work.

You need the unpacked kit from the [M5 workshop case](../workshop-release-case.en.md), a local Python interpreter, and a separate folder for the teaching data. If archive verification is unfamiliar, return to [Preparing a software product for release](release-preparation.en.md).

## Keep the package, active version, and data separate

**Installation** places a checked release in the teaching workspace. **Activation** selects the installed edition used by subsequent commands. The workspace **database** holds the requests and stays in place when you switch releases. Record the active version and the filename in your test log. A program pointed at the wrong file can report zero requests even after an otherwise successful update.

| Object | What changes from `1.0.0` to `1.1.0` | What to verify |
| --- | --- | --- |
| Installed release | A second edition becomes available in the same teaching workspace | You can select the earlier version again when the data are compatible |
| Active version | `activate 1.1.0` selects the new release | `status` reports `1.1.0`, and the next run uses it |
| Data | Operations continue to use `data.sqlite3` | The old request is readable, the new one gets its own number, and the old one remains intact |
| Public commands | `inspect` becomes available. Existing operations keep their interface | `find` returns the expected result, and an exact replay returns the original number |

```mermaid
flowchart TD
    accTitle: Installing two versions with one teaching SQLite file
    accDescr: Releases are installed separately, and commands after activation still use the same SQLite file
    A["Install and select 1.0.0"] --> B["Initialize the teaching database and save a request"]
    B --> C["Record the version, file, and issued number"]
    C --> D["Install and select 1.1.0"]
    D --> E{"Same database and compatible release?"}
    E -->|Yes| F["Read the old record and save a new one"]
    E -->|No| G["Stop and investigate the discrepancy"]
    F --> H["Check both requests from new processes"]
```

Both releases here use the same SQLite schema. More complex updates can require transforming the stored data. Plan and test such a transition using a separate copy with data from the earlier release. A different number in the archive filename gives no evidence that the earlier program can read the transformed structure.

```mermaid
flowchart TD
    accTitle: Compatibility of the program and the teaching database format
    accDescr: Both working releases use schema 0. An unsupported schema stops activation and leaves the current release selected
    A["1.0.0: register and find"] --> C["SQLite user_version = 0"]
    B["1.1.0: the same commands plus inspect"] --> C
    D["Teaching copy with schema 1"] --> E["Activation stops"]
    E --> F["Active release and database are preserved"]
```

## Establish the first stored record

A **smoke test** is a short check that exposes major failures early. After installation, this one verifies version selection, the teaching database, and one complete path from write to read. Start in the folder containing `release_lab.py`. Use `lab` if it names a fresh teaching folder. If you have already run the exercise there, choose a new name and use it consistently.

```sh
python release_lab.py --lab lab verify packages/service-desk-1.0.0.zip
python release_lab.py --lab lab install packages/service-desk-1.0.0.zip
python release_lab.py --lab lab activate 1.0.0
python release_lab.py --lab lab status
python release_lab.py --lab lab run init
```

Send the first request on standard input. The `echo` examples work in PowerShell and Bash. Each command starts a separate process.

```sh
echo '{"equipmentCode":"A-17","description":"Check workbench"}' | python release_lab.py --lab lab run register --employee staff-a --key M5-UP-A
python release_lab.py --lab lab run find R-101
```

After registration succeeds, read the issued number from its output. On a fresh file it should be `R-101`. If you deliberately used another confirmed number, use your number in subsequent lookup commands. Record the status, number, equipment, and description. Keep the existing file when switching. The update check depends on the original request still being present.

## Check the old and new paths after activation

First, write down your forecast. `status` will report `1.1.0` and the same database filename. The old request will be found. An exact replay of its registration will keep the number. The second operation with a new key will get its own number, and both pending dispatch jobs will remain in the count. If you encounter a discrepancy, stop and record the output before choosing the next step.

```sh
python release_lab.py --lab lab verify packages/service-desk-1.1.0.zip
python release_lab.py --lab lab install packages/service-desk-1.1.0.zip
python release_lab.py --lab lab activate 1.1.0
python release_lab.py --lab lab status
python release_lab.py --lab lab run find R-101
```

```sh
echo '{"equipmentCode":"A-17","description":"Check workbench"}' | python release_lab.py --lab lab run register --employee staff-a --key M5-UP-A
echo '{"equipmentCode":"A-18","description":"Inspect lamp"}' | python release_lab.py --lab lab run register --employee staff-a --key M5-UP-B
python release_lab.py --lab lab run find R-102
python release_lab.py --lab lab run inspect
```

In a clean exercise, the first registration call after the update returns `replay` with `R-101` and the second returns `registered` with `R-102`. With two distinct successful registrations, `inspect` should show `requests` equal to 2, `pending` equal to 2, and `attention` equal to `true`. If the results differ, compare the summary with the lookups run in separate processes. The summary and the underlying records need independent checks.

## Make a decision after the smoke test

A passing result covers the specified scenario, versions, state, and environment. To accept the M5 update, run the R1–R4 regression checks separately. They cover a write followed by read, replay and conflict, the distinction between dispatch state and simulated observation, and the projection with only `requestNumber`. The later rollback scenario uses the same approach: confirm the active release and the database, then compare the old and new records.

If the old record is unavailable, first confirm that both runs use the same workspace. If `status` identifies the expected version and database, save the actual read failure as evidence. Hastily restoring an earlier backup can discard a record written after the update. Selecting previous software and restoring a data backup require separate decisions.

## Self-check

1. An operator installs `1.1.0`, and `status` still reports `1.0.0`. How do you explain this and then verify the updated version?
2. Why look up the old request before registering another? What can separate lookups of both requests after registration prove?
3. The updated release starts but reports zero requests. Which two observations should you make before modifying any data?
4. `inspect` reports two requests and `attention: true`. What should you check about the old request number and description to prove preservation of the original record beyond the count?
5. In a different system, an update changes the data schema. What evidence would you require before letting the old program use the same database?

<details>
<summary>Recall the theory</summary>

Installation places a release, activation selects the program for the next run, and SQLite stores the records. Compatibility checks cover both the existing interface and the data produced by the software.
</details>

<details>
<summary>Hint. Record the version and the database filename</summary>

Compare observations in two runs from the same workspace. Then replace assumptions about the data with an actual lookup by the issued number.
</details>

<details>
<summary>Compare your answers after trying</summary>

1. Installation placed the files while the earlier release stayed active. Select `1.1.0` using `activate`, then confirm with `status`.
2. The first lookup shows that the old number survived the switch before a new write. The two later lookups show that both records exist and retain their data in the same file.
3. Compare the active releases and workspaces before and after. Then look up the previously issued number. An absence must be demonstrated against the same SQLite file.
4. Compare the number, equipment code, and description returned by the old `find` before and after. Then repeat the exact input using the same key. Expect `replay`, the original number, and an unchanged request count.
5. In an isolated copy, check that the older program supports the existing schema and reads both the old and new records. If compatibility fails, record a safe refusal and make a separate recovery plan.
</details>

## Practice

Carry out the `1.0.0 → 1.1.0` transition in its own teaching folder. Record a sequence of observations a colleague can use to repeat the steps and verify both requests.

### Prepare the data and your prediction

Open the [editable update-plan template](../artifacts/release-lab-template.en.md). Before running commands, record the versions, workspace, two JSON inputs with different descriptions, and the keys. For each record, identify when it should appear and which fields its lookup should return. Set a clear stop condition, such as failure to find the original after activation.

### Run the update and compare

Repeat the sequence in the explanation, using your planned workspace. Record the first actual lookup after activation. Register the second request and compare both lookups from separate processes. For the old input and key, confirm an exact replay with the original number.

### Prepare the handoff

Record the active version, workspace path, request numbers, field comparison, and `inspect` output. For each check, keep the command, actual result, and exit code. Add one limit of the smoke test and name an action that would stop an update when the data are unsupported.

<details>
<summary>Hint 1. Compare before the first new write</summary>

Record the `find` fields under `1.0.0`. After selecting `1.1.0`, repeat the lookup in the same workspace. Verify that it found the exact saved request before writing the second one.
</details>

<details>
<summary>Hint 2. Keep the original replay exact</summary>

Use the same employee, key, equipment code, and description as in the first request. When replaying, compare the number and count. Use a different key for the new request and record its separate number.
</details>

<details>
<summary>Compare with the example after trying</summary>

On a fresh workspace, expect `R-101` from the first release and `R-102` after the update. The fields of `R-101` agree, the replay introduces no third number, and `inspect` shows two `PENDING` jobs. Compare against the [worked verification record](../artifacts/release-lab-example.en.md). Record your actual paths and data if they differed.
</details>

### Transfer

Propose a backward-compatible update to a local equipment calibration register with a new summary command. Plan one read of an old record, one new write after switching, and a replay check. Identify the observations showing that the two versions used the same file.
