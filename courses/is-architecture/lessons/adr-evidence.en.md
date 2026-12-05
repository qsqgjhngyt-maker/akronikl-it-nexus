# Justify a decision and check a failure

**Outcome.** Compare two ways to send a notification, document your choice and test it with five scenarios. Bring your [context and container views](container-responsibilities.en.md) and a spreadsheet or a sheet of paper.

## The request is saved. The notification is still pending.

The workshop coordinator has request number `R-101` and can open the repair record. The notification provider has stopped responding. Should the coordinator have to wait? Start with what the number promises. If it confirms a saved request, the data store can supply that evidence and the coordinator can verify it with a fresh lookup. If the number also promises that the provider has accepted a notification, the operation depends on another party.

By the end of this lesson, you will have compared two boundaries for the operation, written an architecture decision record, and tested what it predicts in five cases. Bring your context and container diagrams and a spreadsheet or a sheet of paper. [Workshop context and containers](container-responsibilities.en.md)

## Put the same delay into both designs

In option A, the API saves the request and waits for the notification provider before replying to the browser. The direct call has fewer components on the main path. A crash after the save can still interrupt dispatch. The team needs a way to identify and recover that work.

In option B, the API commits **the request and a dispatch job in one transaction**. If the transaction rolls back, neither write takes effect. After confirmed commitment the API returns the number. A separate worker reads the job and contacts the provider. The transaction governs the two local records. Delivery depends on the worker and the provider contract.

| Same input to both designs | A · API waits for dispatch outcome | B · API replies after commitment |
| --- | --- | --- |
| Save takes 80 ms, provider answers in 200 ms | 280 ms until the wait ends | 80 ms to a number |
| Save takes 80 ms, provider wait times out at 1,500 ms | 1,580 ms until the wait ends | 80 ms to a number, dispatch pending |

Suppose the coordinator needs a number they can look up within 500 ms. Both options fit that limit in the first row of the teaching model. In the second row, A exceeds that limit while waiting for the provider. In B, the save controls when the API can reply and the queue controls when dispatch can happen. These are assumed timings. A real measurement also needs the browser, the network, and the data store. If lookups use a replica that can lag, verify when the record first becomes available there.

## Write for the colleague who will revisit the decision

A month later, someone picks up a note that reads “Use the worker because it's faster.” They can see the choice. They have no way to test why the team made it. An **ADR** (Architecture Decision Record) gives that reader the decision, the conditions that justify it, and the consequences they will own.

**Condition.** The coordinator needs a number that resolves to a stored request during a confirmed provider outage. Give both options the same input when comparing them.

**Choice.** Commit the request and the pending job together. Return the number after commitment. The worker sends only `requestNumber` to the provider.

**Cost.** The team owns a dispatch log, a retry policy, and the risk of a growing queue. Watch the age of the oldest pending job. A job that has waited one second and one that has waited an hour can carry the same status.

**Review trigger.** Revisit the design if the business requires proof of provider acceptance before returning the number or sets a deadline for dispatch. Agree on the precise event, the source of confirmation, and the deadline before comparing the designs again.

## Follow the missing acknowledgement

The worker still sees `PENDING`. An explicit rejection can produce that status. A lost acknowledgement can produce it too, even if the provider already accepted the notification. The worker has the same observation in two different situations.

```mermaid
sequenceDiagram
    accTitle: Request commitment and two dispatch outcomes
    accDescr: The API returns a number after committing both records. Explicit rejection and a lost acknowledgement both leave the job pending locally.
    participant P as Browser
    participant A as Requests API
    participant D as Data store
    participant W as Worker
    participant N as Provider
    P->>A: Submit A-17 with key K-7
    A->>D: Commit the request and the job
    D-->>A: R-101 saved
    A-->>P: Return R-101
    W->>N: Send only request number R-101
    alt Explicit rejection
        N-->>W: Temporarily unavailable
        Note over W,D: Job stays pending
    else Acknowledgement lost
        Note over W,N: The provider may have accepted the request
        Note over W,D: Job stays pending
    end
```

