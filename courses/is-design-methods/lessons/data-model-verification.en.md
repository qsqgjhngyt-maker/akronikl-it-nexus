# Verify and agree on a data model

**Outcome.** Trace R1–R4 from their sources to constraints and observable results. Assemble the Nexus Service Desk model, run allowed and rejected changes in a separate SQLite database and state what the experiment established. Use the [M4 brief](../workshop-data-model-case.en.md) and [physical model](physical-data-model.en.md).

## Connect the process to constraints and observations

Imagine that the diagram looks consistent but the coordinator cannot find a recently registered request. Perhaps the number was issued before commit, or perhaps the number was recorded only in the dispatch row. Trace the stakeholder's expected result to the row that must exist after the operation. The connection to the original request identifies the result the customer needs.

```mermaid
flowchart TD
    accTitle: From a coordinator request to verifiable data
    accDescr: Interview statement U2 is traced through R1, the technical assignment and the SRS to registration and lookup. A table and key identify where to check, and the verification log records the result.
    A[U2 · open the saved request] --> B[R1 in assignment and SRS]
    B --> C[Registration and lookup]
    C --> D[Saved request number]
    D --> E[request_id · primary key]
    E --> F[S1 · original number found]
```

| Original rule | Link to the process and fields | Required observation |
| --- | --- | --- |
| R1 · U1/U2, assignment and SRS | Registration creates a request and a job. Lookup uses `request_id`. | AC-01, S1. An independent lookup after commit returns the same request. |
| R2 · U1, assignment and SRS | F1/F2, the `reporter_id` and `operation_key` pair, and comparison of code and description | AC-02, S2a/S2b/S3. An exact replay returns the original number, another employee gets an independent record, a conflict preserves the original. |
| R3 · U3, assignment and SRS | The target process separates the request card from dispatch. F8 returns information about the outcome. | AC-03, S4. The record is readable before acceptance and acknowledgement becomes visible later. S6 stores the uncertain outcome separately. |
| R4 · U4, assignment and SRS | F7 limits the fields allowed to leave the system. From the stored request fields, the message includes only its number. | AC-04, S5. The message has exactly one field, `requestNumber`. |

Start with the diagram to locate the affected part of the model. SQL prevents a second row for the same pair. The registration service also distinguishes an exact replay, a clash in data and an independent operation by another employee using the same key. A trace entry helps identify all necessary checks, including a negative case.

## Build a CRUD matrix from actions

A CRUD matrix records which data an action creates, reads, updates or deletes. C means create, R means read, U means update and D means delete. Start from the verbs in the scenarios. Put a dash when an action does not touch an entity and explain the boundary when reviewing it. The matrix describes data operations. Who may perform them is decided separately.

| Action | Employee and equipment | Request | Dispatch job | Observation |
| --- | --- | --- | --- | --- |
| Register a valid new request | R | C | C, PENDING | — |
| Replay the same input or detect a conflict | R | R | — | — |
| Find the saved request and view dispatch state | — | R | R | — |
| Record rejection before acceptance or an uncertain outcome | — | R | R | C |
| Record acknowledgement for the same job | — | — | R, U | C |

Registration includes two C entries in different columns, grouped by one transaction. The internal fields present in CRUD do not change what the separate provider receives through F7. A new payload needs a separate agreement. While CR-01 remains under clarification, `requestNumber` stays the sole outgoing field. Q1/Q2 remain questions about time to issue a number, the waiting period and the rule for subsequent actions.

## Compare the flawed structure with the corrected one

In a flat draft a row describes both a request and its last observation. Adding a row to keep history duplicates request details. Overwriting the old row loses the earlier rejection. In the corrected model, the saved request appears once, the job records current dispatch state and each observation has its own row and identifier.

| Before transformation | Reconciliation step | After transformation |
| --- | --- | --- |
| R-101 has two consistent copies of request fields and different observations | Compare request fields by number. Copy matching values once | One request, one job and two history entries. |
| The same employee and key pair has conflicting equipment codes | Set aside the contradictory row for the owner to resolve | The agreed record remains. Record the discrepancy separately. |
| The history contains an uncertain outcome after a missing reply | Attach it to the appropriate job and retain the evidence reference and ID | Current PENDING records the wait. The history explains why reconciliation is necessary. |

To compare the schemas, create a new teaching database from a copy of the input rows. Compare numbers, keys, links from observations and states. Counts alone cannot detect A-17 being replaced by A-18. Check the job link for every observation and the equipment code and description on each request. Report removed duplicates separately from quarantined conflicts. After comparing the results, run `PRAGMA foreign_key_check` and repeat a negative control. A check of existing rows alone cannot show that a future invalid insert will be rejected.

## Distinguish confirmed acceptance from uncertainty

| Outcome | What is known | State before proven acknowledgement |
| --- | --- | --- |
| REJECTED_BEFORE_ACCEPTANCE | Evidence shows no acceptance took place | PENDING, saved request is readable. |
| UNKNOWN | The reply was lost and acceptance may have occurred | PENDING, reconciliation is needed. Automatic retry stops. |
| ACKNOWLEDGED | There is acknowledgement for this job and an evidence reference | ACCEPTED and an acceptance time may be recorded. |

