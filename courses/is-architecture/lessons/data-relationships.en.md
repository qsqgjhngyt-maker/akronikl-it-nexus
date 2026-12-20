# Relate a request to people and equipment

**Outcome.** Draw an ER diagram and explain the rules enforced by the store. Start with [the lesson on integration failure](async-notifications.en.md) and the [lab brief](../workshop-state-case.en.md).

## Turn the situation into entities

Two employees file requests for the same machine. Later the coordinator assigns one of the requests. If the equipment table holds the latest request number and assignee name, the second write erases important history. Separate facts with different lifecycles.

**ER** stands for entity and relationship. An entity represents an identifiable fact we store. A relationship connects it to an instance of another fact. A request has its own number, reporter and equipment. A reporter and a machine may appear on many requests. A request can have at most one assigned technician.

### Reconstruct the rows from the workshop log

At 09:00 staff-a reports a noise from A-17 with key K-7. At 09:10 staff-b uses the same key to report a power failure on the same unit. If the equipment row holds a “latest request number” and an assignee, the second registration leaves A-17 pointing only to R-102. The coordinator can no longer find the first request.

| Record | Immediately after both registrations | After assigning a technician to R-101 |
| --- | --- | --- |
| Equipment A-17 | One equipment record | The same A-17 row |
| R-101 · staff-a · K-7 | NEW, no assignee, version 1 | ASSIGNED, tech-a, version 2 |
| R-102 · staff-b · K-7 | NEW, no assignee, version 1 | NEW, no assignee, version 1 |
| Jobs for R-101 and R-102 | Two PENDING rows | The same two rows, unaffected by assignment |

A-17 may appear repeatedly in the request table. The reporter–key pair cannot repeat. The first rule answers “what does the fact concern?” and the second answers “which operation have we seen before?” Identify both purposes before adding constraints.

## Draw the data

```mermaid
erDiagram
    accTitle: Requests, equipment, roles and dispatch
    accDescr: A request has one reporter and one device, with an optional assignee. A dispatch job uses the request number as its primary key.
    ACCOUNT ||..o{ REQUEST : "reports"
    ACCOUNT |o..o{ REQUEST : "repairs"
    EQUIPMENT ||..o{ REQUEST : "appears on"
    REQUEST ||--o| DISPATCH_JOB : "creates"
    ACCOUNT {
        string account_id PK
        string role
    }
    EQUIPMENT {
        string asset_code PK
    }
    REQUEST {
        string request_id PK
        string reporter_id FK
        string operation_key
        string asset_code FK
        string description
        string status
        string assignee_id FK
        int version
    }
    DISPATCH_JOB {
        string request_id PK, FK
        string status
        string accepted_at
    }
```

| Field or relationship | Rule |
| --- | --- |
| `REQUEST.request_id` | The primary key identifies one record. An exact retry uses the same number. |
| `reporter_id` and `asset_code` | Required foreign keys refer to existing rows. Equipment codes stay stable for retry comparison. |
| `reporter_id` and `operation_key` | Uniqueness applies to the pair. `staff-b` can reuse `staff-a`'s key. A retry from the same employee follows R2. |
| `assignee_id` | The field is empty before assignment. It refers to the technician on assigned and closed requests. The assignment operation checks the role. |
| `DISPATCH_JOB.request_id` | A primary and foreign key allows at most one job per request. Every job refers to a request. |

Dashed lines identify relationships whose foreign keys are outside the request's primary key. The solid line shows that the job takes its identity from the request. Creating a job for every registered request requires committing both rows together. The diagram describes permissible relationships between stored rows and the registration procedure enforces the rest of R7.

To recall R2, revisit [request retries](integration-retries.en.md) and identify the fields that scope the key.

### Turn a relationship into a SQL constraint

Under R7 each request must have a reporter and refer to existing equipment. Separate rows preserve the history of different requests. The ER relationship from one device to many requests becomes a mandatory reference from each request to one device. The [teaching schema](../artifacts/workshop-m4-schema.sql) expresses the two rules as follows:

```sql
asset_code TEXT NOT NULL REFERENCES equipment (asset_code),
UNIQUE (reporter_id, operation_key)
```

