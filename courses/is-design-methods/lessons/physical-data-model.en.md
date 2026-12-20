# Move to a physical data model

**Outcome.** Translate the [logical model](logical-data-model.en.md) into SQLite tables. Explain your types, constraints and index. Check one valid row and several invalid examples, then identify which rules belong to the registration service. Run every operation in a new local teaching database using the [M4 brief](../workshop-data-model-case.en.md).

## Choose how to store each concept

A physical model explains how a chosen database stores values and checks constraints. DDL is the set of commands that defines that structure. Start with a data dictionary. For each field, record its meaning, an example, its type, whether a missing value is allowed and the requirement it comes from. Decide what values must survive storage before choosing how to represent them.

| Concept | Physical choice | Reason |
| --- | --- | --- |
| Saved request number | Text primary key `request.request_id` | Lookup and the outgoing `requestNumber` both use the complete value `R-101`. |
| Equipment code | Text key `equipment.asset_code` and a required reference in the request | `A-17` already identifies equipment in the teaching catalog. The reference prevents an unknown code. |
| Employee operation key | Text fields `reporter_id` and `operation_key` with a constraint on the pair | `staff-a` and `staff-b` may use `K-7` independently. Two individual uniqueness constraints would express a different rule. |
| Description | `TEXT NOT NULL` | A missing description is rejected. Exact replay compares the original value, including spaces. `NOT NULL` alone permits an empty string. |
| Dispatch outcome | `status` and optional `accepted_at` | While the outcome is unknown, there is no acceptance time. `ACCEPTED` requires one. The dictionary should state the teaching timestamp format. |

The equipment code is a natural key here because it already identifies the object. If the business can rename the code, discuss using a separate stable identifier. A technical `observation_id` suits dispatch observations because consecutive events for one dispatch may have the same outcome. Making the outcome a key would remove the ability to store several such observations.

## Connect the tables and define the transaction boundary

```mermaid
erDiagram
    %%{init: {"er":{"minEntityHeight":35,"minEntityWidth":80,"entityPadding":5,"nodeSpacing":25,"rankSpacing":35}}}%%
    accTitle: Physical tables in the SQLite exercise
    accDescr: Each request has one employee and one equipment item. A request number identifies at most one dispatch job. Each job may have zero or more observations.
    ACCOUNT ||--o{ REQUEST : "reporter_id"
    EQUIPMENT ||--o{ REQUEST : "asset_code"
    REQUEST ||--o| DISPATCH_JOB : "request_id"
    DISPATCH_JOB ||--o{ DISPATCH_OBSERVATION : "request_id"
    ACCOUNT {
        TEXT account_id PK
    }
    EQUIPMENT {
        TEXT asset_code PK
    }
    REQUEST {
        TEXT request_id PK
        TEXT reporter_id FK
        TEXT operation_key
        TEXT asset_code FK
        TEXT description
    }
    DISPATCH_JOB {
        TEXT request_id PK, FK
        TEXT status
        TEXT accepted_at
    }
    DISPATCH_OBSERVATION {
        INTEGER observation_id PK
        TEXT request_id FK
        TEXT outcome
        TEXT evidence_ref
    }
```

`dispatch_job.request_id` serves two purposes. Its foreign key ensures that the request exists. Its primary key restricts the request to one job. A request can exist without its job at the table level, so this relationship is one to zero or one. The teaching registration workflow writes both rows in one transaction and issues the number after commit. Failed insertion of a job calls for rolling back the entire registration. A foreign key and unique constraint alone do not create that transaction.

Composite uniqueness on `(reporter_id, operation_key)` helps find the original operation. For a new input with the same pair, the service compares `asset_code` and `description`. An exact match returns the prior number. Changed fields yield an explicit conflict and leave the existing row intact. A `UNIQUE` error on a direct insert shows that the second row is forbidden. The error alone cannot say which replay response the caller needs.

## Test one constraint at a time

Enable foreign keys on each SQLite connection before starting a transaction. Verify the setting. When the setting is 0, a test with an unknown reference may succeed and give the wrong impression about the schema.

```sql
PRAGMA foreign_keys = ON;
PRAGMA foreign_keys;
SELECT request_id, asset_code
FROM request
WHERE request_id = 'R-101';
```

| Rule | Minimal invalid input | Expected observation in the corrected schema |
| --- | --- | --- |
| Foreign key | Known employee and unknown equipment code | Insertion is rejected. |
| Pair uniqueness | A second insert with a fresh number and the original employee and key pair | Insertion is rejected. The same key is allowed for a different employee when all other fields are valid. |
| Required and allowed values | `description = NULL` in one check and an invalid job status in another | Each is rejected by its own constraint. |
| Row consistency | `ACCEPTED` without an acceptance time | The row is rejected. Evidence for the same job needs a separate check. |

