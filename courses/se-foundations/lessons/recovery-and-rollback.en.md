# Recovery, rollback and a corrective release

**Outcome.** You will test a compatible program rollback without losing new records, restore a backup separately, and justify local acceptance of a corrective release.

A request has already been created on the new version. Now the operator wants to return to the old program. Will yesterday's database return with it? The answer depends on what gets switched and whether the previous program can read the current data.

## Program and data have separate versions

A program rollback changes the executable version. In the lab, `activate` selects an installed package while the working `data.sqlite3` stays in place. The `1.0.0` → `1.1.0` update adds an operator summary and preserves the schema. Both versions can read data after the switch. Matching table names alone provides little evidence. Use a separate process to read the old and new records, check their fields, and carry out a control operation.

A schema rollback changes the structure of the data and requires a separate agreed procedure. Conversion can remove fields or values, so preservation needs a testable criterion. If the schema is unsupported, stop the activation or the writing command and record the limitation. In this lab a compatible change lets you test program rollback without a down migration. Test unsupported configurations only in separate synthetic copies, using the release kit's checks.

Backup recovery retrieves the state at the time of the snapshot. This may be needed after file damage. If the snapshot was taken before the second request, it contains only the first. Replacing the active database with that snapshot would lose the second request. In this exercise, recovery creates a separate file for inspection. The active database continues to contain both records.

| Action | What changes | Evidence to collect |
| --- | --- | --- |
| Activate the previous compatible program | Executable package version | Version status, read both old and new data, and perform a control operation |
| Change the data structure | Schema and sometimes values | Compatibility contract, pre-change snapshot and evidence of reversibility or a safe stop |
| Restore a snapshot to another file | A copy of data at a selected point in time | Snapshot contents and a separate read of the current database after recovery |

### Choose a response to a failure

```mermaid
flowchart TD
    accTitle: Deciding whether to roll back or recover
    accDescr: Check data impact before returning to a compatible program or recovering a separate copy
    A["Record the symptom and check the data"] --> B{"Can you read the data?"}
    B -->|yes| C{"Is the old program compatible?"}
    C -->|yes| D["Activate the previous program"]
    C -->|no| E["Stop and agree a procedure"]
    B -->|no| F["Inspect a copy apart from the working data"]
    D --> G["Check records and an operation replay"]
    F --> G
```

## Compare two points in time

Suppose `1.0.0` saved `R-101`. You took a snapshot. Then `1.1.0` created `R-102`. After returning to `1.0.0`, read both records and confirm their original fields. Repeat the original operation with the same key and input. Check that it returns the original number. Restore the snapshot to its own file. It should contain only `R-101`, while the current database should contain both. The difference demonstrates the snapshot's cutoff and shows why switching programs should not silently restore historical data.

### Working file and recovered copy

```mermaid
flowchart TD
    accTitle: Compare data before and after recovery
    accDescr: The working database gains a second record while the separate recovered copy retains the first only
    A["Working database: R-101"] --> B["Snapshot: R-101"]
    A --> C["Update: add R-102"]
    C --> D["Program rollback: R-101 and R-102"]
    B --> E["Restored file: R-101"]
    D --> F["Active database retains both"]
    E --> G["Copy represents the snapshot time"]
```

## Accepting a corrective release

A corrective release should resolve a confirmed defect within the agreed contract. For `1.1.2`, rerun the one-`PENDING` scenario against the same database. Then check zero and two jobs to catch a correction that always returns `true`. The earlier R1–R4 tests check lookup, exact replay, conflicts, observations and the minimal projection. Two version switches using one database establish repeatability for the selected scenario. Wider compatibility needs its own evidence.

Tie release acceptance to completed checks: package contents and hashes verified, version confirmed in a fresh run, defect reproduced and corrected, data visible after rollback, and backup restored independently. Release Notes tell operators what changed and which limitations apply. A CHANGELOG entry records the version history. The runbook guides the next response if someone sees the same symptom again.

