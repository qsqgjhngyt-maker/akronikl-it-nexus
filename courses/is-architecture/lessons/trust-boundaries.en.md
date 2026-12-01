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

## Draw the boundaries and threats

```mermaid
flowchart LR
    subgraph WKS["Workshop service"]
        A["API and permission check"]
        S["Workshop store"]
        W["Dispatch worker"]
        L["Model log"]
    end
    E["Employee"] -->|"registration"| A["API and permission check"]
    C["Coordinator"] -->|"read request"| A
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
<summary>Compare after your attempt</summary>

The service's role check decides access and the successful observation includes the record. A full description in the log exceeds R10. A new own-record rule would require an ownership check and two observable cases, one for the caller's record and one for another person's record. The current contract keeps the existing read role.

</details>

## Portfolio practice

Add three boundaries to a threat model and record the outcome of Q3. Add a separate row for the notification recipient. For room booking, decide what instructors need to see, what support staff need and what can be removed from a notification. [Next lesson · Dispatch failure and signals for operators](reliability-observability.en.md)
