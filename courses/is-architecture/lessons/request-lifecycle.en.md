# How a request changes state

**Outcome.** Describe a state, event and transition condition, then check whether a failed operation preserves history. Bring the [ER model](data-relationships.en.md) and R5–R7 from the [module brief](../workshop-state-case.en.md).

## Read the record

The coordinator sees “assigned” while the dispatcher is still waiting for acceptance. Both statements are true. One describes the repair and the other describes a separate dispatch job. They correspond to different rows in the ER model.

A **state** identifies the current stage. An **event** starts a transition attempt, such as a closure request. A **transition condition** is evaluated against current state. A successful action changes the record. A rejected action preserves it. This view uses UML state diagram ideas in a simplified Mermaid notation.

```mermaid
stateDiagram-v2
    accTitle: Repair request states
    accDescr: Registration creates a NEW request. The coordinator assigns a technician. The assigned technician completes and closes the repair.
    [*] --> NEW: registered
    NEW --> ASSIGNED: assign [coordinator and technician selected]
    ASSIGNED --> CLOSED: close [assigned technician]
```

| Action | Current data | Condition and new result |
| --- | --- | --- |
| Register | Employee, existing equipment, new key | `NEW`, no assignee, version 1 and a pending dispatch |
| Assign | `NEW`, expected version matches | A coordinator chooses a technician. `ASSIGNED`, version increments |
| Close | `ASSIGNED`, expected version matches | The assigned technician closes the request. `CLOSED`, assignee kept, version increments |
| Sender receives an acknowledgement of acceptance | `PENDING` dispatch | Dispatch becomes `ACCEPTED`. Request state and version stay the same |

A closed request stays in history and has no outgoing repair transitions. For cancellation or reopening, add requirements and observable checks first. The diagram gives transition conditions. The operation also checks the expected version from R6.

## Trace dispatch separately

```mermaid
stateDiagram-v2
    accTitle: Dispatch job states
    accDescr: A job remains PENDING after rejection or when acknowledgement is lost. It becomes ACCEPTED once acceptance is acknowledged.
    [*] --> PENDING: saved with the request
    PENDING --> PENDING: rejected or acknowledgement missing
    PENDING --> ACCEPTED: provider acceptance confirmed
```

Dispatch state changes in `dispatch_job`. After an uncertain result, the job stays `PENDING` even if the provider has accepted the message. Compare this with [the lost acknowledgement in module 3](async-notifications.en.md). `ACCEPTED` means the sender has received an acknowledgement of acceptance. Read repair state from `request`.

## Follow two histories for the same request number

Keep two rows for R-101. For each step, identify the actor, the row they may change and the available evidence.

| Step | Request row for R-101 | Dispatch row for R-101 | Observation |
| --- | --- | --- | --- |
| Registration completes | NEW, version 1, no assignee | PENDING | The number is returned after commitment |
| Coordinator assigns tech-a | ASSIGNED, version 2, tech-a | PENDING | A fresh read shows the assignee and version |
| tech-b attempts to close | ASSIGNED, version 2, tech-a | PENDING | Rejection preserves both rows |
| Provider accepts, acknowledgement is lost | ASSIGNED, version 2, tech-a | PENDING | The worker observes a timeout; the model knows acceptance occurred |
| tech-a closes using version 2 | CLOSED, version 3, tech-a | PENDING | The closed repair remains in history |

If a genuine acknowledgement arrives later, only the dispatch row changes. If one field stored both life cycles, setting it to ACCEPTED would erase the fact that the repair is closed. Module 5 covers the retry policy under uncertainty.

Predict what a new reassignment rule would require. Define an authorized role, a transition condition, a version change, evidence of the decision and a negative case for the previous technician. The current model has no reassignment transition.

## Trace a rejected action

`R-101` is assigned to `tech-a` at version 2. `tech-b` knows its number and proposes closing it. Predict whether the transition succeeds. Then identify the values that remain and what evidence would show the permission check worked. Check permission in the service operation using current data, even if a button is hidden in the interface.

**Common mistake.** A single status covers both repair and notification. Provider acceptance overwrites `CLOSED` with `ACCEPTED`. Use the diagram to separate the events into two lifecycles.

## Self-check

1. The provider accepts the notification after the repair closes. What changes when the sender receives the acknowledgement? What stays the same if the acknowledgement is lost?
2. Who can close a request assigned to `tech-a`? Which three fields should you compare before and after?
3. What extra rule would you need if the manager wants to allow reassignment?

<details>
<summary>Recall the model</summary>

Group events by the row they update. Identify the state before the transition, the actor and the condition. Check that the version belongs to the request.

</details>

<details>
<summary>Hint for the walkthrough</summary>

Take the last row of the table and mark the one column that an acknowledgement may change. Check who initiates the change.

</details>

<details>
<summary>Compare after your attempt</summary>

An acknowledgement changes the dispatch job alone to `ACCEPTED`. A lost acknowledgement leaves it `PENDING`. `tech-a` can close the assigned request with a matching version. Rejection of `tech-b` preserves `ASSIGNED`, assignee `tech-a` and version 2. A successful closure uses version 3, state `CLOSED` and the same assignee. For reassignment, specify who initiates it, which states allow it, what the former assignee should see and how the version changes.

</details>

## Portfolio practice

### Assignment and inputs

Draw separate transitions for repair and dispatch. Record five events in order: registration, assignment, refusal to close, a lost confirmation, and receipt of confirmation during reconciliation.

Start with no history for R-101. The coordinator assigns `tech-a`, and `tech-b` attempts to close the request with current version 2. The provider then accepts the notification but the confirmation is lost. For the final row, suppose a controlled exercise reconciliation gives the sender valid confirmation without sending again.

### What to prepare

Two state diagrams and five log rows. Record the input, actor, request state and version before and after, separate dispatch status, and evidence for each transition.

### How to verify

A refused closure preserves the assignee, version, and both records. Confirmation changes only the dispatch record. The sequence introduces no automated resend after an unknown outcome.

<details>
<summary>Hint 1</summary>

Split the sheet into request and dispatch columns. For each event, mark only the row the actor is allowed to change.

</details>

<details>
<summary>Hint 2</summary>

Before the refusal row, record the current assignee and version. Reread and compare the same fields afterwards, even if the error code matched the prediction.

</details>

<details>
<summary>Worked main task after your attempt</summary>

Registration produces `NEW / 1` and `PENDING`, and assignment produces `ASSIGNED / 2 / tech-a`. Refusing `tech-b` preserves them. A timeout leaves `PENDING` because the sender lacks confirmation. Valid confirmation during reconciliation moves dispatch to `ACCEPTED`, leaving `ASSIGNED / 2 / tech-a`.

</details>

### Transfer: Room schedule

Determine whether notification changes a saved booking. Separately propose one permitted operation that would change the schedule.

<details>
<summary>Check the transfer after an attempt</summary>

Acceptance of a booking message changes the dispatch job. The booking stays in the timetable with the same version. Cancellation or rescheduling uses a separate authorized operation on the booking. When an action is rejected, compare both rows before and after as well as reading the error.

</details>

[Next lesson · Check atomicity and stale updates](atomic-updates.en.md)