## Self-check

1. `R-101` was created before the snapshot and `R-102` after it. Which records should the active database contain after program rollback, and which should the restored file contain?
2. The old executable cannot handle the current schema. What is safe before any write if a down migration has not been verified?
3. Both records remain readable after rollback. What additional check would show that replay does not duplicate a request?
4. The corrected summary reports `true` for one job. Which neighbouring counts should you check to verify the rule?
5. Which evidence supports acceptance of the corrective release and which evidence only addresses package integrity?

<details>
<summary>Recall the theory</summary>

The program, schema and snapshot describe different layers. Switching to a compatible program preserves the active file. A snapshot represents the time it was taken and can be checked separately.
</details>

<details>
<summary>Hint. Keep two columns of evidence</summary>

Record the version and results from the active file in one column. Record the snapshot time and the outcome of reading the restored file in the other. Read both again after the final step.
</details>

<details>
<summary>Check your answers after trying</summary>

1. The active database contains both requests. The restored snapshot contains `R-101` only.
2. Stop activation or the writing operation. Record the incompatibility and agree on a separately verified procedure on a copy.
3. Replay the original command with the same employee, key and exact input. Expect the original number and the same count of request rows.
4. Zero jobs requires `false`. Two requires `true`. The same expectation applied before the correction.
5. Hashes show integrity against a known manifest. The active version, corrected output, regression, post-rollback records and separate recovery support acceptance within the tested teaching scope.
</details>

## Lab

Prepare, release and maintain a first software product locally using Service Desk. Run two scenarios with different database files to demonstrate data preservation and independently reproduce the defect with one `PENDING` job.

### Installation and compatibility

1. Open the [workshop case](../workshop-release-case.en.md), download the starter from the documents panel and extract it to a new directory. Write down the environment and expected observations.
2. Verify, install and activate `1.0.0`. Initialise the database and register the first request. Look it up in a separate run. Take a backup before adding new data.
3. Switch to `1.1.0`. Read the first request, register another and record the fields of both. Return to `1.0.0`, read them again and verify an exact replay.
4. Restore the snapshot to a separate file and compare the two databases. Show that the active `R-102` is still accessible after recovery.

### Incident, correction and acceptance

1. In a fresh `incident-lab`, record the expected summary for one `PENDING` job on `1.1.0`. Install the clearly marked `1.1.1-lab.1` package, repeat the same check, save its actual result and read the original request.
2. Return to `1.1.0` and recheck the symptom. Install and test `1.1.2` with the same assertions against the same file. Use additional teaching data to check zero and two jobs. Attach R1–R4 regression and the separate unsupported-configuration check from the executable set.
3. Write Release Notes for the correction and a short CHANGELOG entry. Complete the runbook, incident record, postmortem and a decision with limits. Use the [editable template](../artifacts/release-lab-template.en.md). Record test output, version and a source for every readiness claim.

<details>
<summary>Hint 1. Record the version and two control records</summary>

Start by reading the active version. Record the number and original fields of both the old and new requests. After rollback, repeat the same lookup in separate processes. Read the snapshot at another path.
</details>

<details>
<summary>Hint 2. Separate reproduction from acceptance</summary>

The defective edition must run `inspect` and give the wrong value with that same one job. Acceptance needs correct output for that input, neighbouring values and regression. An execution error or missing file does not reproduce the summary defect.
</details>

<details>
<summary>Compare with the example after trying</summary>

Open the [example engineering report](../artifacts/release-lab-example.en.md) and the engineering sources archive in the documents panel. Compare observations from the active file and the snapshot, then check the versions in your log. Match the checkpoints even if your local directory names differ.
</details>

### Transfer

Choose a separate tool lending register or local classroom booking system. Describe two compatible versions, one record made before updating and another after. Use synthetic data to show that both are readable after program rollback, or write an independent file-backed SQLite data portability test. Restore the earlier snapshot elsewhere and show that the active later record remains. Explain which domain property lets you compare records across versions.
