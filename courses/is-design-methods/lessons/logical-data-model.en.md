# Logical data modeling and normalization

**Outcome.** Turn the [conceptual model](conceptual-data-model.en.md) into relations with keys. Decompose a workshop log through third normal form, show which anomalies disappear and recover the earlier report from the result. Use the [module 4 inputs](../workshop-data-model-case.en.md).

## State what each key determines

A logical model shows which attributes belong together, how a row is identified and what objects it can reference. Start with a business rule and then express it with a key, reference or check. Choose database types and indexes when you move to the physical model.

A candidate key uniquely identifies a row with a minimal set of attributes. Choose one candidate key as primary. A foreign key references a permitted record. A natural key has meaning in the domain. One example is equipment code `A-17`, which is immutable under the workshop rule. The system generates a surrogate key to identify a record, such as `observation_id`. The system also issues the request number `R-101`. It is stable in the teaching case and used for lookup, so it becomes `request_id`. Requiring the displayed number to change independently of storage calls for a separate decision.

| Object or operation | What determines the row | What the constraint checks |
| --- | --- | --- |
| Account and equipment | `account_id` and `asset_code` in their relations | References point to a known account and a known item. |
| Request card | `request_id` | A number identifies one card. Two requests by one employee can refer to the same item. |
| Scope of replay | Composite pair `reporter_id` + `operation_key` | At most one row per pair. R2 also needs a comparison of the equipment code and description to distinguish replay from conflict. |
| Dispatch job | `request_id` as primary and foreign key | A request has at most one job. The registration scenario has to create both records for each successful registration. |
| Dispatch evidence | `observation_id` | A job may have several observations. Each observation stores its job link in `request_id`. |

FK means foreign key and PK means primary key. On the logical model, plan to verify R4 at the boundary. A request can contain an internal `asset_code` while transmitting only `requestNumber` from its fields to the provider.

```mermaid
erDiagram
    %%{init: {"er":{"minEntityHeight":35,"minEntityWidth":80,"entityPadding":5,"nodeSpacing":25,"rankSpacing":35}}}%%
    accTitle: Logical ER model of the workshop
    accDescr: Employees and equipment are linked to requests. The dispatch job shares the request key. Observations reference the job and have their own keys.
    ACCOUNT ||--o{ REQUEST : "reports"
    EQUIPMENT ||--o{ REQUEST : "appears on"
    REQUEST ||--o| DISPATCH_JOB : "creates"
    DISPATCH_JOB ||--o{ DISPATCH_OBSERVATION : "has"
    ACCOUNT {
        id account_id PK
    }
    EQUIPMENT {
        code asset_code PK
    }
    REQUEST {
        id request_id PK
        id reporter_id FK
        key operation_key
        code asset_code FK
        text description
    }
    DISPATCH_JOB {
        id request_id PK, FK
        code status
        time accepted_at
    }
    DISPATCH_OBSERVATION {
        id observation_id PK
        id request_id FK
        code outcome
        ref evidence_ref
    }
```

The labels `id`, `code` and `time` describe domains of values. Composite uniqueness appears in the table above because marking one diagram column would fail to express it. Zero jobs is possible structurally, while a successful teaching registration leaves the request with one job. Provider acceptance changes the state when it is evidenced for that same job. Timing and retry conditions remain open under Q1 and Q2.

## 1NF. Split lists into individual facts

Consider a deliberately awkward workshop export. It combines a request with a list of observations in one cell. The sample label “Lathe No. 1” is included so we can expose an update anomaly. It is not part of the agreed contract.

| Number | Employee and key | Equipment and label | Observations |
| --- | --- | --- | --- |
| R-101 | staff-a, K-7 | A-17, Lathe No. 1 | Rejected before acceptance, E-01. Later acknowledged, E-02. |
| R-102 | staff-b, K-7 | A-18, Mill No. 2 | No observations. |
| R-103 | staff-b, K-8 | A-17, Lathe No. 1 | Reply lost, E-03. |

`R-101` and `R-102` reuse the case identifiers. In this separate normalization exercise, `R-102` intentionally has no observations so you can test an optional relationship. The import exercise uses the original rows from the M4 brief. `R-103` and the labels are additional teaching inputs. First split “employee and key” and “equipment and label” into distinct columns. Keep one value at each row–column intersection when the program needs to use or check that value on its own. A description can remain one complete text value.

If you first flatten observations into one table, each observation gets a row. The number within a request is provisional here. The pair of request number and observation sequence number identifies one row of this export.

| Request | Observation no. | Employee | Key | Code | Label | Outcome | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| R-101 | 1 | staff-a | K-7 | A-17 | Lathe No. 1 | Rejected before acceptance | E-01 |
| R-101 | 2 | staff-a | K-7 | A-17 | Lathe No. 1 | Acknowledged | E-02 |
| R-103 | 1 | staff-b | K-8 | A-17 | Lathe No. 1 | Reply lost | E-03 |

This exposes an insertion anomaly. Recording request `R-102` without observations requires a fabricated event or an empty part of the key. Deleting the only observation for `R-103` would also remove its request data from the flat log. We need independent rows.

## 2NF. Separate attributes that depend on part of a key

A **functional dependency** `X → Y` means that any valid state with one X value can have only one corresponding Y value. Justify the dependency with a business rule. Matching sample rows only suggests a rule to investigate. In the flat export the request number determines the employee, operation key, equipment and description. The pair of request number and observation sequence number determines the outcome and evidence. An observation sequence number such as “1” repeats across requests and determines neither on its own.

In second normal form every non-key attribute depends on the whole of each candidate key. No proper subset determines a non-key attribute. Separate request data from observation data. The left list can then hold `R-102` independently. Observations in this intermediate export still reference the request they concern.

