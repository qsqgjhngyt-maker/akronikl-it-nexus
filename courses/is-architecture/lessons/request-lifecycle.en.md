# How a request changes state

**Outcome.** Describe a state, event and transition condition, then check whether a failed operation preserves history. Bring the [ER model](data-relationships.en.md) and R5–R7 from the [module brief](../workshop-state-case.en.md).

## Read the record

The coordinator sees “assigned” while the dispatcher is still waiting for acceptance. Both statements are true. One describes the repair and the other describes a separate dispatch job. They correspond to different rows in the ER model.

A **state** identifies the current stage. An **event** starts a transition attempt, such as a closure request. A **transition condition** is evaluated against current state. A successful action changes the record. A rejected action preserves it. This view uses UML state diagram ideas in a simplified Mermaid notation.

```mermaid
stateDiagram-v2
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
    [*] --> PENDING: saved with the request
    PENDING --> PENDING: rejected or acknowledgement missing
    PENDING --> ACCEPTED: provider acceptance confirmed
```

Dispatch state changes in `dispatch_job`. After an uncertain result, the job stays `PENDING` even if the provider has accepted the message. Compare this with [the lost acknowledgement in module 3](async-notifications.en.md). `ACCEPTED` means the sender has received an acknowledgement of acceptance. Read repair state from `request`.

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
<summary>Compare after your attempt</summary>

An acknowledgement changes the dispatch job alone to `ACCEPTED`. A lost acknowledgement leaves it `PENDING`. `tech-a` can close the assigned request with a matching version. Rejection of `tech-b` preserves `ASSIGNED`, assignee `tech-a` and version 2. A successful closure uses version 3, state `CLOSED` and the same assignee. For reassignment, specify who initiates it, which states allow it, what the former assignee should see and how the version changes.

</details>

## Portfolio practice

Draw the repair transitions and a separate dispatch lifecycle. Trace registration, assignment, rejection of the wrong technician, a lost acknowledgement and a received acknowledgement after retry. Record the input, action, updated row and preserved fields. For the room booking variant, decide whether a booking notification changes the room schedule. [Next lesson · Check atomicity and stale updates](atomic-updates.en.md)
