# Assembling and checking a working increment

**Outcome.** You will complete registration in the Service Desk starter, perform a lookup in a new process, and collect reproducible evidence for requirements R1–R4.

The workshop is ready to check the journey from request input to lookup after closing the program. To accept the increment, demonstrate the usual path, a failed write, and a replay after a lost response. Before starting, name the command that can distinguish a saved request from a number printed on screen.

## From a requirement to evidence

Find the agreed scope and tasks P02–P07 in the [workshop brief](../workshop-implementation-case.en.md). You need to read JSON, distinguish `COMMIT` from rollback, and explain why an operation key is scoped to an employee. For the lab, prepare a local terminal, Python 3.10 or later, and its SQLite module at version 3.37 or later. Check the environment with the commands below.

```sh
python --version
python -B -c "import sqlite3; print(sqlite3.sqlite_version)"
```

A working increment is a small part of the system that can be run and checked end to end. Here the path begins with synthetic JSON and finishes by reading a saved record from a file. Three parts contribute. `__main__.py` parses input and emits a JSON result. `store.py` handles registration, lookup and observations. The SQL schema stores related rows, enforces constraints, and defines the `provider_request` projection at the external boundary.

```mermaid
flowchart TD
    accTitle: Checking registration across two processes
    accDescr: The first process commits a request and job, then a second process reads the same SQLite file
    A["Process A: register"] --> B["Validate JSON"]
    B --> C["Transaction: request and job"]
    C -->|COMMIT| F["SQLite file"]
    C -->|failure| E["Rollback, number absent"]
    F --> D["Print number"]
    G["Process B: find"] --> F
    F --> H["Original number and fields"]
```

The table maps each requirement to its tasks, module and an observable result. In your report, add the exact test names and identify the manual and automated runs.

| Requirement | Tasks | Where to inspect | Evidence to show |
| --- | --- | --- | --- |
| R1. Register and find | P02, P03, P04 | `register` and `lookup` in `store.py` | Successful write, number and lookup in another process. A second-write or commit failure leaves no partial data and produces no success number |
| R2. Replay and conflict | P05, P06 | Lookup by employee and key, then exact input comparison | An exact replay returns the same number, changed input is rejected, and a different employee gets another record |
| R3. Persistence after dispatch failure | P06 | `record_dispatch_observation` and the observation table | `find` returns the original record after a simulated refusal. `UNKNOWN` is recorded separately with the outcome still open |
| R4. Minimal projection | P07 | `provider_payload` and the `provider_request` view | Inside `payload`, only `requestNumber` is present. `status` belongs to the local command response wrapper |

## Check the outcome at each level

The goal of the check is to observe persisted state. A `registered` result in one run is supported by a lookup in another process. If `find` returns `not_found` after `registered`, compare the absolute file paths first. If both processes open the same file, inspect the transaction boundary and whether the commit succeeded.

A negative check is useful when it reproduces a specific violation. In the second-write failure test, the first insert begins and the job insert is interrupted. Inspect both tables after the process exits. A clean test database should have zero rows in each table. Once the failure is removed, retrying should create a complete pair. Keep manual fault injection away from any working database.

The commands use synthetic inputs and perform real operations on a teaching file. `observe` simulates a known refusal or an unknown dispatch outcome. Its result supports storage and observation rules. External delivery, response times and user permissions require separate verification. Q1 and Q2 and requests CR-01 and CR-02 remain open.

## Self-check

1. What three pieces of evidence should you show to demonstrate persistence across processes?
2. Why is a lookup after `register` more informative than reading the same command result again?
3. What should a test show if the request insert succeeds and the job insert fails?
4. A `payload` result has a top-level `status` and a `payload` object containing `requestNumber`. Which keys inside that object would demonstrate R4?
5. A new test returns `replay` when two employees use `K-7`. What part of the program should you inspect and what result do you expect?

<details>
<summary>Recall the theory</summary>

The number refers to committed data. A separate command reads the same database path. Uniqueness of the employee and key pair and exact comparison of the two fields govern replay.
</details>

<details>
<summary>Hint. Separate what the command prints from what the file contains</summary>

For each check, record input, exit status, the relevant part of the JSON, and file state after the process exits. For the projection question, inspect the keys inside `payload`.
</details>

<details>
<summary>Check your answers after trying</summary>