| Request after splitting | Observations after splitting |
| --- | --- |
| R-101, staff-a, K-7, A-17, Lathe No. 1 | R-101/1 → rejection, E-01. R-101/2 → acknowledgement, E-02. |
| R-102, staff-b, K-7, A-18, Mill No. 2 | No observation rows for R-102. |
| R-103, staff-b, K-8, A-17, Lathe No. 1 | R-103/1 → lost reply, E-03. |

Under R2 the employee–key pair is also an alternative request identifier. The flat export needs an observation number in addition to that pair. The split removes the same partial dependency for that alternative key. Adding a separate `row_id` to the flat table leaves the business rules and repeated values in place.

## 3NF. Remove a dependency through a non-key attribute

The draft request relation satisfies `request_id → asset_code → asset_label`. The request number determines an equipment code, which determines the current teaching label. If you rename `A-17` on `R-101` only, the report shows two different labels for one code. This is an update anomaly.

For this case, achieving 3NF means removing the dependency of one non-key fact on another. The formal check examines every nontrivial dependency. Its determinant must be a superkey or its right-hand attribute must be part of a candidate key. Here `asset_code` cannot identify the entire request row and the label is outside the request's candidate keys. Give the label to the teaching equipment directory and keep the reference code in the request. The minimal M4 projection keeps only the agreed code in its directory.

| Relation | Example rows after separating the directory |
| --- | --- |
| Request with a code | R-101 → A-17. R-102 → A-18. R-103 → A-17. |
| Teaching directory | A-17 → Lathe No. 1. A-18 → Mill No. 2. |
| Observations | R-101/1 → E-01. R-101/2 → E-02. R-103/1 → E-03. |

Build the earlier view from these data. For an event report, join the jobs and observations by number. To list all requests, start with requests and include any associated observations as optional. That keeps `R-102` visible when nothing is found on the right. The dispatch job gets its own relation because of its state and lifecycle under R3. In the final model an observation references that job.

```mermaid
flowchart TB
    accTitle: From a flat log to three independent facts
    accDescr: Turn the list into atomic observations, split request data from observation data by key dependency, then move the current label to the equipment directory.
    A["Export with a list"] --> B["1NF: one observation per row"]
    B --> C["2NF: requests and observations"]
    C --> D["3NF: move label to the directory"]
    D --> E["Rebuild the report using keys"]
```

### When duplicating a value can make sense

The current equipment label is a mutable fact that needs a single owner. A historical “label at time of issue” could be a different field with a different meaning if the requirements called for it. Copying current values to speed up reading requires measured benefit, a source of truth, a synchronization rule and a check for stale copies. Q1 remains open, so denormalizing by itself demonstrates no required speedup. CR-01 about an external field still awaits clarification.

## Self-check

1. A flat log gains `row_id`, yet equipment and description repeat across two observations for `R-101`. Which dependency needs attention?
2. Could `operation_key` be the sole request key? Give two rows that answer the question.
3. After separating the observations, a colleague replaces the directory with a column for the current label in each request. Where would the update anomaly appear when renaming `A-17`?
4. A report loses `R-102` after joining tables although its card was saved. Which fact is absent and which operation should you check?

<details>
<summary>Recall the theory</summary>

Put the proposed determinant to the left of an arrow. Try two instances with the same determinant. Observations can differ. An attribute determined by the request number must have the same value.

</details>

<details>
<summary>Hint for working through the cases</summary>

Distinguish the key of an export row from the key of the request. In the example `R-102` has a card and has no evidence. First decide which set of rows the report should show.

</details>

<details>
<summary>Compare after attempting the questions</summary>

The request number determines the equipment code and description independently of observation number. The employee–key pair identifies one request. Both `staff-a` and `staff-b` can use `K-7`. In 3NF the current label depends on equipment code, so an edit goes to the directory. If `R-102` disappears, check for an inner join to observations. A report covering all requests needs all request rows, even when no event matches.

</details>

## Portfolio practice

### Assignment and inputs

Use the flat export above and the [M4 inputs](../workshop-data-model-case.en.md). Add another observation for `R-101` in the exercise. Change the current label of A-17 in the report directory. Keep the agreed provider message.

### What to produce

Write the candidate keys and dependencies for the export. Provide three sets of rows for 1NF, 2NF and 3NF. Draw relationships, label primary and foreign keys and specify the employee–key uniqueness rule. Give one observable action for each anomaly. Indicate which attribute only served the draft report and which facts belong to the agreed projection.

### How to verify it

When reassembling the report, recover the two original observations for `R-101` and the new one with its own evidence. Keep `R-102` in the list of requests. An update to one equipment label should affect both reported requests for A-17. An R2 walkthrough preserves two employees' independence and prevents a second request for the same pair. Verify R4 using the external message.

<details>
<summary>Hint 1</summary>

Use a separate card for each request, equipment item and observation. For equal determinant values, mark the fact that may have only one value and explain why.

</details>

<details>
<summary>Hint 2</summary>

Delete one event from the flat list and then change an equipment label. If an associated request disappears or the label becomes inconsistent, locate the repeated dependency.

</details>

<details>
<summary>Compare after your attempt</summary>

A request can exist before its first observation. The job number finds the history, and each observation has a key of its own. Check the employee and operation key together. Set the teaching report's current label once per equipment code. The physical model keeps approved fields and the code. A separate dispatch relation supports checking state and evidence for R3.

</details>

Apply the method to laboratory reservations. A flat list has a reservation, the room name and several access events. Identify a row key, two dependencies and a reservation without access events. Show where you would change the current room name and how the empty event history leaves the reservation intact. [Next lesson](physical-data-model.en.md)
