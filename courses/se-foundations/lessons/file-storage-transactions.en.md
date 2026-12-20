# File storage and transactions

**Outcome.** Confirm that a request and its dispatch job are saved together, check retrieval after a process exits, and distinguish a rolled-back write from a dispatch failure after saving.

## Ask what survives after the command exits

An employee gets request number R-101 and closes the program. A minute later, the dispatcher looks up the request in another run. In M3, both commands use the same SQLite file at the given path. The dispatcher will notice if the first command loses its data on exit. A separate read matters because it cannot use state the first command held only in memory.

You need to distinguish validation from saving, read JSON, and run the program using the package instructions. For SQL, it is enough to know that `SELECT` reads data and `count(*)` counts rows. Run each exercise with isolated synthetic learning files.

## Make the two writes atomic

A transaction groups changes that are committed together. In `store.register`, `BEGIN IMMEDIATE` starts the transaction, and the code checks the employee, replay key scope, and equipment. For a new registration, the code prepares a number, inserts the request into `request`, and inserts its job into `dispatch_job` with status `PENDING`. Both inserts are inside `with connection`. Successful exit commits the transaction. An exception during the second insert makes the context manager roll back both changes, including the first insert.

```mermaid
flowchart TD
    accTitle: Two writes and the registration result
    accDescr: A transaction creates a request and its dispatch job. The number is returned after a commit. An exception on the second write rolls back both changes.
    S["BEGIN IMMEDIATE"] --> A["INSERT request"]
    A --> B["INSERT dispatch job"]
    B -->|"Success"| C["COMMIT"]
    B -->|"Exception"| R["ROLLBACK"]
    C --> N["registered and number"]
    R --> E["storage_error"]
```

The function may already have calculated `number` internally. The user receives it through the return value only after the transaction exits successfully. The command maps `sqlite3.Error` to `storage_error` with exit code 2. Opening the wrong filepath after a successful write also changes what a check can observe. Record the path with the commands.

| Point in time | What to check in a fresh database | What the observation supports |
| --- | --- | --- |
| Before registration | Zero rows in `request` and `dispatch_job` | Starting state |
| After successful registration | One request and one linked `PENDING` job | Both rows committed together in this scenario |
| If the second insert fails | Zero rows in both tables and no number in the response | The failure rolled back the request write |
| After a locally simulated dispatch rejection | The record is visible and the job stays `PENDING` | A separate dispatch failure leaves the prior write intact |

## Check file persistence and rollback separately

From `artifacts`, pick a new path and pass it to all three commands. This example uses PowerShell. For another shell, use the corresponding instructions in `service_desk/README.md`.

```powershell
python -B -m service_desk --db transaction-study.db init
Get-Content -Raw -Encoding UTF8 service_desk/examples/valid.json |
    python -X utf8 -B -m service_desk --db transaction-study.db register --employee staff-a --key K-7
python -B -m service_desk --db transaction-study.db find R-101
```

Start with an empty learning file created by `init`. In the first process compare the number and `registered`, and in the second compare the number and the record details. To inspect both tables independently, run this read-only SQL against the same file. Use an available SQL client such as Python's `sqlite3` module. Compare the counts with the starting state.

```sql
SELECT (SELECT count(*) FROM request) AS requests,
       (SELECT count(*) FROM dispatch_job) AS dispatch_jobs;
SELECT request_id, status FROM dispatch_job;
```

A result of `1, 1` on its own cannot show that both rows belong to the same request. The second query should return `R-101` and `PENDING`. Compare `request_id` with the number returned by `find`. For P02, run the supplied test for failure during the second insert. It runs against a temporary file database, causes a controlled failure on the `dispatch_job` insert, and compares actual counts of `0, 0` with the `storage_error` result. That is how the exercise checks rollback when an error occurs inside the transaction.

```text
python -B -m unittest discover -s service_desk/tests -k second_write_failure -v
```

## Separate a failure before commit from an event afterwards

After a successful commit, `observe R-101 REJECTED_BEFORE_ACCEPTANCE` records a local observation. Another `find R-101` at the same path should retrieve the record. An `UNKNOWN` observation means there is no reliable confirmation. A known rejection is a different outcome, even though the job remains `PENDING`. R3 separates registration from later dispatch state. P07 also checks the `requestNumber` projection under R4. These runs establish behavior in the local database and simulated failure cases. Actual delivery, server authorization, concurrent PostgreSQL behavior, and resilience to abrupt power loss would require separate checks. Q1/Q2 remain open.

## Self-check

1. Why would matching `register` and `find` results within one process be weaker evidence of file persistence?
2. What would be at risk if registration called `COMMIT` right after inserting the request?
3. After a failed second insert, how much can you tell from the missing number? What additional check would strengthen the conclusion?
4. Why does a post-commit `UNKNOWN` leave the record available while leaving acceptance unresolved?
5. What would you check first if `registered` returned R-101 and a separate `find R-101` returned `not_found`?

<details>
<summary>Recall the theory</summary>

A commit saves a consistent group of changes. An error inside the transaction can roll back to the previous state. A later event in an external workflow describes a separate outcome.

</details>

<details>
<summary>Locate the failure in time</summary>

Mark when the failure happened relative to `COMMIT`. Then predict which rows should remain.

</details>

<details>
<summary>Compare your reasoning after trying</summary>

Two processes confirm that data survive after the first exits. An early `COMMIT` can leave a request without its dispatch job. Check both the absence of a number and the state of both tables after failure. `UNKNOWN` establishes neither acceptance nor rejection and leaves the saved record intact. If a separate lookup unexpectedly returns `not_found`, compare the number and database path used in the two commands first.

</details>

## Practice

### Task and inputs

Use the [workshop brief](../workshop-implementation-case.en.md) to plan three checks. The first checks successful registration and a separate lookup. The second checks a failed second insert and rollback in a fresh temporary file. The third uses local dispatch rejection after commit. Before executing anything, record the expected state of both tables and each command result.

### What to produce

Record three checks with version, input, the location or method of creating the learning file, process result, observed database state, and conclusion. For the first check, identify the evidence that the record survived process exit. For the second, compare the absent number, row counts, and absence of a new relationship. For the third, account for the availability of the record separately from the job state. Identify which checks actually ran.

<details>
<summary>Hint 1. Compare two counts</summary>

Write down the state of `request` and `dispatch_job` before and after. For the failed second write, compare both counts with the starting state.

</details>

<details>
<summary>Hint 2. Put three outcomes on a timeline</summary>

For each case mark the request insert, the dispatch job insert, and the commit. Put the `observe` result on its own step.

</details>

<details>
<summary>Compare after your attempt</summary>

A successful commit saves a request and a linked job, then a new process retrieves the request. The failed second write yields `storage_error` with exit code 2, no number, and two empty tables. After a local dispatch rejection, the record remains readable by its original number, the job remains `PENDING`, and the observation records which failure occurred. These are distinct experimental outcomes.

</details>

### Transfer

An equipment reservation and its reminder job must be saved together. Name the two data objects and a failure point for the second write. Explain how you would check rollback and tell it apart from a later reminder delivery failure.

### What comes next

In the next lesson you will use the stable number when retrying the same operation. To check a replay, distinguish a new response from a change to saved data.
