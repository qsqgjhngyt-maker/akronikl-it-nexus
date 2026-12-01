# Justify a decision and check a failure

**Outcome.** Compare two ways to send a notification, document your choice and test it with five scenarios. Bring your [context and container views](container-responsibilities.en.md) and a spreadsheet or a sheet of paper.

## Decide what to record

An **ADR** (Architecture Decision Record) is a short description of a design decision. It captures the conditions, alternatives, chosen action and consequences. A developer reading it later can check whether those conditions still hold.

Option A sends after saving the request and waits for the provider before replying to the browser. Option B saves the request and dispatch job in one transaction, returns the number after commitment and has a separate process send the notification. Option A has fewer parts, but a provider failure can delay the response. Recovering work lost after saving still needs a separate mechanism. Option B separates registration and lookup from a provider outage. It also introduces a dispatch log, delivery lag and a need to monitor the backlog.

| Teaching model input | A · wait for provider | B · reply after saving |
| --- | --- | --- |
| Saving takes 80 ms, provider responds in 200 ms | 280 ms to reply | 80 ms to reply |
| Saving takes 80 ms, provider times out after 1,500 ms | 1,580 ms until the wait ends | 80 ms to a number, sending stays pending |

The timings are hypothetical. They omit network transfer and browser work. Suppose the number is due within 500 ms. Option A fits with a 200 ms provider response and misses the limit on a timeout. Option B decouples the response from provider latency. Meeting a real latency requirement still needs measurement.

## Draft an ADR around one requirement

A weak justification sounds plausible: “Option B is faster.” It leaves out the reader, event, deadline and reason the design helps. Start with a checkable requirement: the coordinator can get a number that resolves to a stored request even when notification times out. For this teaching comparison, keep the 500 ms threshold and the same assumed timings in both options.

1. Record the **context**. The request and job can be saved before the provider responds. Once the number is available, the coordinator can look up the record.
2. Compare the **alternatives** on the same input. With a 200 ms provider response, A takes 280 ms. With a timeout it takes 1,580 ms and misses the threshold. In both teaching rows, B depends on the 80 ms commitment.
3. Record the **choice and its cost**. Choose B so that a timeout cannot hold up the save response. The team must store and monitor the queue, and delivery can be delayed. An uncertain outcome can lead to a duplicate on retry.
4. State the **evidence and trigger for review**. With the provider unavailable, check the response and then look up the saved record after refresh. If the operator must see confirmed acceptance before completion, clarify the events and deadline in that new requirement before revisiting B.

| Initial state | Action | ADR prediction | Observation in the teaching model |
| --- | --- | --- | --- |
| Empty store, A-17, key K-7, provider unavailable | Save, attempt to send the number, then refresh lookup | One stored request with dispatch pending | R-101 is available and the job is PENDING |
| R-101 and PENDING, provider can acknowledge again | Send the same number and receive acknowledgement | The request number is unchanged and only the job changes | R-101 and ACCEPTED; reading the message was not checked |

This is a manual model log with scripted outcomes. The assumed timings support the choice of experiment. Actual speed needs measurement in the target environment. A reader can reproduce this log and tell what its observations support.

## Trace failure and recovery

```mermaid
sequenceDiagram
    accTitle: Dispatch recovery after confirmed rejection
    accDescr: The workshop returns the number after commitment. The worker gets an explicit rejection, keeps the job pending, and later records an acknowledged acceptance.
    participant P as Browser
    participant A as Requests API
    participant D as Data store
    participant J as Dispatcher
    participant N as Provider
    P->>A: Submit with key K-7
    A->>D: Commit request and pending job
    D-->>A: Saved as R-101
    A-->>P: Return R-101
    J->>D: Read pending job for R-101
    J->>N: Send number R-101
    N-->>J: Temporarily unavailable
    Note over D,J: Request saved, notification pending
    J->>N: Retry on a later cycle
    N-->>J: Provider accepted
    J->>D: Record acceptance
```

The trace starts with a committed request and a dispatch job. The browser receives the number. An explicit provider failure leaves the job pending. On a later cycle the dispatcher sends the same number and the store records acceptance. If the provider accepted the request but the response was lost, the log still says “pending”. Record that extra risk in the ADR. A retry policy depends on the provider's contract.

## Self-check

1. What observation distinguishes the two options during provider delay?
2. What is the difference between “request saved” and “notification accepted”? Who confirms each event?
3. What new requirement would trigger a review of the background dispatcher decision?

<details>
<summary>Recall the model</summary>

Identify the constraint that drives the decision. Then name the save and acceptance events and say when an observer can see each.

</details>

<details>
<summary>Hint for the walkthrough</summary>

In the draft, connect one check to a specific statement in the decision. If the result alone cannot tell you which condition held, add a fresh lookup after refresh.

</details>

<details>
<summary>Compare after your attempt</summary>

In a provider outage, B returns a number after saving while A is still waiting. The data store confirms commitment and the provider confirms acceptance. Revisit the decision if the business requires evidence of notification acceptance before returning the request number or introduces a maximum dispatch time. Clarify and measure that requirement before changing the design.

</details>

## Lab

### Assignment and inputs

Copy the [editable template](../artifacts/portfolio-template.en.md). Add your C1 and C2 diagrams, write one ADR and record predictions for five cases. Then walk through the operations in a table. Track the request, operation key and notification state separately. Record the observed state after each step. For outage and recovery, use the supplied inputs so someone can replay your work.

### What to prepare

A portfolio with C1, C2, one ADR, and a five-scenario log. Record the input, predicted and observed result, and the relevant R1–R4 requirement in each row.

### How to verify

Lookup, retry, conflict, outage, and recovery are observed separately. At least one scenario distinguishes the chosen write boundary from an alternative. The log shows where the request and delivery were checked and when a lost reply creates duplication risk. If you choose a different design, show how it meets R1–R4 and identify the added responsibilities.

<details>
<summary>First-step hint</summary>

Begin the first run with an empty store. Keep that state for the remaining four cases. Separate the request number from the notification status, then neither event can stand in for the other.

</details>

<details>
<summary>Hint 2</summary>

For each alternative, change exactly one condition after persistence and compare what the staff member sees. Tie a specific consequence in the ADR to that observation.

</details>

<details>
<summary>Worked example after your attempt</summary>

[Completed ADR and model walkthrough log](../artifacts/portfolio-example.en.md).

</details>

Transfer your checks to a classroom booking service. State the booking uniqueness rule and explain which acknowledgement the instructor needs to see. [Back to the module and library](../README.md)

<details>
<summary>Check the transfer after an attempt</summary>

In booking, the store confirms the booking, while the calendar acknowledges a separate message. Distinguish retrying one instructor operation from two independent submissions for a single time slot. An exact replay does not remove the availability check for a new operation.

</details>
