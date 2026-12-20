# Quality assurance and release preparation

**Outcome.** You will verify your capstone increment, prepare a reproducible teaching release, and justify the release decision with observable results.

The workshop needs a summary for one machine. A demonstration displays the correct result when every request belongs to that machine. When a second machine gains its own request, the operator sees a higher count. Construct an input that gives different results under those two explanations and preserve it for repeat testing.

## Connect a requirement, its risk, and an observation

Every significant rule needs an observation capable of exposing a violation. For the Service Desk summary, select equipment with one pending request and add a separate request for different equipment. The count for the whole database differs from the expected count for the selected equipment. Check known equipment with no requests and an unknown code separately.

Lookup and registration already follow R1–R4. The new summary serves the operator and has its own output. The external projection still contains only `requestNumber`. The decisive rule in booking is overlap on the same resource. Enrollment depends on capacity and registration uniqueness. Choose distinct inputs for those rules.

| Requirement | Smallest input | What to preserve |
| --- | --- | --- |
| Count jobs for selected equipment | Two pieces of equipment, one `PENDING` for each | Output for the selected code and readback of control data |
| Allow adjacent intervals | One booking ends at 660 and another begins at 660 on the same resource | Both results and persisted intervals after restart |
| Free a seat after cancellation | A one-seat session, a cancellation, and enrollment by another participant | Rejection, success, and the active roster |

## Preserve a single observation across the checks

First establish RED on a known teaching defect or your unfinished implementation. Confirm that the input was accepted, the intended release ran, and the assertion reached the intended discrepancy. After the fix, repeat the same input with the same expected result. Then check boundaries, existing rules, and a new process. Record distinct methods and repeat executions across archives separately.

```mermaid
flowchart TD
    accTitle: From a discrepancy to a release decision
    accDescr: The same test is used for RED and GREEN before regression, packaging and data preservation are checked
    A["Requirement and control input"] --> B["RED: preserve the actual discrepancy"]
    B --> C["Change the smallest relevant part"]
    C --> D["GREEN: repeat the original check"]
    D --> E["Regression: check neighboring and existing rules"]
    E --> F["Build twice and compare hashes"]
    F --> G["Update the program and verify rollback"]
    G --> H["Compare evidence with the release criteria"]
```

The 32 accepted methods cover the base increment and teaching release. Count new M6 checks separately. A regression wrapper invokes methods already counted. The M2 planning record is a different kind of evidence and has its own checks.

## Ask another person to install your build

Provide sources, instructions, a manifest, SHA-256 values, inputs and expected results. Repeat the build from the same sources and compare bytes or hashes. Launch the delivered package from a clean directory. Change the README in a separate copy and check that verification detects a difference from the manifest. Authenticating the publisher needs a trusted source for the digest or a verifiable signature.

Install your compatible new edition and add a second record. Return to the earlier program, read both records in a new process, then repeat one operation with the same input. Restore a snapshot taken between the two records to another file. Compare the snapshot time with the current state. Record the package you approve, its conditions, and any evidence still needed.

## Self-check

1. The only request on `A-17` has a `PENDING` job. What extra input would expose a count across all machines?
2. A check failed while reading a missing file. How would you show that the check exposed the intended discrepancy in the summary?
3. You ran one test suite from two archives. How would you describe distinct methods and the number of executions?
4. Both records remain after returning to the earlier program. What result proves replay created no duplicate?
5. The ZIP digest matches the manifest. What evidence do you still need for local release readiness?

<details>
<summary>Recall the theory</summary>

RED establishes the discrepancy on a known input. GREEN repeats the same assertion after the fix. Regression checks earlier rules and nearby states.
</details>

<details>
<summary>Hint. Separate packaging from execution</summary>

Put the digest next to the package identifier and the observed records next to the active version. Repeat after restarting so the observation reflects persisted state.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Add a pending request on another machine and query `A-17` again. The correct count stays the same.
2. Prepare the file with the required records, then preserve the version and output. The specific assertion should fail after the program runs successfully.
3. Record the number of methods and executions separately. Tie each execution to its archive.
4. Show the original identifier and unchanged number of records after exact replay.
5. Show a working launch, targeted checks, regression, compatible update, rollback with data preservation, separate recovery, and limitations.
</details>

## Practice

Choose one promise from your project and build an evidence chain from the first discrepancy to a release decision. The central check must distinguish correct behavior from a plausible wrong result.

### Find an input with different results

Use the [workshop case](../workshop-capstone-case.en.md) and your requirement from the [project variants](../artifacts/capstone-variants.en.md). Record file-backed database state, input, expected code, and output. Reproduce the discrepancy on a separate teaching copy.

### Test the built archive

Repeat the targeted check after the fix, then run regression. Build the archive twice, verify SHA-256, install in a clean directory, and exercise update, program rollback, and separate snapshot recovery. Choose the cases needed for your variant.

### Make a decision from the evidence

Use the [dossier template](../artifacts/capstone-lab-template.en.md) to link output, logs and versions. Mark the criteria backed by observations and identify evidence still due. Record the release decision and known limitations.

<details>
<summary>Hint 1. Change only the decisive condition</summary>

Keep the original request on the selected code, add one record under a different code, and run the same command. Find an analogous change that distinguishes the correct rule from an overly broad one in your domain.
</details>

<details>
<summary>Hint 2. Record how each result was obtained</summary>

Put the version, file path, expected code and exact value next to the observation. Record separate paths and readback results for the restored snapshot and active file.
</details>

<details>
<summary>Compare with the example after trying</summary>

In the [worked reference](../artifacts/capstone-lab-example.en.md), follow a requirement to a control input, a log entry and a decision. Then decide what evidence would establish that another person can install your build.
</details>

### Transfer

Imagine a library return register. A faulty summary counts overdue returns for all branches. Choose the input that distinguishes the two outcomes, state the expected count for the chosen branch, and identify another boundary. Explain which records must survive version rollback.
