# Check atomicity and stale updates

**Outcome.** Reproduce a registration failure and a conflict between stale views. Bring your [state diagram](request-lifecycle.en.md) and a spreadsheet or paper. The runnable example requires Node.js 24.

## Two operations, two risks

Registration changes two rows: the request and its dispatch job. **Atomicity** lets those changes commit as one unit. When a constraint rejects the second write, the model explicitly rolls back the whole transaction. The application can confirm the number after a successful commit. With two independent commits, the first row would survive failure of the second write and the notification would be lost.

Assignment changes one row. Two coordinator windows read `R-101` at version 1. The first assigns `tech-a`. The second still shows the old record and chooses `tech-b`. An update by number alone can overwrite the first assignment. Check the expected version and allowed state in the same statement that writes the change.

```sql
UPDATE request
SET status = 'ASSIGNED', assignee_id = :tech, version = version + 1
WHERE request_id = :number AND status = 'NEW' AND version = :expected;
```

The service first checks the coordinator role and that the selected technician exists. One affected row means assignment succeeded. Zero after the permission check means the current row does not match the expected version and state. Return a conflict and ask for a refreshed record before trying a new action. Retrying closure also checks current role, assignee, state and version.

## Mark the point after which the result is durable

Read the [transaction in the local model](../artifacts/workshop-m4-model.mjs) as a series of snapshots. The first insert can succeed and the second can fail. A separate early commit and a joint rollback produce different results after the operation is complete.

```mermaid
flowchart TB
    accTitle: Joint commitment or joint rollback
    accDescr: A failed job insert rolls back the request insert. A successful commit preserves the request and its PENDING job together.
    B["Begin transaction"] --> R["Insert request"]
    R --> Q{"Job inserted?"}
    Q -->|"Yes"| C["COMMIT · request and PENDING"]
    Q -->|"No"| A["ROLLBACK · neither row"]
```

| Moment in D1 | Inside the current transaction | Result after the action |
| --- | --- | --- |
| Before inserts | Both tables empty | No number announced yet |
| Request inserted | The first row is visible | No number announced yet |
| Second insert rejected | The request has no job yet | Rollback removes the first row |
| Alternative with an early separate COMMIT | The request was committed before the job | Failure would leave a request without a job |

For D4, read the UPDATE conditions separately. The number selects the row, the status permits the transition, and the version checks the snapshot. Assignment changes both status and version. Attempting to close with the current status ASSIGNED and an old version isolates the version check.

## Walk through both traces

| Step | Input or event | Observable record |
| --- | --- | --- |
| 1 | Insert a request, then fail job validation before commit | Rollback leaves neither request nor job |
| 2 | Retry with a valid job | `R-101 / NEW / 1` and one `PENDING` job |
| 3 | Two windows read version 1. The first assigns `tech-a` | `R-101 / ASSIGNED / 2 / tech-a` |
| 4 | The second submits `tech-b` with version 1 | Zero rows affected. `ASSIGNED / 2 / tech-a` remains |
| 5 | The assigned `tech-a` submits closure with stale version 1 | The role and state allow the action. The version check rejects the write. `ASSIGNED / 2 / tech-a` remains |

This trace orders the actions. Both state and version could explain the first conflict. The last row isolates the version check because all other closure conditions hold. A concurrent transaction test in PostgreSQL would require two actual connections, a chosen isolation level, a controlled commit order and a record of both outcomes.

## Self-check

1. Why can registration after a lost response return the original number while a stale assignment conflicts?
2. Suppose a technician can later edit a note without changing state, while increasing the version. Which error would a state-only check miss?
3. The request insert succeeded, the job insert failed, and the first row committed in a separate transaction. What observation distinguishes this implementation from a correct one?

<details>
<summary>Recall the model</summary>

Compare the purpose of the retry key with the purpose of the version. For the second question, record state and version before editing the note and during the closure attempt.

</details>

<details>
<summary>Hint for the walkthrough</summary>

Before closing or cancelling, write down the expected and current versions. Then check whether all other conditions for the operation would have allowed it.

</details>

<details>
<summary>Compare after your attempt</summary>

On registration, the key identifies the same operation with the same data. On assignment, the version identifies the snapshot used to make a decision. If a note edit changes version 2 to 3 while still `ASSIGNED`, a state-only check could close the request from a stale view. Comparing versions holds that decision until the user refreshes.

The incorrect implementation leaves a request without a job after the operation ends. Correct joint rollback leaves both tables in their starting state. Compare snapshots after the operation has finished.

</details>

## Lab

### Assignment and inputs

Copy the [log template](../artifacts/data-lab-template.en.md) and work through D1–D7. Record initial data, prediction, observed state and which requirement the result verifies. On paper, model the request and dispatch tables and add an equipment list for D7. Fill your own log first and then run the local worked model.

### What to prepare

A D1–D7 log and two sets of snapshots: both tables after the D1 refusal and the request after the D4 attempt. Mark which outcomes came from the paper walkthrough and which were observed in the model.

### How to verify

D1 shows both rows after a successful commit and no new rows after rollback. D4 isolates the version check while the role and state still permit the operation. The log names SQLite and the boundary of sequential verification.

<details>
<summary>First-step hint</summary>

Start D1 with empty request and dispatch tables. Inject a failure after request insertion and before committing. Then carry the state forward from one case to the next.

</details>

<details>
<summary>Hint 2</summary>

For D4, first choose an action whose role and state allow it. Change only the expected version and compare the number of affected rows.

</details>

<details>
<summary>Worked model after your attempt</summary>

Open the [completed results](../artifacts/data-lab-example.en.md). Save the [SQLite schema](../artifacts/workshop-m4-schema.sql) and [local runner](../artifacts/workshop-m4-model.mjs) in the same directory. In that directory, run `node workshop-m4-model.mjs`. The model creates an in-memory store and prints seven results.

</details>

For transfer, design two views of the same booking. The first edits the description. The second tries to cancel from an old version. Explain what the instructor sees and whether the new description is preserved. [Back to the course outline](../README.md)

<details>
<summary>Check the transfer after an attempt</summary>

In the transfer case, the first window saves the new description and increments the version. The second submits the old version and gets a conflict even if its role and current state would allow cancellation. A fresh read still shows the new description. Check both the response and the stored row.

</details>