Text walkthrough. The API receives confirmation of the save and returns the number. The worker sends the number to the provider. An explicit rejection or a lost acknowledgement leaves the job pending. Acknowledged provider acceptance lets the worker record `ACCEPTED`. Evidence that a person read the notification would come from a separate event. Retrying after a lost acknowledgement can result in a duplicate. Check the provider's contract for evidence that retries are safe, including any supported mechanism for deduplicating sends.

## Self-check

1. Both designs have committed the request. The provider is still silent at 500 ms. What could the coordinator observe that would distinguish A from B?
2. The log shows `PENDING` after a timeout. Which two explanations fit? What evidence would distinguish them?
3. The workshop wants to identify jobs that have been waiting a minute. What data would you record? Would the browser need to wait to receive the number?

<details>
<summary>Recall the model</summary>

Name the participant who confirms each event. The data store confirms commitment. The provider confirms acceptance. The worker might be missing an acknowledgement the provider sent.

</details>

<details>
<summary>Hint for your walkthrough</summary>

Tell the story twice. Look first through the coordinator's browser and then through the worker's log. Mark where each participant lacks evidence.

</details>

<details>
<summary>Check your reasoning after trying</summary>

With the timings above, the coordinator can look up the record in B while the browser in A is still waiting for a number. After a timeout, the provider may have rejected or missed the call, or it may have accepted it and lost the acknowledgement. A reliable status query could distinguish those cases if the provider offers one. For the one-minute check, use the time the dispatch task entered the queue and its current status. The monitoring can run independently of the browser reply.

</details>

## Lab

### Materials for the decision

Copy the editable template. Add your C1 and C2 views and one ADR. Predict the five outcomes before you run them. Start with an empty spreadsheet model and carry its state from one case to the next. For each row, capture the input, observation, and requirement from R1–R4. [Portfolio template](../artifacts/portfolio-template.en.md) · [Workshop requirements](../workshop-case.en.md)

### Five cases

| Case | Action | What to observe |
| --- | --- | --- |
| F1 | `staff-a` submits `A-17` with key `K-7`. The coordinator opens a fresh lookup | The number and the existence of a readable record |
| F2 | Repeat F1 with the same description | The number and the counts of records and dispatch jobs |
| F3 | Keep the employee, key, and description, and replace the equipment with `A-18` | The conflict result and the contents of the previous record |
| F4 | Simulate an explicit provider rejection and look up the number again | The request and dispatch job states separately |
| F5 | Simulate recovery and acknowledged acceptance | The outbound fields and change in dispatch state |

### Compare the two boundaries

To compare A and B, replay the F4 condition in independent copies with the same delays. Record when a browser receives the number and when a coordinator can find the card. To explore a lost acknowledgement, return to the state before F5 and run it as a separate branch. The spreadsheet replay exercises the model rules. A latency claim about a running system requires a different experiment.

<details>
<summary>Hint for getting started</summary>

Start with an empty store. Track requests, operation keys scoped to the employee, and dispatch jobs. Carry the state forward through F1–F5. Keep the synthetic description identical on repeat submissions.

</details>

<details>
<summary>Hint 2</summary>

For the claim “a provider outage leaves the card readable,” attach both the fresh lookup in F4 and the separate job state. The equipment code and description stay in the workshop system.

</details>

<details>
<summary>Compare after your own attempt</summary>

[Completed ADR and model log](../artifacts/portfolio-example.en.md)

</details>

### Transfer

The scheduling system saved booking `B-11` for Teacher A, for room 204 from 10:00 to 11:00 with key `K-7`. The browser missed the response, so A sends the same request again. Teacher B independently requests room 204 from 10:30 to 11:30, also with key `K-7`. Predict the outcome for each request. What if B makes a new request with key `K-8` from 11:00 to noon? In this model a booking releases the room at its end time.

<details>
<summary>Check the transfer after trying</summary>

For A's exact repeat, look up the booking under `A + K-7`, compare the inputs, and return `B-11`. B's `K-7` is independent and is rejected because the times overlap. With a new key for 11:00, there is no overlap with `B-11`, so that request can receive a new number. Confirm the booking once the scheduling system commits it. The calendar can separately acknowledge the notification.

</details>
