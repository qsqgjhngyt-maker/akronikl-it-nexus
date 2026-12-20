# A testing strategy for a software product

**Outcome.** You will plan checks for Service Desk, select test levels according to risk, and add a case to a requirements matrix that distinguishes a defect from a correct refusal.

The teaching workshop has already registered and found its first request. An employee received the next assigned number and later saw `not_found`. That could indicate a lookup defect, the wrong file path, or a genuinely missing record. How can the team check those possibilities when time is limited?

## Start with risk, then choose checks

A testing strategy answers four questions. What requirements need evidence? What would happen if they were violated? At what level can we most easily see a problem? Where will we record the limits of the checks? Before starting, [recall static and dynamic checks](quality-code-review.en.md) and open the [workshop brief](../workshop-quality-case.en.md). To run the commands, unpack the teaching copy of the Python/SQLite program from the M4 materials and open a local terminal. You can design cases before running them.

In Service Desk, losing a request after confirming it disrupts someone's work, and mistaking changed input for a replay can conceal the change. Check these risks ahead of polishing the response format. Specify an input, a **test oracle**, and a way to observe the behavior. An oracle is the rule for comparing the actual result with the expected one. For an exact replay under R2, for example, we expect the original number and one pair of linked rows. That expectation comes from the requirement and its agreed example. The output of the program under test cannot establish the expected result.

## Three test levels and what they show

| Level | What it checks | Example and limit |
| --- | --- | --- |
| Unit | A single rule or function with controlled input | Calling `review_request` with a blank description checks validation. It does not touch the database file or go through the command's JSON parsing |
| Integration | Components working together | Calling `register` against file-backed SQLite exercises the transaction. After a failed second insert, check for remaining rows. This bypasses formatting the result for CLI output |
| System | A single user workflow across the teaching product's boundaries | One process runs `register`, another runs `find` on the same file. This covers input parsing, storage and the JSON response. Capabilities outside the local program need separate trials |

Classify the check according to what actually runs. A check that reads and writes to a real SQLite file is an integration test even when `unittest` calls the function directly. Use an external CLI test when you need to see the result that an employee receives or verify that the record survives process exit. Pair it with a narrower check when you need to locate a failure.

```mermaid
flowchart TD
    accTitle: A map of Service Desk test levels
    accDescr: A unit test checks input validation, an integration test checks the SQLite transaction, and a system test checks the employee's workflow across two processes
    A["Choose a risk"] --> B{"Where will it show?"}
    B -->|An input rule| C["Unit test"]
    B -->|Code and SQLite file| D["Integration test"]
    B -->|Employee commands| E["System test"]
    C --> F["Compare result with requirement"]
    D --> F
    E --> F
```

## The expected path, refusal and a boundary

A **positive** case checks an allowed action, such as finding an existing request. A **negative** case checks an expected refusal, such as searching for a missing number. A negative test passes when the program refuses in the expected way and preserves the data.

A **boundary value** exercises a transition relevant to a rule or a data representation. In the teaching database the first request receives R-101. In a fresh file, the ninth and tenth registrations receive R-109 and R-110. Both numbers are valid, and crossing into the next set of ten helps test for a handling error related to the digits in the identifier. First predict both lookup results. Follow the workshop steps to register ten requests using distinct keys. From the extracted directory that contains `service_desk`, run the commands. Use the path to the teaching database you created.

```sh
python -B -m service_desk --db ./quality-lab.db find R-109
python -B -m service_desk --db ./quality-lab.db find R-110
python -B -m service_desk --db ./quality-lab.db find R-999
```

Observe three outcomes. The first two lookups should return `found` with the correct fields and exit code 0. The third gives `not_found` and exit code 2. If R-110 gets the same refusal, confirm that registration created that number in the same file. A `not_found` result for an existing record violates R1. This scenario exposes M4-D01 in the separate teaching copy. In the corrected edition it verifies the expected behavior.

## Reading requirements coverage

| Requirement | Example check | Beyond this example |
| --- | --- | --- |
| R1. Write and look up | Look up R-109 and R-110 from a new process | A failed commit and the absence of a partial pair need a separate check |
| R2. Replay and conflict | Exact replay, followed by a conflict when the description changes | Replay after a lost response and reuse of the same key by another employee need separate checks |
| R3. State after a dispatch issue | `UNKNOWN` after a confirmed refusal. Compare the response, history and job status | The teaching simulation records an observation. It does not exercise actual delivery |
| R4. Supplier projection | Check the keys inside `payload` | The command's outer response has other fields. The object itself allows only `requestNumber` |