Rejection of one statement does not always roll back the transaction. To check atomicity, roll back explicitly after the error and search for the number again. Start each negative case with known inputs. A bad reference could hide a failure to enforce the `CHECK` you meant to exercise. A SQLite `CHECK` can permit an expression that evaluates to `NULL`. Required fields therefore need `NOT NULL`, and the rule linking status to time calls for explicit `IS NULL` and `IS NOT NULL` conditions. `STRICT` checks type representation. Valid states and business rules need their own definitions.

## Add an index for a query and measure separately

Lookup by number uses the primary key. Identify a second query, such as finding requests for a given `asset_code`. Consider an index on `request(asset_code)` for that query. An index costs storage and extra work on writes. Keep uniqueness of the employee and key pair as a constraint because it protects the rule independently of query frequency.

```sql
EXPLAIN QUERY PLAN
SELECT request_id
FROM request
WHERE asset_code = 'A-17';

PRAGMA foreign_key_check;
```

A plan shows the access strategy for the data and conditions in that run. A scan can be appropriate on a tiny fixture with an index. Keep the query and input rows when comparing schemas. A recorded plan and matching output clarify the access strategy. They establish no real service throughput, Q1/Q2 targets or concurrent PostgreSQL behavior.

## Self-check

1. Why would separate `UNIQUE` constraints on employee and key break R2? Give valid rows that would become impossible to save.
2. Does one row in `request` prove a `dispatch_job` row must exist? Distinguish the table rule from completed registration.
3. Why do you test `ACCEPTED` without a time using an existing request? Propose a separate negative check for the foreign key.
4. The coordinator looks up a request by number and now wants all requests for one equipment code. What new index would you consider and what could a plan comparison teach you?

<details>
<summary>Recall the model</summary>

A foreign key checks for a parent row. A composite uniqueness constraint protects the full pair. A transaction groups the actions of one workflow.

</details>

<details>
<summary>Hint for the self-check</summary>

Use `staff-a`, `staff-b` and `K-7`. Choose one condition per experiment and leave everything else valid.

</details>

<details>
<summary>Compare your reasoning</summary>

Both employees may use `K-7`, and one employee may use different keys. The job's foreign and primary key provide zero or one matching row. The registration transaction establishes that a saved request has a job after this workflow commits. Test an invalid status on an existing request. Compare lookup by equipment with and without its index and record that the returned rows match.

</details>

## Practice

### Assignment and inputs

Use the synthetic input in the [M4 brief](../workshop-data-model-case.en.md) and start from the previous lesson's logical schema. For each field affected by R1–R3, provide one allowed and one invalid example.

### What to prepare

Make three files or sections for DDL, the dictionary and a run log. Create accounts and equipment before requests and dispatch jobs. Keep observations separate from the current job state. Before each run, write a prediction, execute one operation using a clean copy or savepoint, then inspect the resulting state. For a first successful run, show that two employees using the same key have separate requests and can find each by its number.

### How to check

Try an unknown reference, a duplicate pair, a missing description and an invalid status separately. Simulate a registration whose job insert fails after the request insert. Roll back and look up its number to confirm the incomplete pair is absent. Keep the input rows and errors or honestly mark a run as not executed. Identify the rules carried by DDL and those that remain part of the registration procedure.

<details>
<summary>Hint 1</summary>

List tables in dependency order. Draw separate arrows for a foreign key and for the operations committed together.

</details>

<details>
<summary>Hint 2</summary>

For the composite uniqueness test, vary only the two fields of the pair. For the transaction failure, insert a valid request and make exactly one field of its job invalid.

</details>

<details>
<summary>Compare the model after an attempt</summary>

Compare with the [teaching SQL](../artifacts/workshop-data-model.sql). Identify where the service handles an exact replay and where SQLite prevents a duplicate. Record the constraint results separately from the expected business response.

</details>

Transfer the method to equipment reservations. The user supplies a replay key, a reservation number is issued after saving and confirmation history is kept separately. Propose a primary key, a composite constraint and one incomplete-transaction check.

<details>
<summary>Compare your transfer</summary>

A reservation number identifies the saved row, and the user and key pair uniquely identifies the operation. A failed second write should leave both parts absent after rollback. Events for one reservation receive separate identifiers.

</details>
