# Find the trust boundaries

**Outcome.** Draw an access map and verify what each party receives. Use [the module 3 contract](../workshop-interface-case.en.md) and [the workshop brief](../workshop-quality-case.en.md).

## Separate identity from permission

Two teaching clients use the same API. The identity service helps establish who is calling. The service operation then decides whether that caller may perform the specific action. The model supplies identity and role through the exercise context. Under this slice's contract, the coordinator reads the record and the employee receives a number after saving. Hiding a button in the client does not decide access.

## Map roles and permissions

| Actor | Allowed action in this slice | What the operation checks |
| --- | --- | --- |
| Employee | Register and receive the number | Allowed fields and existing equipment |
| Coordinator | Read the record and assign a technician | Role, valid state and version on assignment |
| Assigned technician | Close the assigned repair | Assignee, state and version under R5–R6 |
| Provider | Receive the number for dispatch | The worker constructs a separate message under the contract |

Give each actor the permissions needed for the task. Authentication establishes identity, authorization decides permission and validation checks input. [Module 3's OpenAPI](../artifacts/workshop-interface.openapi.json) describes the registration shape, and [module 4's SQL DDL](../artifacts/workshop-m4-schema.sql) checks that equipment exists. These controls complement the role check. Define who may read diagnostic logs and how long they are kept.

## Derive controls from assets

The coordinator needs the request record, an authorized actor changes its state, and an investigator needs the outcome of a denied read. Mark where information or control crosses into another area of responsibility. At each crossing, describe an unwanted action, a way to prevent it and an observation that would verify the control.

| Boundary | Unwanted action | Control and observation |
| --- | --- | --- |
| Client → read operation | Retrieve a record by number or learn whether it exists | Check permission before lookup. The employee receives the same 403 without request fields for an existing and unknown number |
| Client → close operation | Close as an unassigned technician or with a stale version | Compare the trusted assignee, state and version. State and version remain unchanged after denial |
| Worker → provider | Release the description when a new field is added to the record | Build a new allowlisted object. The payload check finds only the key requestNumber |
| Operation → log | Retain a full request body on denial | Check every logged field. A read event needs its type and outcome |

A role named in the request body grants no permissions. The exercise supplies the role through trusted context, so the role denial happens before lookup. Verify both the order of authorization and lookup and the contents of the response.

## Draw the boundaries and threats

```mermaid
flowchart TB
    accTitle: Request service trust boundaries
    accDescr: The API authorizes reading and changes. The provider receives the number. The log receives the event type and outcome.
    subgraph WKS["Workshop service"]
        A["API and permission check"]
        S["Workshop store"]
        W["Dispatch worker"]
        L["Model log"]
    end
    E["Employee"] -->|"registration"| A["API and permission check"]
    C["Coordinator"] -->|"read request"| A
    X["Assigned technician"] -->|"closes the assigned request"| A
    A -->|"request and job"| S["Workshop store"]
    S -->|"saved request number"| W["Dispatch worker"]
    W -->|"number only"| P["External provider"]
    A -->|"event type and outcome"| L["Model log"]
```

Each arrow transfers information or initiates an action. At the client–API boundary, the operation checks permission using trusted context. At the provider boundary, the dispatch worker builds a message with a single field, `requestNumber`. For each boundary, record the actor, the allowed outcome and what the team can check after a denial.

| Situation | Control | Observation |
| --- | --- | --- |
| Coordinator reads a record | The operation checks the role before reading | The coordinator receives the record |
| Employee asks to read a record | The employee role does not allow readback under this contract | Denial with no request fields |
| Worker prepares a notification | The provider contract allows only `requestNumber` | No description or equipment reaches the provider |
| Team investigates a read denial | The log is built from the event type and allowed outcome | The denial is visible and the request body stays out of the log |

## Trace a request before and after authorization

In Q3 follow one path to saved record R-101 with two trusted roles. With the employee role, the operation denies the read before lookup, returns 403 without the record and logs `request.read / denied`. Repeat with an unknown number as in I8. The matching denial prevents a comparison from revealing which number exists.

With the coordinator role, the operation permits lookup, returns 200 and logs `request.read / ok`. Looking up the number before checking the role could expose a record through a different 404 or 403 response. Move authorization before lookup and use two comparable inputs in the check.

Closing a request has an object-specific permission as well. The technician role alone does not allow every request to be closed. After R-101 is assigned to tech-a, a separate run with tech-b in M4 should show denial and unchanged state and version.

## Verify the boundary observation

Run the same read check with the two supplied roles. Compare the entire field list in the log as well as the visible result. A `request.read / denied` event supports diagnosis. This event has no need for request numbers, descriptions, equipment codes or sign-in data. A full system would need its own justification for audit data and retention.

## Self-check

1. What evidence demonstrates that the coordinator may read the record?
2. If the log records the denial and the whole description, does it meet R10?
3. How would the access matrix change if employees could read their own records in a future version?

<details>
<summary>Recall the model</summary>

Write down the action, role, object and response fields separately. Identify the recipients of both the response and the log event.

</details>

<details>
<summary>Hint 2 · Separate the response and the log</summary>

The status code could be right while the log exposes the description. Who can see each result and which fields do they need?

</details>

<details>
<summary>Compare after your attempt</summary>

The service's role check decides access and the successful observation includes the record. A full description in the log exceeds R10. A new own-record rule would require an ownership check and two observable cases, one for the caller's record and one for another person's record. The current contract keeps the existing read role.

</details>

## Portfolio practice

### Assignment and inputs

Add three boundaries to a threat model and record the outcome of Q3. Add a separate row for the notification recipient. For room booking, decide what instructors need to see, what support staff need and what can be removed from a notification.

In a new version, only a supervisor assigned to a particular booking may read that booking. The duty operator needs just the operation type and outcome. Write two cases for the same supervisor: their assigned booking and a comparable booking assigned to another supervisor. Say what the operation checks before releasing the record and what each recipient sees. Add a check that a denial is logged without the other booking's session topic.

### What to prepare

Three threat-model rows recording data on each side of its boundary, and a Q3 log. For the curator variation, record two lookup attempts, data in the responses, and minimal audit signals.

### How to verify

The read decision uses trusted context before a card is returned. A refusal and the audit log disclose no data about another person's booking. The model shows which fields the receiving party needs.

<details>
<summary>Hint 1</summary>

For each boundary, name a recipient and their task. Mark data needed only inside the service.

</details>

<details>
<summary>Hint 2</summary>

Keep the role identical in both checks. Change only the curator's assignment to the booking. Compare what the user and the support operator can see.

</details>

<details>
<summary>Worked transfer after your attempt</summary>

The rule compares the supervisor's trusted identity with the assignment on the particular booking. The role name alone is insufficient. The supervisor can read the assigned booking. The other response denies access without returning the record. The log still distinguishes outcomes using only the operation type and outcome. This is a booking exercise rule, separate from the existing workshop contract.

</details>

[Next lesson · Dispatch failure and signals for operators](reliability-observability.en.md)
