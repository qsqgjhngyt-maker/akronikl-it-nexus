# Design the to-be process

**Outcome.** Design the workshop's to-be process from R1–R4. Distinguish a new registration, exact replay and conflict. For notification, show when to wait for acknowledgement and when to reconcile. Use the [current process](as-is-workflow.en.md) and the [to-be case rules](../workshop-process-case.en.md).

## Choose changes and record the reasons

In the paper log, the coordinator assigns the number and uses judgement to check a repeat. The to-be process supplies an observable rule for a replay. The coordinator can still find a record separately. The dispatcher still follows delivery status and distinguishes a confirmed rejection from an uncertain outcome.

A **to-be view** models how the work should be performed after the selected changes. Trace each change to a condition or a requirement. Include a starting state, an action and an observable outcome. For choices still open, give the question, an owner and a way to verify the outcome. The time to show the number and the delivery wait remain in Q1–Q2.

| Change | Reason | How to observe it |
| --- | --- | --- |
| Issue a number and retrieve the record | R1 | The employee obtains the saved number. The coordinator finds the record after refreshing. |
| Handle repeated input | R2 | Exact replay, changed fields and another employee have distinguishable outcomes. |
| Continue during provider outages | R3 | The request remains retrievable. The dispatch has its own state. |
| Limit the message boundary | R4 | The provider sees only `requestNumber` from the request fields. |

## Separate the registration outcomes

Start with `staff-a`, `K-7`, `A-17` and “Unusual noise”. For a new employee–key pair, the request and dispatch job are saved, then `R-101` becomes available. Replay compares the equipment code and text exactly. Returning the previous number preserves one record. Changing the code or description under the same pair yields an explicit conflict without a new record. `staff-b` can independently use `K-7` and obtain a number for their new request.

In BPMN a comparison task can precede an exclusive gateway. The gateway selects one branch according to the comparison outcome. Label three distinguishable conditions on its exits. Returning a number and reporting a conflict have different conclusions for the user. A separate lookup begins when the coordinator searches by an issued number.

```mermaid
flowchart TD
    accTitle: Target registration and dispatch process
    accDescr: The comparison routes to save and number, exact replay or conflict. New dispatch waits independently for acknowledgement, stays pending on rejection or waits for reconciliation when the outcome is unknown.
    A[Registration request] --> B{Comparison outcome}
    B -->|New pair| C[Save and issue number]
    B -->|Exact replay| D[Return previous number]
    B -->|Changed fields| E[Report conflict]
    C --> F[Separate dispatch · PENDING]
    F --> G{Acceptance evidence}
    G -->|Confirmed| H[ACCEPTED]
    G -->|Known rejection| I[PENDING]
    G -->|Unknown| J[PENDING · reconcile]
```

On the teaching sketch, the step toward dispatch shows the separate outcome of the dispatch job already created. In a formal model, show interaction with the provider through message flows. Acknowledgement is an observable event. Recording `ACCEPTED` is an action. Once an observation is available, select the branch using its data. If the model waits for alternative events, show which event ends the wait. The Mermaid sketch exposes the branches, and the formal notation specifies the interaction semantics.

## Check two failure cases separately

In S4 the provider is confirmed unavailable before acceptance. The coordinator still finds `R-101` and dispatch is `PENDING`. The specified recovery step supplies reliable acknowledgement for the same job and the state becomes `ACCEPTED`. Reading by a person would require its own criterion.

In S6 acknowledgement did not arrive, although the provider may have accepted the message. Retrying without reconciliation can cause another notification. Keep dispatch `PENDING`, stop automatic retries and request evidence for that message. Reliable matching acknowledgement allows the state to become `ACCEPTED` without a second dispatch. If evidence is insufficient, the uncertainty stays open.

A common error is to combine registration and dispatch in a branch labelled “provider responds”. In that drawing a slow provider blocks the number even when the request is already saved. Identify each role's independent outcome. The coordinator looks for the saved record. The dispatcher follows the delivery trail and reconciles it with the provider when needed.

## Self-check

1. Write one input for a new pair, one for exact replay and one for conflict. What does the employee see in each case?
2. In S4, what does the coordinator see and what does the dispatcher see before and after acknowledgement? Record the saved request and dispatch separately.
3. What evidence would resolve S6? Explain when automatic retries must remain paused.

<details>
<summary>Review the concept</summary>

Choose one decision and identify the facts known before it. For each branch, write the observable outcome and the requirement it relates to.

</details>

<details>
<summary>Hint for the exercise</summary>

For a registration replay, compare the employee, key, code and description. For dispatch, identify matching acknowledgement separately from the existence of the request record.

</details>

<details>
<summary>Compare after your attempt</summary>

A new pair receives a number after saving. Exact replay returns the old number. Changed fields under the same pair produce an explicit conflict. In S4 the coordinator sees `R-101` during and after the outage. The dispatcher sees `PENDING` → `ACCEPTED` after acknowledgement. In S6 request reliable evidence of acceptance for that dispatch. While evidence is insufficient, automatic retries stay paused and the dispatch remains `PENDING`.

</details>

## Portfolio practice

### Assignment and inputs

Take S1–S5 from the [process case](../workshop-process-case.en.md). Play out the workshop roles and the independent provider. For the post-registration steps, use an issued request number and its pending notification as starting evidence.

### What to prepare

Draw a to-be view with registration alternatives, independent lookup, dispatch and the transfer of `requestNumber`. Link each branch to its requirement and starting condition. Add the open questions Q1–Q2 and explain how reconciliation would work in S6.

### How to verify

The drawing distinguishes a new registration, exact replay, a conflict and key reuse by another employee. The record stays retrievable during provider unavailability, and only dispatch state changes on acknowledgement. An unknown outcome has a reconciliation path with automatic retry paused. The transmitted field list is checked against R4.

<details>
<summary>Hint 1</summary>

Label each exit with a condition another learner can verify against the input. Start with the branch where exactly one field changes.

</details>

<details>
<summary>Hint 2</summary>

Use separate evidence cards for S4 and S6. The first contains a known outcome before acceptance. The second has a missing acknowledgement and needs reconciliation.

</details>

<details>
<summary>Compare after your attempt</summary>

R1 is verified by saving and later finding the issued number. R2 has three outcomes for checking an employee–key pair. Independent employee `staff-b` takes the new-pair branch. For R3, the request stays unchanged and dispatch waits after rejection or until reconciliation. Acknowledgement for the same dispatch sets `ACCEPTED`. Check R4 using the received field list. Q1–Q2 still need agreement.

</details>

Transfer the process to reserving a seat in a reading room. A visitor replays a request after a missing reply and an external calendar may leave its message unacknowledged. Identify what is stored independently and what evidence is needed to decide the next action. [Next lesson](data-flow-models.en.md)
