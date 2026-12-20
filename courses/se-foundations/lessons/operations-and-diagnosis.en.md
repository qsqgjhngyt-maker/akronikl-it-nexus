# Operations, diagnosis and maintenance

**Outcome.** You will gather evidence of a local incident, distinguish a dashboard defect from data loss, and hand over reproducible instructions to another operator.

The operator sees `pending: 1` and `attention: false` in the same response. Yesterday the summary asked for attention with the same queue size. The request itself can still be opened. Start by stating which expectation failed and what needs to be checked before changing the program or the data.

## What an operational incident looks like

An incident is a disruption you can observe and need to respond to. A symptom states what someone can show: the summary stopped requesting attention when one job was pending. Impact describes who can no longer act reliably. Here the operator may miss the only pending job. A cause is an explanation for those observations that still needs testing. One unexpected response is insufficient evidence for claiming data loss or identifying the faulty line of code.

An operational log connects the time, active version, operation and result. For this exercise, retain the local sequence from `events.jsonl`, the observed `inspect` JSON and a separate process reading that same request. Include an operation name and its outcome in the log. Leave out descriptions, input bodies and credentials. Exit code 0 tells you the command completed successfully. Check the boolean's correctness separately.

| Observation | What it supports | What remains unproven |
| --- | --- | --- |
| `inspect` exits with code 0 | The command ran | The summary follows its rule for every input |
| `pending: 1` and `attention: false` | The response violates the rule for one waiting job | The SQLite file lost the request |
| `find R-101` returns its original fields | The selected request is accessible from a separate run | Every record in the database is intact |
| The same scenario passes on `1.1.0` | Behaviour depends on the version in the tested setup | Which code changed and why |

### From signal to decision

```mermaid
flowchart TD
    accTitle: Diagnosing the operator summary defect
    accDescr: Follow a summary anomaly through version and record checks to an edition comparison and a decision
    A["Summary contradicts the rule"] --> B["Record the version and initial state"]
    B --> C["Repeat inspect and read the request"]
    C --> D{"Can you read the saved data?"}
    D -->|yes| E["Compare on a compatible version"]
    D -->|no| F["Pause changes and assess the scope"]
    E --> G["Record the conclusion and follow-up check"]
```

## Why the starting condition matters

In the `1.1.1-lab.1` training package, the operator summary incorrectly returns `attention: false` with exactly one `PENDING` job. With zero jobs, `false` is correct. With two jobs, `true` can hide the defect. Create one request in a separate `incident-lab` and write this precondition into the reproduction steps. Version `1.1.0` gives the expected result against the same file. Install the faulty teaching package separately and record the active version precisely.

Compare observed behaviour before reading the source. If `inspect` reports one waiting job and `find` returns the original fields, investigate how `attention` is calculated. Then match that condition to the contract. “At least one” includes one. If the implementation only requests attention from two onward, there is no reason to change lookup or stored data. Repeat the same input on the compatible and corrected editions. A run with a different queue size answers another question.

### Independent observations

```mermaid
sequenceDiagram
    accTitle: Comparing a response, a log and saved data
    accDescr: The operator checks the summary and the request in separate runs and records the software version
    participant O as Operator
    participant C as Local program
    participant D as Teaching SQLite file
    participant J as Event log
    O->>C: inspect with one PENDING
    C->>D: Read the counts
    C-->>O: Summary with attention
    C->>J: Version and result of the run
    O->>C: find R-101 in a new process
    C->>D: Read the original request
    C-->>O: Number and saved fields
```

## What the next shift needs

A runbook gives instructions for a known class of failure. Record the trigger, reproduction conditions, compatible version, a way to limit impact and the final verification command. An incident report captures what happened with observed commands and results. A postmortem explains how the defect passed the previous checks and proposes a process improvement. For example, add `inspect` with zero, one and two jobs to the release gate. Deployment automation and monitoring across multiple machines belong to a later course.

Limit the conclusion to the run time, version and data you checked. The local program shows simulation state and stores the request under R1–R4. A successful `inspect` response does not demonstrate external delivery. Q1/Q2 and CR-01/CR-02 retain their earlier status.

## Self-check

1. The command exits with code 0 and returns `attention: false` with `pending: 1`. Which fact shows command completion and which shows an incorrect result?
2. A colleague tested two pending jobs and saw `true`. Which precondition must be restored to test the reported incident?
3. Which two results from fresh processes help distinguish a summary error from an inaccessible request?
4. What information would help the next shift reproduce your conclusion? What should you exclude from a shared log?
5. The same file gives the expected summary on `1.1.0`. What does that result contribute and which check remains separate?

<details>
<summary>Recall the theory</summary>

A symptom is what the operator sees. Impact concerns their work. Test the cause under the same conditions. Recovery requires its own verification command.
</details>

<details>
<summary>Hint. Change one variable at a time</summary>

Keep the same file and exactly one waiting job. Compare exit status, `attention` and the result of `find` separately. Record the version for each run.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Code 0 confirms execution. The `false` value violates the one-job rule.
2. Restore exactly one `PENDING` job in a separate teaching database. The expected boolean is `true`.
3. `inspect` shows the count and derived flag. `find` independently confirms the existence and original fields of the selected record in the same file.
4. Record local time, active version, initial state, commands, results and the decision. Keep secrets, descriptions and personal information out of the shared log.
5. This controls for the effect of the version on observed behaviour. The final correction and regression of previously accepted requirements still need checking.
</details>

## Practice

In a separate `incident-lab`, collect two observations for one pending job. Record how the operator summary changes and which original fields remain visible when you look up the request after switching versions.

### Reproduce the signal

1. Open the [workshop case](../workshop-release-case.en.md) and review the independent incident sequence. Use a new local lab name and synthetic JSON.
2. Record the expected response on `1.1.0`. Activate the clearly marked faulty edition in the same lab. Save its actual response and read the request separately.
3. Locate the runs in the local log. Match the versions and operation order. Write a minimal runbook for the next shift.

### Compare two observations

<details>
<summary>Hint 1. Start with a controlled case</summary>

Confirm there is exactly one pending job and check the active version before repeating the test. Compare `attention` with the rule for this input, then use a separate `find` to check the saved fields.
</details>

<details>
<summary>Hint 2. Bound the conclusion</summary>

State the effect on the operator, the observed condition of one request and your chosen recovery action separately. Returning to `1.1.0` removes the symptom in the test case. Final release acceptance needs a separate check.
</details>

<details>
<summary>Compare with the example after trying</summary>

Compare your record with the [example report](../artifacts/release-lab-example.en.md). Check that each conclusion has an observable fact to support it. Record your final incident entry in the [portfolio template](../artifacts/release-lab-template.en.md).
</details>

### Transfer

Imagine a tool calibration register. Its summary fails to flag one overdue inspection, while the original card remains accessible by number. Specify the expected rule and choose two independent observations. With synthetic data, show how an existing test with two overdue items could give false confidence. State separately what proves that the particular card is still stored.
