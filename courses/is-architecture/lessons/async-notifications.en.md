# How to handle an integration failure

**Outcome.** Separate issuing a request number from sending a notification, trace states after a failure and check which data cross the boundary. Bring [retry handling](integration-retries.en.md) and [ADR-001](../artifacts/portfolio-example.en.md).

## Decide when to wait and when to hand off work

A **synchronous exchange** returns a result within the caller's operation. Here the client needs the registration result after commitment so it can display the number. **Asynchronous work** continues after a separate saved intent. It suits dispatch because R3 lets a user continue with a number even if the provider is unavailable.

The API records a request and job in one transaction. This is the idea behind a **transactional outbox**: save the intent to send together with the data change, then let a separate worker process saved intent. Having a job proves no acceptance by the provider. The job stays pending after a rejection or uncertain outcome.

```mermaid
sequenceDiagram
    participant A as Request operations
    participant S as Store
    participant W as Dispatcher
    participant P as Provider
    A->>S: Save request and job together
    S-->>A: R-101 committed
    W->>S: Read the pending job
    W->>P: Pass only request number R-101
    alt Provider unavailable
        P-->>W: Failure
        Note over S,W: Keep PENDING
    else Acknowledgement obtained
        P-->>W: Acceptance acknowledged
        W->>S: Record ACCEPTED
    end
```

## Observe both sides of the boundary

| Moment | What the workshop knows | What the provider may know |
| --- | --- | --- |
| Request and job committed | Number issued and job pending | The provider may not have been called |
| Call rejected before acceptance | The job stays pending | There was no acceptance in this scenario |
| Provider accepted and the acknowledgement was lost | The job still appears pending | A message may already have been accepted |
| Acceptance acknowledgement obtained | The job can be marked accepted | Acceptance provides no evidence of someone reading the email |

Sending again after an uncertain outcome can cause another acceptance without an agreement on duplicate handling. Registration idempotency protects the workshop's own request and job only. A stronger guarantee needs a verifiable arrangement with the recipient, such as a stable message identity and agreed duplicate handling. When that contract changes, review what may cross the boundary. Here the dispatcher constructs a fresh object `{"requestNumber":"R-101"}`. Sending a record “minus a few fields” risks including new fields when the record changes.

## Check your understanding

1. Why can the API return 201 when the provider is unavailable?
2. The provider records two acceptances while the workshop holds one job. How could that happen?
3. How can the log demonstrate R4 without printing the whole request?

<details>
<summary>Reasoning hint</summary>

Write down commitment, the attempt, provider acceptance and receipt of an acknowledgement separately. Identify which side can observe each event and which fields cross the boundary.

</details>

<details>
<summary>Compare after an attempt</summary>

Commitment includes a request and job, so the number is available before dispatch. The first acceptance may have lost its acknowledgement, and a second attempt may receive one. Count jobs at the workshop and acceptances at the provider separately. For R4 show the allowed shape, check the exact outgoing keys and verify the number.

</details>

## Independent lab

Start with the [blank observation log](../artifacts/interface-lab-template.en.md). Predict I1–I8 and follow the events on paper or run the local model as described there. The lost acknowledgement requires two observations: job state and acceptance in the simulated provider. Save your notes before comparing.

<details>
<summary>Worked example after an attempt</summary>

Open the [worked log and explanations](../artifacts/interface-lab-example.en.md). Compare statuses, record counts, message shape and evidence on each side of the boundary.

</details>

## Transfer

A classroom booking service notifies an instructor after a save. Decide what confirms the booking, who gets the notification and how the log shows a lost acknowledgement. Give one condition under which retry behavior would need an agreement with the recipient.

## Sources

- AWS Prescriptive Guidance. Compare joint persistence, the rule about rollback and the possibility of duplicate delivery. [Transactional outbox pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html)

[Back to the course outline](../README.md)
