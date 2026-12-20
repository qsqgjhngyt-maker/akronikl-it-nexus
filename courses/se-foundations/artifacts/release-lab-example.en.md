# Review example. Releasing and maintaining Service Desk

This example shows how to present evidence and distinguish expectations from observations. The values below describe the chosen synthetic setup. Obtain the date, SHA-256, environment version, exit status and log entries from your own run. Read after completing your own attempt with the [workshop case](../workshop-release-case.en.md).

## Acceptance conditions and package

Record the external ZIP SHA-256, internal manifest and installed version for the baseline package. Rebuild from the same source bytes in a fresh directory and compare actual results. Each version carries source, program, manifest, documentation, dependencies, limitations and checks. An altered teaching file with the old manifest is expected to be rejected. A verified digest does not establish who published the package. Establish trust in the reference digest and publisher separately.

| Transition | Evidence to collect |
| --- | --- |
| 1.0.0 installed | Active version and result of `find R-101` from a new process |
| 1.1.0 activated | `R-101` retained and `R-102` issued by the updated version |
| Returned to 1.0.0 | Both records readable with original fields, exact replay returns `R-102`, row count 2 |
| Snapshot restored separately | Snapshot contains `R-101`, active file still contains `R-101` and `R-102` |
| Unsupported configuration rejected | Rejection status and unchanged active version and data in the separate negative test |

## Incident record and runbook

Symptom: with one `PENDING` job, the `1.1.1-lab.1` teaching edition shows `attention: false`. Impact: the operator may miss the sole waiting job. Control: `find R-101` returns the original request and `pending: 1` confirms the setup. Cause: the signal uses a threshold of two jobs instead of the one-job rule. Record the evidence source, version and time. Do not export secrets, descriptions or operation keys to the shared log.

| Version on the same database | Expected value | What to attach |
| --- | --- | --- |
| 1.1.0 | `attention: true` | `inspect` output, exit status and version |
| 1.1.1-lab.1 | `attention: false` as the symptom | Observed JSON, exit code 0 and independent `find` result |
| 1.1.0 after rollback | `attention: true` | New activation entry, summary and lookup |
| 1.1.2 | `attention: true` | Same control command and accessible request |

Runbook: verify the active version and initial pending count. Read the request separately and record impact. For temporary recovery in the training lab, activate `1.1.0` and repeat `inspect`. If the schema is unsupported or the data are unavailable, stop switching and inspect a separate copy. After installing `1.1.2`, repeat the original case and both neighbouring values.

## Corrective release and postmortem

Release Notes 1.1.2: corrected the operator signal with exactly one waiting job. The release preserves the accepted teaching SQLite schema. After activation, confirm the version, summary and lookup of an earlier request. Remote delivery and server-side authorisation are beyond this teaching release.

CHANGELOG 1.1.2: `inspect` returns `attention: true` when at least one job is pending.

Postmortem: a two-job test could pass in the faulty edition. Preventive action: put `inspect` with zero, one and two jobs into the release acceptance criteria. The release owner checks all three readings and R1–R4 regression. If a future version changes the schema, it needs a separate compatibility matrix. Editing SQL by hand to force the result is unnecessary for this lab.

## Decision and transfer

Local acceptance requires actual observations from both labs. After rollback and a separate recovery, the active file retains both requests, the later record does not appear in the earlier snapshot, and exact replay leaves the row count unchanged. Check the correction on the same input and neighbouring values. Report the number of distinct M5 cases and the 25 accepted M1–M4 methods separately. Count repeated executions independently. This exercise does not establish behaviour on physical devices, real delivery or production. Q1/Q2 and CR-01/CR-02 remain open.

Independent transfer: in a local calibration register, version 2 adds a summary and preserves the record fields. Record inspection A before updating and B after. The previous compatible program must read A and B. A separately restored pre-update copy contains A. State your exact expectation and record the observed rows. Submit the [blank portfolio template](release-lab-template.en.md).