Requirements coverage shows which rules have concrete checks and evidence. Code coverage shows which parts of the implementation ran. Even if the comparison function executed, the test suite may never have presented two descriptions differing only by a trailing space. A passing run speaks to the inputs, build and conditions tested. For a readiness decision, consider interactions, missing negative cases, and how clearly the assertions establish the required behavior.

## Self-check

1. How could a file-backed SQLite test prove that a failed second insert left no request without a dispatch job? Name the test level and two observations.
2. `find R-999` returned `not_found` and exit code 2. Under what condition does this count as a successful check?
3. The existing test only looks up R-101. How would you prepare a minimal reproducible scenario that compares R-109 and R-110?
4. A report shows that both `replay` and `key_conflict` branches ran. What gap could still conceal M4-D02?
5. The current suite covers an ordinary write and a simple lookup. After fixing M4-D01, would you first rerun one of those cases or run the same new case that failed before the repair? Justify your answer and describe the remaining regression checks.

<details>
<summary>Recall the theory</summary>

A test has input, expected behavior and an observation. Its level depends on the components involved. A negative case checks an expected refusal. A passing test confirms particular behavior under the conditions of that trial.
</details>

<details>
<summary>Hint. Include state after the command</summary>

For writing, compare both linked tables. For lookup, establish whether the record exists before execution. When checking description comparison, change one value at a time.
</details>

<details>
<summary>Check your answers after an attempt</summary>

1. This is a storage integration test. The call must report an error and both tables must be empty in the fresh file after rollback. Successful retry after removing the cause confirms the ordinary path.
2. R-999 must be known to be absent from that file, with this precise status and code expected. For an existing request the same output indicates a failure.
3. Prepare a fresh teaching file, register ten requests with distinct keys, and retain the inputs for registrations nine and ten. Look up both numbers in the same file from a new process and compare the fields.
4. The tests may have compared identical descriptions and descriptions that were obviously different. Add a single final space under the same pair and check refusal, preservation of the original record and row counts.
5. Run the same case that exposed the defect and hold its expectations fixed. Then rerun the existing write, lookup and other R1–R4 checks to test related behavior.
</details>

## Practice

### Build a short test plan

In the [plan template](../artifacts/quality-lab-template.en.md), add five rows. Link at least one check to each of R1–R4. For R2, plan exact replay and a conflict with one changed field as separate cases. Record the risk, test level, precondition, input, expected response and state to observe. For R3, use the two sequential observations from the [workshop brief](../workshop-quality-case.en.md).

### Predict and check a selected case

In a fresh teaching file, plan an exact replay of a request and then submit it again with a trailing space in the description under the same key. Before running, write down where you expect exit code 0 and where you expect exit code 2. If you have extracted the archive, run both variants in the teaching copy and save each result. Check the original number and description from a separate process. If you cannot run the case, mark its observation as “not run” and attach reproducible steps.

### Rank the checks and state the limits of the evidence

Suppose there is time for three runs. Pick them from your plan and explain their order. Identify the run that exercises the R2 risk, the one that checks file-backed persistence, and the one that checks another critical rule. Record the consequence of skipping each remaining test and when it must be run. Count distinct scenarios separately from repeated executions.

<details>
<summary>Hint 1. Compare exact replay with changed input</summary>

Check that the first command created a record. Keep the employee, key, equipment and original description. In the third request, append only a single final space to the description. This separates a comparison problem from a problem selecting the existing record.
</details>

<details>
<summary>Hint 2. Derive the expected results from the rule</summary>

For an exact replay expect `replay` and the original number. For changed input under R2 expect `key_conflict`. Compare the actual response and check the original description separately. Leave the actual result empty for any scenario you did not run.
</details>

<details>
<summary>Compare with the example after an attempt</summary>

See the [worked plan and report](../artifacts/quality-lab-example.en.md). One reasoned order for this risk is the trailing-space conflict, lookup after commit in a new process, then two observations under R3 with the second still shown as `UNKNOWN`. This set gives three pieces of evidence. Full acceptance still requires the other cases, including exact replay, commit failure and the shape of the projection.
</details>

### Transfer

For a lab equipment booking system, design three checks around a duration limit. Use the fictional rule “bookings may last up to 60 minutes inclusive” and check 59, 60 and 61 minutes. Explain which level is sufficient for the duration rule, and which separate observation would confirm that the 61-minute refusal leaves no booking. In the next lesson, you will use this plan to turn a discrepancy into a reproducible defect report.
