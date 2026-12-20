# Replays, conflicts and errors

**Outcome.** You will predict a replay outcome from the employee, operation key and input. You will verify what remains in a SQLite file after a lost response, a conflict and a simulated dispatch refusal.

An employee reported a noisy control panel and closed the terminal without seeing a number. They submitted the same details again. How many requests should remain? Write a prediction for two cases before reading. In the first case the description is unchanged. In the second the employee provides a different equipment code.

## Operation key and input

Recall `COMMIT`, rollback and the related dispatch job from the previous lesson. You will use `register`, `find` and `observe`. Find R2 and R3 in the [workshop brief](../workshop-implementation-case.en.md). The examples use synthetic employees `staff-a` and `staff-b`, the key `K-7`, and equipment `A-17` and `A-18`.

Idempotency here means that an exact replay of a completed registration returns the original number and leaves one request and one dispatch job. An operation key is scoped to the employee. `staff-a + K-7` identifies one operation, while `staff-b + K-7` identifies another. The program looks up the saved `reporter_id + operation_key` pair and then compares the equipment code and description. The comparison is exact. An extra trailing space in a nonblank description, for example, changes the content.

In `store.py`, looking up the saved pair and creating new rows happen inside a transaction. `UNIQUE (reporter_id, operation_key)` protects the pair in the database. The replay branch returns the number from the existing row. The conflict branch finishes the command with the original record intact.

```mermaid
flowchart TD
    accTitle: Replay decision for a registration
    accDescr: The program compares the input for one employee and operation key, then chooses registration, replay or conflict
    IN["Employee, key and validated input"] --> LOOK{"Pair already exists?"}
    LOOK -->|no| NEW["Create request and dispatch job"]
    NEW --> SAVE["COMMIT"]
    SAVE --> OUT["Registered, new number"]
    LOOK -->|yes| MATCH{"Code and description match?"}
    MATCH -->|yes| OLD["Replay, original number"]
    MATCH -->|no| CLASH["Conflict, original record intact"]
```

Use one teaching database file to check the sequence. The first row assumes an empty database after `init`. The description is `A panel is making noise`. Change one input at a time in the following rows.

| Step | Input | CLI output and exit code | Total requests and jobs |
| --- | --- | --- | --- |
| 1 | staff-a, K-7, A-17, original description | `registered`, `R-101`, exit 0 | 1 and 1 |
| 2 | Exact replay of step 1 | `replay`, `R-101`, exit 0 | 1 and 1 |
| 3 | staff-a, K-7, A-18, original description | `key_conflict`, exit 2, no `number` field | 1 and 1 |
| 4 | staff-b, K-7, A-17, original description | `registered`, `R-102`, exit 0 | 2 and 2 |

If the row count changes in step 3 or `find R-101` shows `A-18`, inspect the decision before the write. It should finish the conflict branch before allocating a new number. If step 4 returns `replay`, check whether the lookup and uniqueness constraint include the employee.

## Lost responses and simulated observations

A client may lose the response after a successful `COMMIT`. In the test, the first process registers the request and its output is discarded. The next process uses the original employee, key and JSON. The predicted result is `replay` with the same number and one pair of rows. A new key would identify a separate operation.

Check the dispatch state separately from registration. `observe R-101 REJECTED_BEFORE_ACCEPTANCE` records a simulated pre-acceptance refusal, while `observe R-101 UNKNOWN` records an outcome without confirmation. The job remains `PENDING` in both cases, and `find R-101` still finds the record. `UNKNOWN` leaves both possibilities open: the recipient might or might not have accepted it. The teaching command records the observation. It performs no sending or automatic dispatch retry.

| Symptom | What to inspect | Next action |
| --- | --- | --- |
| The first process returned `storage_error` without a number | The `request` and `dispatch_job` rows and where the failure occurred relative to `COMMIT` | Check rollback in a new teaching file, then repeat after fixing the cause |
| The local process finished and its output was lost | The saved employee and key pair | Replay the same input under the same key |
| Same key, different description or equipment | The original record and the absence of new rows | Confirm the intended change before starting a separate operation |
| Dispatch observation is `UNKNOWN` | The request, `PENDING` and the observation itself | Keep the outcome open until there is confirmation |

## Self-check

1. Why does an exact replay after lost output return the same number across two separate processes?
2. What happens if the same employee and key are used with a letter changed to uppercase in the description? What will a later lookup show?
3. Which table step detects a lookup keyed only by the operation key?
4. What evidence distinguishes a failed write inside the transaction from a simulated dispatch refusal after commit?
5. Why should `UNKNOWN` be stored as a separate observation while the job remains `PENDING`?

<details>
<summary>Recall the theory</summary>

Identify the scope of the key first. Exact input returns the existing number. A conflict leaves the original code and description in the database. The dispatch outcome refers to an already saved request and its related job.
</details>

<details>
<summary>Hint. Compare three results</summary>

For each question, name the command output, the row count, and what lookup would show in the next process. For `UNKNOWN`, also state which observation was recorded.
</details>

<details>
<summary>Check your answers after trying</summary>

1. After `COMMIT`, the new process reads the same employee and key pair from the file. The number comes from the saved row.
2. The input is compared exactly. A case change results in `key_conflict`. Lookup returns the original description.
3. Step 4. A different employee using the same key should get a separate request.
4. A failed write leaves zero rows of each kind in an empty database and returns `storage_error`. A simulated dispatch refusal retains the saved rows and adds an observation.
5. `PENDING` describes the job. The observation records why acceptance is still unconfirmed.
</details>

## Practice

### Predict the effects

Use the workshop brief and prepare two versions of the synthetic JSON. In the second, change only the equipment code to `A-18`. Predict three results after registration: an exact replay, a conflict, and a submission by another employee.

### Check a file-backed database

Use a new teaching file and the commands in the ZIP instructions. The manual exercise needs a completed `register`. Run the commands separately and compare the results with the table. Then run the automated checks from the `artifacts` directory.

```sh
python -B -m unittest discover -s service_desk/tests -v
```

Add one observation after commit to the log. Compare `find` before and after `observe`. Record which output describes the job state and which supports persistence of the request.

<details>
<summary>Hint 1. Restore the original input</summary>

Keep the original employee, key, code and description. Change a field only in the conflict check. For the other employee, restore the original JSON while keeping the key value.
</details>

<details>
<summary>Hint 2. Read the saved row in a new process</summary>

Record the output of `find` before and after the negative case. Check the linked row counts in the corresponding test. For a simulated refusal or `UNKNOWN`, observe the request independently of the dispatch job.
</details>

<details>
<summary>Compare after trying</summary>

After the exact replay, one number still identifies `staff-a + K-7`. Changing the equipment under the same key triggers a conflict. The other employee receives a separate number. `UNKNOWN` is retained as an observation while the related job remains `PENDING`. Record any difference from your prediction.
</details>

### Transfer

A workshop accepts tool bookings. Two employees choose the same local key, and one resubmits after losing the response. Define the scope of a key and two fields to compare. Design a conflict check and a check that shows the original record survives a restart.

### What comes next

Now connect the requirement to working code. In the next lesson, you will implement the registration branches in the starter and demonstrate the outcome with commands and tests.
