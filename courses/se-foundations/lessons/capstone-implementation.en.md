# Implementing and integrating a software product

**Outcome.** You will implement a working slice, confirm its behavior across separate processes, and document evidence for acceptance and release preparation.

This morning a dispatcher registered a request for A-17. An operator now needs to open the A-17 summary followed by the A-18 summary. Check two assumptions before looking at the worked solution. The report should use the same teaching SQLite file that received the request. The request count and pending job count depend on the selected equipment and the status of its jobs.

Open the [M6 plan](capstone-planning.en.md), the [workshop case](../workshop-capstone-case.en.md) and the [capstone option cards](../artifacts/capstone-variants.en.md). You will use the earlier lessons on [replay rules](replay-and-errors.en.md), [file-based transactions](file-storage-transactions.en.md) and [verifying a teaching release](deployment-and-update.en.md). Options B and E need Python 3.12+ and SQLite from its standard library. The unpacked starter supplies the resources you can run.

## Separate input, decisions and storage

**Integration** checks how the parts of a program work together on a real scenario. The command reads and validates its input. A business rule determines the result. The storage layer reads or updates the file. The command reports the outcome. Use that sequence to locate problems when a run returns the wrong status or an expected result disappears between processes.

```mermaid
flowchart TD
    accTitle: From an input command to the result of a second process
    accDescr: The first process validates input, applies the rule and accesses SQLite, then another process checks the stored data
    A["Input and validation"] --> B["Rule for the chosen project"]
    B --> C["SQLite read or transaction"]
    C --> D["Command returns an outcome"]
    C --> E["Another process reads the same file"]
    D --> F["Compare response and stored state"]
    E --> F
```

| Layer | Service Desk, option S | Booking and education enrollment |
| --- | --- | --- |
| Input | Validate the equipment identifier and select the teaching database | Read the JSON and validate its shape before touching the file |
| Rule | Distinguish an unknown code from known equipment with zero requests | Check replays and intervals in B, enrollment and available seats in E |
| Storage | Read requests for the selected equipment and their associated jobs | Check stored state and commit when the action succeeds |
| Response | Return a summary or a distinct error that a test can verify | Report the accepted action or expected refusal, then verify it with a separate read |

Open the starter and find the places that already check the input format and choose the file. Implement one rule in a narrow part of the program. After a refusal, verify that the previously confirmed state is still present. For a successful action, check whether a separate process sees the new record after the original command has exited.

## Walk through the expected contract of the worked example

REF-01 introduces a separate local summary command. In the worked case the active database already contains one A-17 request and a job with status PENDING. A-18 exists in the equipment register and has zero requests. Predict the result for A-17, A-18 and an unknown code. Use this teaching command to check your implementation and later compare it with the worked kit.

```sh
python capstone_report.py --db lab/data.sqlite3 --equipment A-17
```

With these starting conditions REF-01 expects the following response.

```json
{"status":"reported","equipment":"A-17","requests":1,"pending":1}
```

1. The path selects one SQLite file. Verify that the original registration used this file.
2. The `equipment` field in the response links the output to the argument. The `requests` value counts only requests for the selected item.
3. The `pending` field counts only that item's pending jobs. The two equal counts in this example come from different conditions.
4. For A-18 expect two zero counts and success status `reported`. An unknown code should return `unknown_equipment` and exit code 2.
5. To verify the read-only claim, record the database state right before running the report, then compare it independently afterward. Earlier operations and the single `requestNumber` field in the provider projection still follow R1–R4.

A successful response with one request can come from a global count or a correctly filtered count. Use data with two requests for A-17 and one for A-18. When all three jobs are pending, the A-17 summary reports 2 and the A-18 summary reports 1. An unknown identifier tests another rule and should be a separate case.

## Work with the boundaries of your option

In B, express intervals as whole minutes using the form `[start,end)`. The end minute is excluded from the first booking and can be the start of the next. A scope-a booking for `[480,540)` can be followed by `[540,600)` for scope-a. An attempt to add `[539,541)` for the same resource overlaps both bookings. Try the same range for another resource separately. The `operation` field is the request key in this teaching exercise. Record the result of an exact replay, then verify `operation_conflict` when the same key has a different interval.

In E, the class-a session has two seats. Enroll learner-a and learner-b, then try learner-c. A list from a fresh process should still contain two enrollments. Check the response for an already enrolled participant, cancellation followed by a new enrollment, a newly available seat, and an error for an unknown session. The separate observations distinguish a change of state from a refusal that preserves the stored state.