1. A successful registration with a number, the explicit path to the same file, and an independent lookup returning that number and its fields.
2. The new process reopens the file. A separate lookup distinguishes a committed record from state held by the first process.
3. An error, no success number, and neither row in a clean test database.
4. Exactly one key, `requestNumber`, inside `payload`. `status` describes the local command outcome.
5. Check that lookup and the uniqueness constraint include the employee. The second pair should get a new number.
</details>

## Lab

### Implement the first working increment of an information system

Open the [workshop case](../workshop-implementation-case.en.md) and the [report worksheet](../artifacts/implementation-lab-template.en.md). Download the M3 starters and inputs, extract them to a separate teaching folder, and change into `artifacts`. Use a new `./workshop.db` file for the manual check. Choose a new path to repeat from an empty database. Tests create their own temporary files.

Run the checks before editing. In the starter, checks that depend on the unfinished `register` should fail. Record one such scenario. Repeat it later to see whether your implementation changed the observable result.

```sh
python -B -m unittest discover -s service_desk/tests -v
```

### Complete registration against the agreed schema

1. Trace input from `__main__.py` to `register` in `store.py`. Record the JSON fields, where the employee and key come from, and where the number goes.
2. Implement the branches for an existing pair. Compare the equipment and description. An exact match should return the old number. A mismatch should report a conflict and preserve the original data.
3. In the new-request branch, link the request to a `PENDING` job with a shared number and a single transaction. Return success after the commit completes. Use SQL parameters for input values and retain the schema constraints.
4. Rerun the checks. Diagnose one negative result by tracing its input, cause and file state. Keep your source files and attach the command and actual output.

### Run a manual check across separate processes

Create a synthetic database file. Run the commands from `artifacts`.

```sh
python -B -m service_desk --db ./workshop.db init
```

In PowerShell, pipe the input this way.

```sh
Get-Content -Raw -Encoding UTF8 service_desk/examples/valid.json |
  python -X utf8 -B -m service_desk --db ./workshop.db register --employee staff-a --key K-7
```

In Bash or the Windows command prompt, use input redirection.

```sh
python -X utf8 -B -m service_desk --db ./workshop.db register --employee staff-a --key K-7 < service_desk/examples/valid.json
```

Wait for registration to finish. Use the returned number in the next command. On a new database, the expected first number is `R-101`.

```sh
python -B -m service_desk --db ./workshop.db find R-101
python -B -m service_desk --db ./workshop.db payload R-101
python -B -m service_desk --db ./workshop.db observe R-101 UNKNOWN
python -B -m service_desk --db ./workshop.db find R-101
```

Repeat registration with the same input and key. Then check conflict using a copy of the input JSON with a changed description. Record each result with its command. Explain what survived restart, which observation remained uncertain, and what crossed the projection boundary.

### Prepare the evidence

- Show the manual path from input JSON and a number returned after storage to lookup in a new process.
- For invalid input, conflict and a failed second write, attach the actual output and check that the data state matches expectations.
- To model a lost response, show a replay with the same number and no duplicate. Show the independent result for a different employee.
- Relate simulated dispatch refusal and `UNKNOWN` to `PENDING`, a retained request, and one key in the external projection.
- Connect R1–R4, tasks P02–P07, code changes and observations in your report. Record the test environment and the scope of your evidence.

<details>
<summary>Hint 1. Follow the number from the row to the result</summary>

Open the schema and find the identifier shared by a request and its job. Trace where the program looks up the existing pair, where the two new rows appear, and when the command receives a number to print.
</details>

<details>
<summary>Hint 2. Compare two processes using the same path</summary>

If lookup is empty after successful registration, first compare the database paths. For a second-write error, inspect both tables through the relevant test and check that the result has no number.
</details>

<details>
<summary>Compare with the worked solution after trying</summary>

Open the [worked report and analysis](../artifacts/implementation-lab-example.en.md) and the M3 engineering sources. Compare your branches, transaction and observations with the worked solution. Record one discrepancy you found. Explain which part of the implementation or check you changed because of it.
</details>

### Transfer

Apply the principle to tool booking. An employee gets a booking number after the booking and reservation are both recorded. Design a synthetic input, two related records and a scope for the operation key. Give expected outcomes for a successful write, a reservation failure, an exact replay, and a lookup in a new process. Name the one field you would expose in a projection. Use a separate teaching file or describe a reproducible run that checks both rows.
