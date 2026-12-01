# How to handle an integration failure

A workshop employee submits a repair request and receives number `R-101`. The notification is late. The coordinator needs to know whether work can start. The duty engineer needs to decide what to do with the pending dispatch. They are looking at the same request, but each needs to verify a different outcome.

**Outcome.** You will explain when to issue a number, distinguish two failures that look the same from the workshop, and justify the next action. Before starting, recall why a client reuses the same key when it retries registration. See the [project brief](../workshop-interface-case.en.md), the [lesson on retries](integration-retries.en.md) and [ADR-001](../artifacts/portfolio-example.en.md).

## Which results are needed, and when

Registration is **synchronous** from the client's perspective. Within the current call, the client waits for the save result before showing the number. Background dispatch is **asynchronous**. A separate process handles it after the request is saved. If the client response waited for the external provider, a provider outage would also hold up the coordinator's work. R3 lets the coordinator begin work with the saved number while dispatch is still pending.

Consider two separate actions: save the request and record the intent to send a notification. The service could stop between them. If it saves only the request, the record is available, but the dispatcher has no job to pick up. Saving the request and job in one **transaction** means that both records are committed together or neither is. This way of recording the intent to send is called a **transactional outbox**. The joint save does not call the external provider.

```mermaid
flowchart TB
    accTitle: Request and job are committed together
    accDescr: After commitment, the client gets the number and the dispatcher picks up the job later. A rollback leaves neither record.
    REQ["New request"]
    SAVE["One transaction"]
    ROWS["Commit<br/>Two records"]
    OUT["201 and number<br/>PENDING job"]
    CANCEL["Rollback<br/>0 records"]
    REQ --> SAVE
    SAVE --> ROWS
    SAVE -.-> CANCEL
    ROWS --> OUT
```

**Joint save at the workshop.** A `201` response reports that the request was created after commitment. The dispatcher can pick up the saved job regardless of whether the client received that response. After a rollback, there is nothing for the dispatcher to send. Case I5 checks this outcome.

An **acknowledgement** is the provider's response confirming acceptance, which the dispatcher can associate with a particular attempt. In the model, `PENDING` means the dispatcher has yet to receive that response. `ACCEPTED` means the dispatcher received it. A person reading the notification is a separate event.

## Scenario A · The provider never receives the request

At the start of I6, the coordinator can already find request `R-101`, and it has one `PENDING` job. The dispatcher builds the payload and starts the first attempt. In this simulated failure, the provider becomes unavailable before the request reaches it. The model's log allows us to verify one dispatch attempt and zero provider acceptances separately.

```mermaid
flowchart TB
    accTitle: I6, failure before acceptance
    accDescr: The dispatcher makes an attempt for R-101. The request never reaches the provider. With no acknowledgement, the job stays PENDING.
    JOB["Job R-101 · PENDING"]
    SEND["Dispatcher makes an attempt"]
    STOP["Request never arrives"]
    RESULT["No acknowledgement · PENDING"]
    JOB --> SEND
    SEND --> STOP
    STOP --> RESULT
```

**Failure before acceptance.** The duty engineer can see that the dispatcher tried. Zero acceptances are known because the check can observe both sides of the simulation. A timeout at the dispatcher alone is insufficient evidence for that conclusion.

Once the provider recovers, the dispatcher can make another attempt with the same job. If the provider acknowledges it, the model will show one acceptance and the job will move to `ACCEPTED`. There is no need to register the request again. The coordinator continues working with `R-101`.

## Scenario B · The provider accepts the request and the acknowledgement is lost

I7 starts with the same request, job and first attempt. This time the provider accepts the message carrying the number `R-101`, but its reply never reaches the dispatcher. From the workshop's perspective there is still no acknowledgement. The job stays `PENDING`.

```mermaid
flowchart TB
    accTitle: I7, acknowledgement lost after acceptance
    accDescr: The provider accepts the request for R-101. The acknowledgement is lost on the way back. The job stays PENDING.
    JOB["Job R-101 · PENDING"]
    SEND["Dispatcher makes an attempt"]
    PROVIDER["Provider accepts R-101"]
    LOST["Acknowledgement is lost"]
    RESULT["No acknowledgement · PENDING"]
    JOB --> SEND
    SEND --> PROVIDER
    PROVIDER -.-> LOST
    LOST --> RESULT
```

**Lost reply.** The model already shows one acceptance, even though the workshop record looks the same as in scenario A. After a second attempt that receives an acknowledgement, the acceptance count rises to two. The workshop still has one request and one job, now marked `ACCEPTED`. The dispatcher skips that job on its next run.

Immediately after a timeout, keep `PENDING` and record “no acknowledgement received.” In the lab, run the one specified retry and compare outcomes. In a real integration, retry policy depends on the cost of a missed notification and that of a duplicate. This contract offers no provider status lookup or duplicate detection. A single-acceptance guarantee requires a separate, verifiable agreement with the provider about how it recognizes another attempt for the same message. In [scenario Q6](reliability-observability.en.md), we will examine when to pause automatic retries for reconciliation.

| What to compare after the first attempt | A · Request never arrived | B · Reply was lost |
| --- | --- | --- |
| Workshop observation | One attempt, no acknowledgement | One attempt, no acknowledgement |
| Workshop state | Request exists, job is `PENDING` | Request exists, job is `PENDING` |
| Provider acceptances in the exercise | 0 | 1 |
| Acceptances after an acknowledged second attempt | 1 | 2 |
| Inference from the workshop log alone | Acceptance count is unknown | Acceptance count is unknown |

