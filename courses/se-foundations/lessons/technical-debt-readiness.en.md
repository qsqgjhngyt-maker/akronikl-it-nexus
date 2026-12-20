# Technical debt and readiness criteria

**Outcome.** You will distinguish defects from technical debt, plan a safe change and assemble evidence that another engineer can use to confirm the readiness of a training increment.

Two versions of Service Desk show a green result in the earlier suite. One gives an operator the wrong answer after a series of registrations. How would you decide which version to accept, and what should you leave for the person who will maintain it?

## How debt accumulates

Technical debt is the cost of future work created by a current engineering compromise. The compromise may be deliberate. In a teaching increment, two files may repeat database setup to make it clear to a beginner. When a fixture changes, editing multiple places costs time and increases the chance that they drift. A debt entry ties the compromise to its consequence, defines when to revisit it and assigns an owner.

A defect violates a current requirement. If a saved request cannot be retrieved by its issued number, R1 is broken. Recording the problem as technical debt would conceal a known risk. A new request also has its own status. Automated external delivery would require agreement on new behaviour and evidence beyond the training increment.

| Observation | How to record it | Decision |
| --- | --- | --- |
| `find` returns `not_found` for saved `R-110` | R1 defect with reproduction steps | Fix it, then rerun the targeted and regression tests |
| Multiple test modules repeat SQLite file setup | Debt with an estimated cost and a review trigger | Reassess at the next fixture change. Until then, use the agreed setup sequence consistently |
| External delivery must be confirmed | Change request for the scope of the solution | Seek separate agreement. `UNKNOWN` continues to mean an unknown outcome |

## Fixes and refactoring

A fix changes an observed result so the program meets its requirement again. Refactoring improves internal structure while preserving agreed behaviour. In M4, handle them separately if doing so clarifies the cause of a failure. Verify the minimal fix first. Extracting shared test setup can be a separate change with the same results before and after.

The value of shared setup depends on its cost. When two tests deliberately reproduce different starting states, a single general setup can hide the meaningful difference. Compare repeated effort, risk and readability. In the debt register, state which future signal would justify a change, such as a third copy of setup or the first fixture mismatch.

## Define readiness

A readiness criterion is a condition you can check against evidence. A useful criterion identifies the requirement, input or state, observable result and scope. “All tests passed” gives less detail than “A changed description with the same employee and key yielded `key_conflict`; the original row remained unchanged.” The detailed form tells another engineer what to look for in the log.

A matrix connects behaviour with checks. One row may point to several independent cases. R1 needs at least successful persistence, a read from a new process and evidence that a transaction failure leaves no partial record. For R4, compare the keys inside `payload` with the contract. High line coverage does not reveal whether a test reused the same key with different descriptions or compared the nested keys. A successful run supports the listed scenarios in the recorded environment. Other inputs and environments need their own evidence.

### Decisions another engineer can reproduce

```mermaid
flowchart TD
    accTitle: Decide whether the training increment is ready
    accDescr: Check target behaviour and regression, evaluate any remaining blocking defects and record a scoped decision
    A["R1–R4 and scope of checks"] --> B{"Target and regression checks pass?"}
    B -->|no| C["Find the cause and repeat the checks"]
    B -->|yes| D{"Any blocking defect or gap?"}
    D -->|yes| E["Defer approval and state the next action"]
    D -->|no| F["Record approval within the training scope"]
    F --> G["Attach versions, results and open risks"]
```

The increment is ready for **local training acceptance** when all three new cases expose the intended failures, then pass in the corrected edition with the same assertions. The accepted M3 suite passes after the changes. Report each defect's resolution and evidence, and record debt and open questions with an explicit scope. If another person cannot repeat the result with the same command in a clean teaching copy, record acceptance as awaiting confirmation.

Set out the scope of the evidence in your decision: local CLI, file-based SQLite, simulated dispatch observations and a provider projection with `requestNumber` only. Actual delivery, live permissions, load and operational readiness need separate checks. Q1/Q2 remain open and CR-01/CR-02 remain change requests.

## Self-check

1. Duplicate database setup currently yields the same result. What makes it technical debt, and what review trigger would you record?
2. Searching for a saved `R-110` returns an error. How would you distinguish a fix for this behaviour from later refactoring?
3. A tool reports 100% line coverage. What separate evidence would prove the R2 replay and conflict rules?
4. Three new tests pass, but the existing rollback-on-COMMIT-failure case fails. What decision can you make and what must be checked next?
5. All the local criteria pass. What can you conclude about `UNKNOWN` and real notification delivery?

<details>
<summary>Recall the theory</summary>