Check that the earlier two observations are still visible after acknowledgement and that confirmation for another dispatch does not alter the current record. Try changing, deleting or replacing an earlier observation. The teaching schema rejects those operations. The acknowledgement entry and evidence reference are synthetic, so the run does not validate any response from an actual provider. Concurrent registration, transaction isolation and integration in PostgreSQL require separate exercises.

## Self-check

1. What chain connects U2 to a concrete SQLite record? Where do you check that the number was issued after saving?
2. How would deleting the previous UNKNOWN entry after a new observation change the teaching result? Which CRUD row would need to change?
3. A flat table has two rows with the same request number and different observations. What do you copy once, what should be preserved in full and which fields should you compare for a conflict?
4. The database correctly stores `asset_code`. Does this show F7 should carry the code? Propose a negative check.

<details>
<summary>Recall the model</summary>

Find a requirement, a scenario, a field or constraint and one concrete observation. An action can touch several tables.

</details>

<details>
<summary>Hint for the analysis</summary>

Separate original request facts, current dispatch state and observation history. Choose counts and key sets to compare before and after for each part.

</details>

<details>
<summary>Compare your answers</summary>

U2 → R1 → registration and lookup → `request_id` → S1. The complete pair appears after commit. Deleting UNKNOWN loses the earlier uncertainty. Copy the request and job once and preserve observations separately. Check F7 by inspecting the actual set of message fields. A version that sends both the number and equipment code fails AC-04.

</details>

## Lab

### Assignment and inputs

Build a verifiable workshop data model using the [M4 inputs](../workshop-data-model-case.en.md), [M2 process brief](../workshop-process-case.en.md) and [M3 agreed baseline](../workshop-specification-case.en.md). Start with the [editable worksheet](../artifacts/model-lab-template.en.md) or the Word template in the catalog. Examine the flat draft from the brief separately and explain how it would lose history or duplicate request fields.

### What to prepare

1. Identify entities and relationships. Propose natural, surrogate and composite keys and give reasons.
2. Show concrete rows before and after normalization. Distinguish a consistent duplicate from a conflict.
3. Build the ER diagram and data dictionary. Implement the tables and constraints in a new SQLite teaching database.
4. Trace R1–R4 to the processes, data, constraints and results. Fill in the CRUD matrix. Leave Q1/Q2 open and CR-01 under clarification.
5. Write a prediction for MD-01 through MD-09, run the available checks and record the outcome with the input and database versions.

### How to check

| Check | Observable criterion |
| --- | --- |
| MD-01 | A valid pair is saved. An exact replay returns the same number. Another employee uses the key independently, and a conflict preserves the original. |
| MD-02 through MD-05 | An unknown reference, a duplicate pair, a required field with NULL and an invalid state or outcome are rejected in separate runs. |
| MD-06 | Acknowledgement makes the correct job ACCEPTED, and previous observations remain unchanged. |
| MD-07 | The ordinary message includes only `requestNumber`. A payload proposed in CR-01 with an extra code is detected by the field check. |
| MD-08 | The flat structure exhibits an anomaly. The teaching transformation preserves the verified facts and handles duplicates and conflicts differently. |
| MD-09 | Acceptance without evidence is rejected. If registration fails to save its second row, rollback removed the first row too. |

Someone else should be able to repeat each run. Keep other fields valid in negative cases. Compare old and new models by their keys and field values. Mark any action you did not run honestly as not verified.

<details>
<summary>Hint 1</summary>

Begin with one request and two dispatch observations. Find what describes the request, what shows current dispatch state and what must remain in the history.

</details>

<details>
<summary>Hint 2</summary>

Name one field, one row and one owner of each check: SQLite, registration or message construction. For a transformation, compare actual values under the same keys.

</details>

<details>
<summary>Worked model and runnable check after your attempt</summary>

Open the [completed log and matrix](../artifacts/model-lab-example.en.md) and the [teaching SQL](../artifacts/workshop-data-model.sql). Download the M4 engineering sources archive from Documents and templates and extract it. In its `sql/` directory, run `python workshop-data-checks.py`. The script uses SQLite from the Python standard library, creates separate teaching data and accesses no operational system. Compare the run with your prediction. This run covers the worked version. To test a different design, repeat the observations with your own schema.

</details>

Transfer the method to library lending. Orders can be found by number, a reader can replay with a personal key and the fulfillment service keeps a history of acknowledgements. Explain the failure of storing only the last status together with book details. Propose keys, one negative check, a CRUD row for acknowledgement and a field the fulfillment service needs. Justify which other details stay inside the library.

<details>
<summary>Compare your transfer after an attempt</summary>

An order number identifies an order. The reader and operation pair allows independent orders by other readers. The fulfillment service adds an acknowledgement observation and updates the correct order's state. A foreign-key check must reject a link to a missing order. A number may suffice for fulfillment. Sharing title or reader data requires an agreed need.

</details>