## Where the guarantees stop

Compare the two boundaries using the [API and payload specification](../artifacts/workshop-interface.openapi.json). At the first, the same employee retries registration with the same key and field values. An exact retry after commitment returns the existing number with status `200` and creates no additional job. At the second, the dispatcher retries a message for the existing job. The registration agreement does not extend to the external provider.

R4 allows the dispatcher to send one field. The dispatcher builds a fresh object `{"requestNumber":"R-101"}`. The equipment code, fault description, role and registration key remain within the service. The request record can gain a new field while the outgoing object retains the same shape. In the lab, checking the exact set of outgoing keys and matching the number verifies the payload shape without logging the full request.

**Diagnose a mistake.** After a timeout, a student records “zero provider acceptances” and changes `PENDING` to `ACCEPTED` after the next attempt even if no reply arrives. The first claim exceeds the available evidence. The second hides unfinished dispatch work. Record what the dispatcher actually sees, then use an acknowledgement as the basis for switching to `ACCEPTED`.

## Check your understanding

1. After `201`, the coordinator refreshes the page while the provider is unavailable. Do you expect to find `R-101`? Name an observation that would test your prediction.
2. The duty engineer sees one attempt, `PENDING`, and no reply. Reconstruct two possible histories. In each, predict the acceptance count after an acknowledged second attempt.
3. After losing the registration response, the client retries the original request. Separately, the dispatcher retries a notification. For which retry does the contract guarantee no second record at the workshop? What would guarantee one acceptance by the provider?
4. Suggest a check for R4 after a new note field is added to the request. Name the allowed payload keys and what you would compare.

<details>
<summary>Hint 1 · Separate the observations</summary>

For each step, note who sees it: the client, the store, the dispatcher, or the provider. Distinguish an attempt, an acceptance, and receipt of the reply.

</details>

<details>
<summary>Hint 2 · Fill in the first row</summary>

Before dispatch, the store holds one request and one job. Begin the uncertain branch with “acceptances unknown.” Then fill in the two histories that fit that observation and add one acceptance for the successful second attempt.

</details>

<details>
<summary>Compare after an attempt</summary>

The coordinator searches for `R-101` and gets the saved record with `200` through the read client. After the first attempt, the exercise can have 0 or 1 provider acceptance. The acknowledged second attempt brings those counts to 1 and 2 respectively. An exact registration retry with the same employee, key and values preserves one request and one job. To guarantee one provider acceptance, the provider needs to recognize repeated messages under an agreed contract. For R4, compare the set of keys to the single allowed `requestNumber` key and check that its value is `R-101`.

</details>

## Independent lab

### Assignment and inputs

1. Copy the [blank observation log](../artifacts/interface-lab-template.en.md). First predict results for I1–I8, including response codes, counts of requests and jobs, and provider acceptances.
2. For I5, I6 and I7, record the initial state, the action and what each side can observe. In I7, predict the outcome of each dispatch cycle before running it. Include the cycle after `ACCEPTED`.
3. Follow the cases on paper or run the local Node.js model from the instructions. This is a sequential exercise with fictional in-memory data. It uses no real network, provider, or database. Save your notes and explain at least one difference between your prediction and the result, or why they matched.

**Completion criterion.** Your log explains why the request remains readable during a provider outage, how you know the acceptance count, when `ACCEPTED` is justified, and which field crosses the boundary. For I5, also show that there is nothing to dispatch before a successful save.

### What to prepare

An I1–I8 log and a diagram of one delivery cycle showing the request commit. On paper, identify the observations supplied by the exercise. If you run the model, include the command and output for one case.

### How to verify

Compare I5 and I7 using two columns: whether the request exists and whether provider acceptance is known. The log shows why those answers cannot be reduced to a single status.

<details>
<summary>Hint 1</summary>

Split the sheet into three areas: user-visible result, request storage, and provider observations. Place the records for one cycle in the appropriate areas.

</details>

<details>
<summary>Hint 2</summary>

Mark the point in I7 where the response is lost. After it, distinguish known state from the fact that still needs confirmation.

</details>

<details>
<summary>Worked example after an attempt</summary>

Open the [worked log and explanations](../artifacts/interface-lab-example.en.md) to compare each saved prediction, observation and conclusion. For I7, use both the job state and the simulated provider's records to support your conclusion.

</details>

### Transfer · Classroom booking

An instructor books a classroom. An external calendar receives a notification after the booking is saved. The duty engineer sees a timeout and does not know whether the calendar accepted the message. State what confirms the booking, how pending dispatch is recorded, and the minimum field the calendar can receive. Show two possible outcomes and one additional contract condition that would make a repeat safe. Explain how cancelling a booking differs from a notification failing to arrive.

<details>
<summary>Transfer hint</summary>

Name the system that decides whether the classroom is occupied. Separate the booking state, the calendar dispatch state, and any observation of acceptance on the external side.

</details>

<details>
<summary>Transfer example after an attempt</summary>

The booking service issues a number after committing the booking and the dispatch job. The calendar receives only the agreed booking identifier. No acknowledgement leaves dispatch pending and does not in itself cancel the booking or release the classroom. If the calendar contract uses that identifier to recognize a repeated message, a repeat with the same identity can return the previous outcome. Without such an agreement, one booking may result in two acceptances.

</details>

### Sources

- AWS Prescriptive Guidance. The *Issues and considerations* section discusses how rollback affects dispatch and why duplicate delivery is possible. [Transactional outbox pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html)

[Back to the course outline](../README.md)
