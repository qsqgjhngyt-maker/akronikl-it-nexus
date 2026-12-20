# Data-flow diagrams: boundary, detail and balance

**Outcome.** Draw a software boundary, decompose it into processes, and reconcile its external flows. Find where a saved request lives and how to check the provider payload. Start with the [target workflow](to-be-process.en.md).

## Choose a question and a boundary

The coordinator asks whether they can find a request while the provider has yet to reply. An employee wants to know whether replay will create a second entry. A process lane alone gives too little information. Identify who sends the data, who reads it, and which record survives a single operation.

A data-flow diagram, or DFD, shows information moving through a system. An external entity is beyond the selected boundary, a process transforms or forwards information, a store retains it between actions, and an arrow carries a named set of data. The diagram below bounds the Service Desk software. The employee, coordinator and dispatcher remain outside the program even though they work in one workshop.

In the [workshop's current process](../workshop-process-case.en.md), the coordinator assigns a number manually in the paper log. Here we model the target software flow. Keep the current diagram alongside it. Replacing the paper log with a registry without marking the target view would distort the observation about how numbers are assigned today.

```mermaid
flowchart TD
    accTitle: Service Desk data-flow context
    accDescr: The employee, coordinator, dispatcher and provider exchange eight named flows with the program. The outbound request data to the provider is limited to the request number.
    E[Employee] -->|F1 · Request and key| P[Service Desk]
    P -->|F2 · Number or conflict| E
    C[Coordinator] -->|F3 · Lookup by number| P
    P -->|F4 · Request card| C
    O[Dispatcher] -->|F5 · Status query by number| P
    P -->|F6 · Dispatch status| O
    P -->|F7 · Request number| V[Provider]
    V -->|F8 · Acceptance or explicit rejection| P
```

## Decompose the software into processes

Separate recording, lookup and dispatch. P1 compares the employee input with the registry and reports the registration result. P2 reads a saved request by number. P3 handles dispatch and its status separately from the request card. Both stores in the diagram represent logical collections of data. A later agreed design can place them together or separately.

```mermaid
flowchart TD
    accTitle: Service Desk flow decomposition
    accDescr: The recording process saves a card in the registry and passes its number to dispatch. Lookup reads the registry. Dispatch uses its own log and sends the provider only the request number.
    E[Employee] -->|F1 · Request and key| P1[P1 · Registration]
    P1 -->|F2 · Number or conflict| E
    P1 -->|Employee and key pair| D1[(D1 · Request registry)]
    D1 -->|Saved fields and number| P1
    P1 -->|New saved request| D1
    C[Coordinator] -->|F3 · Lookup by number| P2[P2 · Lookup]
    P2 -->|Number to read| D1
    D1 -->|Matching record| P2
    P2 -->|F4 · Request card| C
    P1 -->|New request number| P3[P3 · Dispatch and status]
    O[Dispatcher] -->|F5 · Status query by number| P3
    P3 -->|F6 · Dispatch status| O
    P3 -->|Number and status| D2[(D2 · Dispatch log)]
    D2 -->|Dispatch record| P3
    P3 -->|F7 · Request number| V[Provider]
    V -->|F8 · Acceptance or explicit rejection| P3
```

## Check balance on concrete inputs

**Balance** means that decomposition preserves data and recipients at the external boundary. Internal flows and stores appear in the detailed view. Walk through F1–F8 and compare direction, data and recipient. Mark where each external flow enters or leaves a process.

| Context flows | Process in the detailed view | What to check in the example |
| --- | --- | --- |
| F1, F2 | P1 · Registration | An exact replay by the same employee returns the original number. A changed code or description under the same key produces a conflict. |
| F3, F4 | P2 · Lookup | The coordinator reads the same card by R-101 while dispatch awaits acknowledgement. |
| F5, F6 | P3 · Status | The dispatcher reads the dispatch state by number. It is kept separately from the card. |
| F7, F8 | P3 · Provider exchange | The request number is the only request field sent. An explicit reply and an absent reply are recorded differently. |

Trace `staff-a`, `K-7`, `A-17` and “Unusual noise”. F1 carries the entered fields and key. The program knows the employee identity from the operation context. P1 uses the employee and key pair to find saved fields and a number in D1. Matching fields return the earlier number. Changed data from the same employee produce a conflict. A second employee uses their own `K-7` independently. The DFD arrow gives no check ordering. Scenario conditions describe those alternatives.

Drawing a “full request card” from D1 straight to the provider introduces two defects. The data store is shown sending information on its own, and the payload exceeds the agreed F7 field set. Route the flow through P3 and label the exact field `requestNumber`. Then ask the reviewer to inspect the actual field list accepted by the provider in the teaching model. Arrow colour alone conveys no payload.

A DFD answers “what moves and between whom?” A workflow shows work order, choices and pending events. A sequence diagram specifies interaction order for one case. Clarify Q2 before putting a timer on the DFD. A timeout, an explicit rejection and a confirmed acceptance each require distinct evidence. For an unknown outcome, the teaching rule suspends automatic retries until reconciliation. F7 and F8 describe the data involved in that branch.

## Self-check

1. The detail adds a new outbound “request description” to the provider. Find the difference from the context and name where to inspect the payload.
2. The provider sends an explicit rejection in F8. Show where the coordinator reads the saved card and where the dispatcher sees status.
3. The employee and coordinator receive the same number. Identify the difference between F2 and F4 and explain why they are distinct flows.

<details>
<summary>Recall the theory</summary>

Pick one arrow and record its sender, recipient and data. Find the same external boundary in the other view.

</details>

<details>
<summary>Hint for the comparison</summary>

Use the F1–F8 identifiers. First find the store for the card, then find the separate store for dispatch state.

</details>

<details>
<summary>Compare after your attempt</summary>

F7 permits only the number from the request data. Inspect the field list accepted by the provider. P2 reads the card from D1 and P3 reads status from D2. F2 informs the employee of the registration or retry outcome. F4 returns the saved card to the coordinator after lookup by number.

</details>

## Portfolio practice

### Assignment and inputs

Take the [workshop's current and target workflows](../workshop-process-case.en.md). For saved request `R-101`, the provider has explicitly reported unavailability. The coordinator must open the request, the dispatcher sees dispatch state, and the only request field available at the provider boundary is the number.

### What to prepare

Mark four external roles and their flows in the context view. In the detail show P1–P3 and two logical stores. Add one “context → detail” row per external flow. Mark which flows remain available during the outage.

### How to verify

Select F4, F6 and F7. For each, name the input or record used by the process, who observes the outcome, and how to verify it. External arrows match at both levels. Long labels can go into the table while short IDs remain on the diagram. Keep an absent reply distinct from acceptance or rejection.

<details>
<summary>Hint 1</summary>

Begin with what the coordinator reads after refreshing. Route the external request into a process, then find the source of the returned record.

</details>

<details>
<summary>Hint 2</summary>

For F7 write down the message field names separately. For F8 distinguish a reply you observe from an outcome when a reply is still missing.

</details>

<details>
<summary>Compare after your own attempt</summary>

F4 goes from P2 to the coordinator, using D1. F6 goes from P3 to the dispatcher, using D2. F7 goes from P3 to the provider and carries only `requestNumber`. During provider unavailability, lookup by number and status inspection remain available. In the teaching run, explicit rejection leaves dispatch pending. With a missing reply, the provider's acceptance remains unconfirmed.

</details>

Transfer this method to requesting a certificate. The context gives an outside print service the document ID. The detailed diagram incorrectly sends the applicant's entire profile. Mark the direction and extra fields. Specify an observation at the print boundary to test the fix. [Next lesson](user-scenarios.en.md)
