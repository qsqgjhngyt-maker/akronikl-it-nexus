# Check atomicity and stale updates

**Outcome.** Reproduce a registration failure and a conflict between stale views. Bring your [state diagram](request-lifecycle.en.md) and a spreadsheet or paper. The runnable example requires Node.js 24.

## Two operations, two risks

Registration changes two rows: the request and its dispatch job. **Atomicity** lets those changes commit as one unit. If the second write is rejected, rollback returns both tables to their earlier state. The application can confirm the number after a successful commit.

Assignment changes one row. Two coordinator windows read `R-101` at version 1. The first assigns `tech-a`. The second still shows the old record and chooses `tech-b`. An update by number alone can overwrite the first assignment. Check the expected version and allowed state in the same statement that writes the change.

```sql
UPDATE request
SET status = 'ASSIGNED', assignee_id = :tech, version = version + 1
WHERE request_id = :number AND status = 'NEW' AND version = :expected;
```

The service first checks the coordinator role and that the selected technician exists. One affected row means assignment succeeded. Zero after the permission check means the current row does not match the expected version and state. Return a conflict and ask for a refreshed record before trying a new action. Retrying closure also checks current role, assignee, state and version.

## Walk through both traces

| Step | Input or event | Observable record |
| --- | --- | --- |
| 1 | Insert a request, then fail job validation before commit | Rollback leaves neither request nor job |
| 2 | Retry with a valid job | `R-101 / NEW / 1` and one `PENDING` job |
| 3 | Two windows read version 1. The first assigns `tech-a` | `R-101 / ASSIGNED / 2 / tech-a` |
| 4 | The second submits `tech-b` with version 1 | Zero rows affected. `ASSIGNED / 2 / tech-a` remains |

This trace orders two reads and two writes. It verifies stale-read handling. A concurrent transaction test in PostgreSQL would require two actual connections, a chosen isolation level, a controlled commit order and a record of both outcomes.

## Self-check

1. Why can registration after a lost response return the original number while a stale assignment conflicts?
2. Suppose a technician can later edit a note without changing state, while increasing the version. Which error would a state-only check miss?

<details>
<summary>Recall the model</summary>

Compare the purpose of the retry key with the purpose of the version. For the second question, record state and version before editing the note and during the closure attempt.

</details>

<details>
<summary>Compare after your attempt</summary>

On registration, the key identifies the same operation with the same data. On assignment, the version identifies the snapshot used to make a decision. If a note edit changes version 2 to 3 while still `ASSIGNED`, a state-only check could close the request from a stale view. Comparing versions holds that decision until the user refreshes.

</details>

## Lab

Copy the [log template](../artifacts/data-lab-template.en.md) and work through D1–D6. Record initial data, prediction, observed state and which requirement the result verifies. On paper, model writes in two tables. Fill your own log first and then run the local worked model.

<details>
<summary>First-step hint</summary>

Start D1 with empty tables. Inject a failure after request insertion and before committing. Then maintain the model state from D1 through D6.

</details>

<details>
<summary>Worked model after your attempt</summary>

Open the [completed results](../artifacts/data-lab-example.en.md). To replay the model, use the [SQLite schema](../artifacts/workshop-m4-schema.sql) and [local runner](../artifacts/workshop-m4-model.mjs). Running `node path/to/workshop-m4-model.mjs` from any folder creates an in-memory store and prints six results.

</details>

For transfer, design two views of the same booking. The first edits the description. The second tries to cancel from an old version. Explain what the instructor sees and whether the new description is preserved. [Back to the course outline](../README.md)
