# Review traceability before the defense

**Outcome.** Link a requirement, a decision and a check, then determine the strength of the evidence. Start with [the architecture package](architecture-package.en.md) and [the workshop registry](../artifacts/workshop-traceability.json).

## Follow the requirement to an observation

R6 says a stale version must leave the current record intact. The state diagram shows the allowed transition, [the local model's update SQL](../artifacts/workshop-m4-model.mjs) supplies the version predicate, and D4 records the actions and observed record. One case connects multiple learning artifacts.

```mermaid
flowchart TB
    accTitle: From requirement R6 to observation D4
    accDescr: The current-version rule links the state view, the SQL predicate and the sequential SQLite run.
    R["R6: preserve the current version"] --> S["States and transition condition"]
    S --> D["SQL: version predicate"]
    D --> T["D4: SQLite check"]
    T --> E["Observation and limits"]
```

**Traceability** works in both directions. A requirement change points to affected artifacts, while a failed check identifies the promise that needs attention. A trace row needs a check, observation and environment. Finding a file proves only that the file is present.

## State what the evidence supports

| Observation | What you can claim in the defense | Separate check |
| --- | --- | --- |
| D4, sequential SQLite run | An update with a stale version left the current record intact | Concurrent transactions in the intended database |
| I7, Node.js model | A lost acknowledgement can make retry unsafe in a defined sequence | The live provider and its actual retry contract |
| Q1, scripted durations | The figure was 5/6 and the 90% exercise target was missed | Shares and latency from a running implementation |
| P1–P4, package audit | References, check scopes and evidence levels align | Separate runs establish component behavior |

Review the [evidence map](../artifacts/workshop-defense-evidence.json). It identifies sources and observation scopes. Planned checks list the environments needed for HTTP, concurrent transactions and measurements. P1 checks the revision identifier's format. If you have the Git history, separately check that the revision exists with `git cat-file -t`. Any claim applies to that scenario, artifact revision and method.

## Follow the two D4 snapshots

The coordinator reads R-101 twice. Both snapshots show NEW at version 1. The first operation assigns tech-a and advances the version to 2. The second tries to assign tech-b using its old snapshot. The operation reports a conflict and the record retains tech-a and version 2.

| Action | Input | D4 observation |
| --- | --- | --- |
| Two reads | R-101 in NEW, version 1 | Both clients see version 1 |
| First assignment | tech-a, expected version 1 | R-101 / ASSIGNED / tech-a / 2 |
| Second assignment | tech-b, expected version 1 | Conflict, previous row retained |
| Closure by the assignee | tech-a, expected version 1 | Conflict even though state and assignee match |
| Assignment with the wrong version | R-102 in NEW, expected version 2 | Conflict, R-102 remains NEW at version 1 without an assignee |

The attempted closure of R-101 isolates the cause. An assignment could also fail because the state is ASSIGNED. Closure permits that state with the right technician. Keep the other inputs valid to exercise the stale version check. These sequential SQLite actions give evidence for the predicate. Claims about isolation require concurrent transactions on the intended database.

## Separate auditing the map from observing behavior

| Check | What it examines | What still needs checking |
| --- | --- | --- |
| P1 | The 40-character hexadecimal SHA format, one row per requirement, permitted check links and evidence level | Whether the commit exists in history and the scenario actually ran |
| P2 | Registered artifacts, paired logs and runners exist within the course | Whether the observed result matches the expected result |
| P3 | Live HTTP, database concurrency, measurements, provider and release have separate plans | Execution in the relevant environment |
| P4 | The audit rejects an unrelated check, a changed evidence level and an invented result | Execution of the relevant scenario |

Try linking I1 to R6. I1 registers and reads a request and never submits a stale version. A successful I1 result does not supply an R6 observation. P4 checks that the audit rejects the mismatch. Restore D4 at the in-memory SQLite evidence level. Reproduce D4 and record the row state to verify behavior. Check the commit in Git history separately if you need to establish that it exists.

## Self-check

1. Does D4 establish concurrent behavior in PostgreSQL?
2. What changes if the system must notify two independent recipients?
3. If P1 passes, have all functional requirements been verified?

<details>
<summary>Recall the model</summary>

Start with the observed environment. Find the related decisions, contracts, diagrams and tests. Distinguish checking the evidence map from checking behavior.

</details>

<details>
<summary>Hint 2 · Name the missing action</summary>

A stale-version check needs input with an outdated version. Find that input or mark the evidence gap.

</details>

<details>
<summary>Compare after your attempt</summary>

D4 observes sequential behavior in SQLite. Two recipients affect ADR-003, the request-to-job relation, retry scope and partial failure checks. P1 checks the SHA format and requirement links. P2 checks the files exist. Functional evidence comes from running the behavior in the relevant environment.

</details>

## Portfolio practice

### Assignment and inputs

Choose two requirements from your project. Record an artifact, observation and evidence limit for each. In the workshop map, compare I7 and Q6. Explain their different purposes and how Q6 builds on I7.

Try a transfer. A library allows cancellation only for an active loan at its current version. The report links a successful replay of loan creation. Write down what the run does not observe, the negative input you need and the fields to compare afterward. Separate checking the artifact exists, observing a scenario and stating the scope of the result.

### What to prepare

Two traceability rows for your project and a finding in the library report. In each row, associate a requirement, a decision, a check, an observation, and the limit of the inference.

### How to verify

Distinguish a reference to an existing artifact from evidence of behavior. The proposed check includes a negative input and post-action record state. Identify any environment that still needs verification.

<details>
<summary>Hint 1</summary>

In the observation column, write what the review or run actually showed. The name of a test is insufficient.

</details>

<details>
<summary>Hint 2</summary>

Take the current state and record version, then change only the version supplied to the operation under test.

</details>

<details>
<summary>Compare the transfer after your attempt</summary>

The create replay never calls cancellation with a stale version. Take a snapshot of the active loan, use an allowed action to change the version, submit cancellation with the old version and compare the current status and version after the conflict. A sequential run observes the version predicate, but it does not test simultaneous execution.

</details>

[Next lesson · Defend a decision under change](architecture-defense.en.md)