Predict two different failures. Missing A-99 violates the reference. Another insert for staff-a with K-7 violates the unique pair. The API handles an exact retry by reading the existing result, so it does not have to insert a duplicate. Constraints govern valid stored rows. The operation checks permission to assign work, and a transaction saves the request with its job.

## Decide where to enforce each rule

Equipment labels are permanent in this workshop, so they can serve as keys. A trigger in the [SQLite schema](../artifacts/workshop-m4-schema.sql) prevents a code change even on equipment with no requests. A foreign key checks whether a referenced row exists. It has no reference to check when an unused code changes. If labels must change later, consider a permanent internal identifier and a separate visible label. A migration would then have to preserve each request's link to its original equipment.

Similarly, separate the storage type from the business rule. On the request table, SQLite's `STRICT` mode requires a version value that can be represented as an integer without loss. `CHECK (version >= 1)` sets the lower bound. The transition increments the version. These rules govern storage, allowable values and the history of changes.

## Run a small experiment

Draft four rows. The first two point to `A-17` and use `K-7` with different reporters. For the third, reuse the first reporter and key but change the description. Give the fourth an equipment code that does not exist. Predict each result and justify it with a rule.

**Common mistake.** A unique equipment code on requests prevents two repairs of the same machine from keeping separate history. Put the unique constraint on reporter and operation key. The registration procedure compares retry payloads.

## Self-check

1. Why do we still need a registration transaction after adding the foreign key to `DISPATCH_JOB`?
2. Where should the assignee be stored if two requests for one machine receive different technicians?
3. How would you test that equipment codes cannot change independently of foreign keys?

<details>
<summary>Recall the model</summary>

Read the relationship in both directions. Identify the row that owns the reference and the history that must preserve its value.

</details>

<details>
<summary>Hint for the walkthrough</summary>

Find two separate rules: which describes an operation already seen, and which would rule out two overlapping bookings of the same resource?

</details>

<details>
<summary>Compare after your attempt</summary>

The foreign key checks a job when its row is written. Committing a request and job together with rollback on failure protects against a break between writes. The assignee belongs to the request. The machine can have two requests with different assignees. To test immutability, try to rename an unused code and check that the original row remains. In the experiment the first two are allowed, the third conflicts and the fourth refers to missing equipment.

</details>

## Portfolio practice

### Assignment and inputs

Draw the workshop ER view and evaluate each attempted insert. Identify where each workshop rule is checked: key, constraint, transaction, or user action.

Use `staff-a`, `staff-b`, equipment `A-17`, and the missing code `A-99`. Start with empty request and dispatch tables. Inspect four proposed inserts in order: `staff-a / K-7 / A-17`, `staff-b / K-7 / A-17`, a different row with `staff-a / K-7 / A-17`, then `staff-a / K-8 / A-99`. For this exercise, assume the API has already handed a new row to storage.

### What to prepare

An ER diagram for `ACCOUNT`, `EQUIPMENT`, `REQUEST`, and `DISPATCH_JOB`, plus a log of the four insert attempts. For each attempt, name the constraint that determines the result and the rows that remain.

### How to verify

The diagram can be read in both directions. The log distinguishes a duplicate pair, a missing reference, and whether an actor is allowed to perform an action. A refused insertion leaves neither a request nor its job.

<details>
<summary>Hint 1</summary>

Underline the operation key separately from the request number and equipment code. Compare the composite pair in the first three attempts.

</details>

<details>
<summary>Hint 2</summary>

For the last row, first check whether the referenced row exists. Then mark where the two new rows would have to commit together.

</details>

<details>
<summary>Worked main task after your attempt</summary>

The first two attempts have different `reporter_id` and `operation_key` pairs. Both requests share one `asset_code`, with separate primary identifiers and jobs. The third attempt fails on pair uniqueness, and the fourth fails on the `asset_code` foreign key. Request and job counts stay unchanged after both errors. The application operation checks the role before writing.

</details>

### Transfer: Two bookings for one room

Consider a replay of one teacher’s request and a separate request by another teacher for an overlapping time. Identify the field or rule that distinguishes each case.

<details>
<summary>Check the transfer after an attempt</summary>

Two repairs can refer to one device, just as two bookings can refer to one room at different times. The instructor and key protect one registration from duplication. Overlapping bookings from different operations require a separate resource and time rule.

</details>

[Next lesson · How a request changes state](request-lifecycle.en.md)
