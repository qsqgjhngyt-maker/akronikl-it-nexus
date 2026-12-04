# Review project consistency

**Outcome.** Find a contradiction between documents, demonstrate it with a check, and assess completeness, consistency, and the strength of the evidence separately.

## Turn a disagreement about a field into a check

The data dictionary lists an equipment code, and a draft specification row says the provider receives it. These statements seem to agree until you ask where the field is stored and who can see it. An authorized staff member reads the saved record inside the educational workflow. Only the number crosses the boundary. A field with the same name in two tables can serve different purposes.

First, record the versions of the materials and start from the approved requirement. Compare the owner, action, fields, recipient, and outcome. Report the discrepancy with two precise locations, such as “matrix copy / R4” and “SRS / ProviderPayload”. After revising the copy, follow the affected trace again. A teammate should be able to repeat the review.

## Read the matrix in both directions

| Requirement | Process and scenario | Constraint and interface | Acceptance check |
| --- | --- | --- | --- |
| R1. Saved request number | U1/U2, UC-01/UC-02, F1–F4 | Record identified by request_id, UX-01 and UX-07 | AC-01, S1 |
| R2. Retried command | U1, UC-01, F1 and F2 | Reporter/key pair, comparison with original fields, UX-04–06 | AC-02, S2a, S2b, and S3 |
| R3. Independent notification state | U3, TO-BE F3–F6 and F8 | The request stays saved after a rejection or an unknown outcome, UX-08–10 | AC-03, S4 and S6 |
| R4. Outbound projection | U4 and F7 | ProviderPayload with requestNumber, UX-11 | AC-04, S5 |

Forward, find the criterion and check for a requirement. Backward, ask what requirement justifies a new field, action, or transition. Both missing links and extra promises become visible. For R3, check the meaning of each state. A rejection comes with a provider response. An unknown outcome leaves acceptance undetermined. In both cases the record stays saved.

```mermaid
flowchart TD
    accTitle: A consistency review path
    accDescr: The requirement is checked against process, data, and interface before reviewing the result.
    R["Requirement"] --> P["Process and scenario"]
    P --> D["Data and boundary"]
    P --> U["Interface and state"]
    D --> C["Criterion and check"]
    U --> C
    C --> E["Observation and conclusion"]
```

## Work through three edge cases

**D6-02.** A practice copy of the specification or trace matrix says “The provider receives `requestNumber` and `equipmentCode`”. [Flow F7](data-flow-models.en.md) and the [provider_request view](../artifacts/workshop-data-model.sql) define the approved message. Locate both statements, mark the practice copy as defective, and check AC-04/S5 with a single allowed name and value.

**D6-03.** Reporter `staff-a` reuses `K-7` with a different equipment code. Verify that the original record keeps `A-17`. Identical input with the same key returns `R-101`, while `staff-b` can use the same key text to create a separate record. Compare both the returned result and stored data.

**D6-04.** In the educational prototype, save a request, start its separate notification, and choose an unknown outcome. Record that the request remains saved, acceptance is unconfirmed, and there is no automatic retry. A verified acknowledgment for the same dispatch is a separate action. This exercise checks the state model in the prototype.

## Self-check

1. What can the reverse trace reveal if a new attribute appears in the UI?
2. Why does the equipment code's presence in the dictionary fail to justify sending it to the provider?
3. Which fact should remain true after a conflicting R2 retry?
4. How can you tell the difference between a rejected dispatch and one with an unknown outcome?
5. Where should you report a SQLite check if a distributed run is still planned?

<details>
<summary>Recall the theory</summary>

A trace follows an obligation through a design decision to a check. Completeness checks for the links, consistency checks their meaning, and evidence records the conditions and observation.

</details>

<details>
<summary>Hint for isolating a contradiction</summary>

Use two columns for the stored record and the outbound projection. For each field, identify the owner and recipient.

</details>

<details>
<summary>Compare your reasoning after trying</summary>

A visible attribute needs an approved basis. Under R4, storage and transmission have different scopes. A conflict preserves the original content and record count. A rejection comes with a response, and an unknown outcome leaves acceptance unresolved. Report the executed SQLite check in the results and put the distributed test plan in its own row.

</details>

## Practice

### Task and inputs

Find approved R4 in the [case](../workshop-capstone-case.en.md). Add an incorrect outbound field to a copy of your matrix. Swap the copy with a teammate or take a break and review it against a checklist. If available, use the local model for D6-03 and the interactive prototype for D6-04. Record each expected result first and each actual observation after the check runs.

### What to produce

Prepare a defect entry with locations for the approved source and the conflicting copy, a corrected trace row, two test records with statuses, and a reverse trace from UX-11. In each test record, name the version, input, expectation, observation, and limits of the check.

<details>
<summary>Hint 1. Narrow the review</summary>

For D6-02, compare only the outbound message fields. For D6-03, start by comparing the saved record before and after.

</details>

<details>
<summary>Hint 2. Record two separate observations</summary>

After an unknown outcome, find the saved request and the status of the specific notification. Each tests a different part of the design.

</details>

<details>
<summary>Compare after your attempt</summary>

Remove `equipmentCode` from the outbound field list in the copy and link the fix to R4 and S5. A conflicting `K-7` preserves `R-101` and `A-17`. An unknown outcome preserves the record and leaves the dispatch unresolved. If the local tool is unavailable, keep that scenario marked as planned with its expected result.

</details>

### Transfer

Choose an [independent variant](../artifacts/capstone-variants.en.md). Invent a consistency fault between the task statement and the interface. State precisely how you would detect it and name the approved source that would guide the correction.

[Open the workshop prototype for D6-03 and D6-04](../prototype/service-desk.en.html)