For B and E use your `variants/booking` or `variants/education` directory. The `apply` command accepts one JSON object on standard input. Run `init`, then run just the `echo` line for the option you chose. The examples work in Bash and PowerShell. Take the next inputs from `fixtures/cases.json`. Use a new database filename to repeat the exercise.

```sh
python app.py --db demo.sqlite3 init
echo '{"operation":"B-001","resource":"scope-a","start":480,"end":540}' | python app.py --db demo.sqlite3 apply
echo '{"action":"enroll","session":"class-a","student":"learner-a"}' | python app.py --db demo.sqlite3 apply
python app.py --db demo.sqlite3 list
python -m unittest -v
```

For an automated check, have the test supply the same input. The starter gives an expected initial RED with status `todo`. Record it as evidence of the starter's state. After implementing the rule, repeat that check. If results differ, record the exit code, JSON and a file read by a new process. A useful diagnostic question for valid input is whether the failure arose in choosing a rule, committing to SQLite or producing the response.

## Self-check

1. The database has two A-17 requests and one A-18 request. The A-17 summary shows 3. What suggests the program counted the wrong rows, and what separate run would confirm the hypothesis?
2. How can you distinguish known equipment A-18 with zero requests from an unknown code when both have an empty request selection?
3. Scope-a has a booking for [480,540). What should happen for [540,600) and [539,541) on scope-a, and for [539,541) on scope-b?
4. After two enrollments in class-a, the command receives learner-a again. Which two independent observations can establish that a duplicate was avoided?
5. The first command returned success. A second process reports the row missing. Which sequence of checks distinguishes a different SQLite file from an uncommitted write?

<details>
<summary>Recall the theory</summary>

Verify the contract in three places — input, response and persisted data. For a write, verify it in a second process. For a read, verify which state was read and whether the stored state was preserved after the operation.
</details>

<details>
<summary>Hint. Compare the prediction with two surfaces</summary>

Reduce the input to a case in which two explanations predict different counts or statuses. Record the response and make a separate observation in the same teaching database.
</details>

<details>
<summary>Check your answers after trying</summary>

1. The response matches the overall count even though the argument is correct. Run the report for A-18 and confirm the stored requests for both codes. Record the difference between total and filtered counts.
2. Check for the equipment in the register first. A zero count for known equipment is a successful report. An unknown code gives a distinct error.
3. An adjacent interval can be booked, an overlap on the same resource is refused, and [539,541) can be reserved on the free second resource. The list after refusal should preserve earlier records.
4. Compare the replay response with the contract and read the database using a separate command. The same two unique enrollments should remain.
5. Record the absolute SQLite path in each run, then examine whether the first command committed before reporting success. Match the confirmed identifier and the result of the second run.
</details>

## Practice

### Implement one end-to-end path

Choose an ordinary input from your [capstone option](../artifacts/capstone-variants.en.md). Run the scenario from the [case](../workshop-capstone-case.en.md). Record the command, initial state and outcome. Then run an independent read and identify the fields that were persisted.

### Add a boundary check

Change exactly one condition that matters. In S change the equipment code, in B shift the start into a booked interval, and in E attempt to enroll after reaching capacity. Predict the response and stored state before you run the command. If they differ from the prediction, identify which layer needs to change.

### Document integration in your portfolio

In the [portfolio template](../artifacts/capstone-lab-template.en.md) record the version, teaching database path, two runs and the result from a separate process. For this lesson, readiness means the ordinary path works, the refusal is reproducible, and reading the saved fields gives the expected values. Use the same observations when building a release and verifying a rollback.

<details>
<summary>Hint 1. Reproduce one boundary</summary>

Begin with known valid input. Make the smallest change that should affect the answer. Keep the same data for a repeat check after your fix.
</details>

<details>
<summary>Hint 2. Check what changed on disk</summary>

In S read the report and verify that the data stayed the same. In B and E, read the original records from the same file after a refused action. For an accepted action, find the new record by its identifier or its original key.
</details>

<details>
<summary>Compare with the example after trying</summary>

Consult the [worked portfolio](../artifacts/capstone-lab-example.en.md). For the report compare a known code with a positive count, a known code with zero and an unknown code. For your own option, identify a refusal that provides equally clear evidence about a business rule boundary.
</details>

### Transfer

In an appointment register, two rooms can be occupied at the same time, while one room cannot host overlapping appointments. Describe two scenarios that distinguish global time from a restriction on one room. Identify the evidence you would record so a colleague can rerun them after switching versions.