A defect breaks a current contract. Debt increases the cost of future change. An acceptance decision links specific conditions with the evidence available.
</details>

<details>
<summary>Hint. Identify evidence for each conclusion</summary>

Imagine handing your decision to the next shift. For each question, identify a file, test run or observable result that another engineer can use to repeat your conclusion.
</details>

<details>
<summary>Compare answers after your attempt</summary>

1. Record the cost of updating several copies and the chance of fixture drift. Revisit the decision when another copy is needed or the fixtures first disagree.
2. The fix yields `found` as required by R1. A refactor can reorganise the code while preserving search outcomes and the control cases.
3. Run two separate cases with the same employee and key. Identical input returns the earlier number. A changed description returns `key_conflict` and preserves the original row.
4. Defer local acceptance. Reproduce and fix the transaction regression, then rerun the original and new suites on the corrected edition.
5. You can confirm that `UNKNOWN` persisted and was reported correctly, and the dispatch task remained `PENDING`. Real delivery needs independent evidence from the external system.
</details>

## Lab

Take three training defects through RED → GREEN → REGRESSION. Record the initial state, requirement, expected result and actual result for each. Prepare enough evidence for another engineer to make a local acceptance decision.

### Improve the quality of the first Nexus Service Desk increment

Open the [workshop case](../workshop-quality-case.en.md) and [evidence template](../artifacts/quality-lab-template.en.md). Under “Documents and templates,” download the M4 starter archive. Extract it into a separate folder and open `examples/nexus-service-desk/` in a terminal. Use Python 3.10 or later with SQLite 3.37 or later. For manual scenarios, create separate training database files. The tests create their own temporary files.

```sh
python --version
python -B -c "import sqlite3; print(sqlite3.sqlite_version)"
python -B -m unittest discover -s service_desk/tests -v
python -B -m unittest discover -s quality_checks -v
```

### Capture initial behaviour

1. Record the Python, SQLite and archive versions. Explain which requirements the M3 cases covered. For each suite, save the command, result and relevant lines of output.
2. For each of the three new scenarios, state which assertion should fail. If execution stopped during setup, fix the environment. Count the defect as reproduced when the test fails for the observed reason.
3. Choose one defect and write a short `unittest` check in your own `test_student_quality.py` file. Prepare a temporary file, call the command and check the exact expected value with `assertEqual`. For M4-D01, compare the stored row with the response of a new `find` process. For M4-D02, check the status and display the old and new descriptions in a form that shows the exact characters. For M4-D03, compare the `observe` response, history and dispatch task state. Preserve a separate red run of your own test and its rerun after the fix.
4. Use the same expected behaviour for both the red and the upcoming green run. If you need different initial data, define it before editing and repeat the starting run.

Place your test alongside the `service_desk` and `quality_checks` directories. Run it with `python -B -m unittest test_student_quality -v` on both editions.

### Fix and verify

1. Find the cause of each mismatch in the lookup argument, exact comparison or reporting of a new observation. Make the smallest correction in your own copy. Record what changed and why for each defect.
2. Get a GREEN result from the same check. Preserve the test and its expectation. Use a new SQLite file and the same operation sequence for any additional manual run.
3. On the corrected edition, rerun all 15 M3 checks and the three targeted M4 scenarios. A scenario executed on several versions is still one distinct scenario. Record repeat executions separately.
4. Submit the R1–R4 matrix, plan, defect and change records, actual test report, debt register and decision. Explain how each gap affects readiness. Use the templates in the documents panel.

<details>
<summary>Hint 1. Start with the assertion and the observation</summary>

Choose one failing M4 test. Write the exact expectation from the contract, then compare the command response and the contents of the same SQLite file. Change the code after identifying the first mismatch.
</details>

<details>
<summary>Hint 2. Preserve neighbouring working behaviour</summary>

Keep one working example beside each red test: a found and an absent number, exact replay and conflict, or standalone `UNKNOWN` and the sequence after rejection. These pairs help catch a fix that changes too much.
</details>

<details>
<summary>Compare with a worked example after your attempt</summary>

Compare your defect entry, fix and logs with the [worked evidence report](../artifacts/quality-lab-example.en.md), then run the same command on the worked source archive from the documents panel. Find one difference in the evidence and explain whether it affects the conclusion for R1–R4.
</details>

### Transfer

Use a separate local equipment lending scenario for a teaching lab. Specify how a saved loan is retrieved. Add a boundary between the ninth and tenth records or an input with a trailing space, if that distinction matters to your rule. Write a red test, make a minimal correction and submit the green run with an independent control for an earlier loan or a read from a new process. Use synthetic data and a different SQLite file.
