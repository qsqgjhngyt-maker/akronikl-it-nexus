# From requirements to the user interface

**Outcome.** Turn R1–R4 into a screen map and verifiable flows for Nexus Service Desk. For each important action, specify the data, states and observable criterion. Start with the [module 5 brief](../workshop-prototype-case.en.md), the [initial process](../workshop-process-case.en.md) and the [agreed technical assignment and SRS](../workshop-specification-case.en.md).

## Start from a user goal

The coordinator wants to open a saved request by number even when the notification provider is unavailable. Ask what the coordinator must see to know they found the right record. The number and the saved fields provide that evidence. Dispatch status explains the progress of a separate operation.

A **user need** explains why a person wants to act. A **user flow** follows their actions from an initial goal to an outcome, including recovery from errors. **Information architecture** determines which details and actions are grouped together and how users find them. A screen map shows where those steps happen. The same screen can serve different flows.

| Source | Goal and data | Screen and action | What to verify |
| --- | --- | --- | --- |
| U1, R1, UC-01 | The employee supplies an equipment code, description and operation key | Registration. Submit the form and see the number once the request is saved | AC-01, S1. The coordinator finds the same number and saved fields. |
| U1, R2, UC-01 | The employee repeats an operation with the same key | Registration. Repeat with identical or changed fields | AC-02. Exact replay returns the previous number. A conflict preserves the original record and keeps the current input for comparison. |
| U2, U3, R1/R3, UC-02 | The coordinator finds the card. The dispatcher checks dispatch | Lookup by number and a separate dispatch screen | AC-01 and AC-03. The card is readable while dispatch is pending. Acknowledgement changes only dispatch to ACCEPTED. |
| U4, R4, F7 | The external provider needs only the request number | The teaching payload view shows the outgoing fields | AC-04, S5. Only `requestNumber` is included from the request. |

Start with the user's verb. “Find the request” suggests a request-number field, a precise Find action, and either a result or a clear “Request not found” message. “Continue” communicates less. Then label who acts, where the data come from and what that person sees.

```mermaid
flowchart TD
    accTitle: Trace a requirement through the saved record to an observation
    accDescr: The lookup requirement connects giving the number after saving to opening the record by that number and verifying its original fields.
    A["R1 · find the saved request"] --> B["Save the card and issue its number"]
    B --> C["Open the card by number"]
    C --> D["AC-01 · number and fields match"]
```

## Map flows to screens

Organize places to interact by audience and task. Employee registration, coordinator lookup and dispatcher status are three ways into the workspace. The request card is a result of lookup in its own right. A teaching role switch lets you run these flows one at a time. The roles model participant tasks. Real server-side authorization is outside this exercise.

```mermaid
flowchart TD
    accTitle: Teaching flows in the workshop
    accDescr: The employee gets a number from registration. The coordinator uses the number to look up the saved card. The dispatcher uses it independently to inspect dispatch.
    E["Employee"] --> F["Registration form"]
    K["Coordinator"] --> S["Lookup by number"]
    D["Dispatcher"] --> N["Dispatch status"]
    F --> R["Saved request number"]
    R -.-> S
    R -.-> N
    S --> P["Card or a not-found message"]
```

Solid arrows show a step within one participant's task. Dashed arrows show the number passing between flows. That value links the results across different screens. Inspect the F7 payload in the dispatcher flow. The provider needs no full copy of the card with its internal details.

## Model variations using one set of inputs

Use employee `staff-a`, key `K-7`, equipment `A-17` and description `Unusual noise`. Record `R-101` after successful teaching registration. Return to the form, repeat the same fields and compare the numbers. Change only the code to `A-18` under the same employee–key pair. The changed input should remain in the form and the original card for `R-101` should still show `A-17`. Then switch to teaching employee `staff-b`. Expect an independent operation even though the key matches.

For dispatch, check two observations separately. On a known rejection before acceptance, the card is readable and dispatch is pending. If the reply is lost, the outcome is unknown. Show that automatic retries are paused and evidence needs reconciliation. An acknowledgement for the same dispatch permits recording ACCEPTED. These messages follow the [data model checks](data-model-verification.en.md). Acceptable time to issue a number and the policy for subsequent actions remain open under Q1/Q2. CR-01 about transmitting the equipment code is awaiting clarification.

| Common design error | What the person sees | Repair |
| --- | --- | --- |
| Show a single green Done status | It is unclear whether the request was saved or the provider accepted the message | Show two independent results with explanations. |
| Bury the error next to a button at the bottom | After a long form fails, the person has to hunt for the cause | Associate the message with the field. Let keyboard users return to fix it. |
| Leave an old card visible after searching for a missing number | The old card might look like the result of the current lookup | Show a clear empty result for the current number. |
| Clear the form when a conflict occurs and ask users to start again | Comparing what they entered becomes harder | Keep current input and give access to the original record separately. |

## Self-check

1. Read U2 and R1. What should the coordinator see for `R-101` when notification dispatch fails?
2. Which fields distinguish an exact replay, a conflict and an operation by another employee?
3. The card includes an equipment code. Why does storing it tell you nothing by itself about F7? How can you detect an incorrect payload?
4. What does a lost acknowledgement mean, and what message helps the dispatcher choose the next action?
5. A map gives every status a separate screen. Which status variants could share a screen, and what differentiates them?

<details>
<summary>Recall the theory</summary>

Start with one need. Find the action, its visible result and its failure state. Group flows by goals, and group screens by the actions and data they support.

</details>

<details>
<summary>Hint</summary>

Check lookup separately from evidence of acceptance. In the replay exercise, hold the employee, operation key, equipment code and description constant.

</details>

<details>
<summary>Check your answers</summary>

R1/S1 show the saved number and the original fields. Dispatch may be PENDING. For R2, use the employee and key to find an existing operation, then compare the code and description exactly. A different employee has a separate pair. R4 checks the payload for the sole field `requestNumber`. With an unknown outcome use a message such as “Acknowledgement is missing. Reconcile the evidence” and leave automatic retry unavailable. Variants of the same dispatcher task can share a screen with different messages and permitted actions.

</details>

## Practice

### Brief and inputs

Use the [module 5 brief](../workshop-prototype-case.en.md) to find the roles and the agreed constraints. The customer asks to keep the request visible to the coordinator during a provider outage. A designer suggests enabling the Find button only once the page says Sent. Test the idea against R1 and R3.

### What to produce

1. Write each participant's goal. Derive the starting event, input, action and result.
2. Sketch the screen map and registration flow. Add replay, conflict and a separate lookup.
3. Separate waiting, confirmed rejection, unknown outcome and acknowledged acceptance in dispatch. Label the outgoing field.
4. Link each important branch to R1–R4, a scenario and an observable result.

### How to verify

| Run | Criterion |
| --- | --- |
| Registration and lookup | The number opens the same saved card. |
| Replay and conflict | Exact replay returns the original number. A changed code leaves the original card intact. |
| Unknown outcome | The saved request is still visible and dispatch is pending. The message calls for reconciliation. |
| Payload fields | F7 includes only `requestNumber`. |

<details>
<summary>Hint 1</summary>

On the first sketch, mark two places to observe: where the person obtains the number and where they discover the dispatch outcome. Give them distinct labels.

</details>

<details>
<summary>Hint 2</summary>

Give lookup its own flow. Copy the number from successful registration and repeat lookup both while dispatch is PENDING and after it becomes ACCEPTED.

</details>

<details>
<summary>Compare after attempting</summary>

One solution uses Registration, Find a request and Dispatch screens. Lookup opens the card by number in any dispatch state. A conflict returns an explicit message on the form and leaves the input in place. The dispatch screen states which fact is known and what happens next. Timing and automatic retries await agreement. When ready, continue to [building prototypes](prototype-fidelity.en.md).

</details>

### Transfer

In a library, one action reserves a copy and another sends a pickup notice. Draw two flows. Show how the reader finds a saved reservation when the mail service loses its response. Identify the fields that service requires. Devise a check that detects an extra field in the outgoing message.

<details>
<summary>Check the transfer after attempting</summary>

The lookup flow receives the reservation number and shows the saved record while the notification is pending. A separate path identifies the lost acknowledgement and need to reconcile. The library's agreed rule defines the payload. For a negative case, deliberately include an extra field and confirm that your check detects it.

</details>
