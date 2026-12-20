# Dispatch failure and signals for operators

**Outcome.** Distinguish explicit rejection before acceptance from an uncertain outcome, bound retries and choose a signal for the operator. Start with [trust boundaries](trust-boundaries.en.md) and [case I7](../artifacts/interface-lab-example.en.md).

## Preserve the main workflow during partial failure

The coordinator can read a saved request during a provider outage. Dispatch stays `PENDING`. In this scenario an explicit rejection before acceptance carries no duplicate effect from that attempt. The lab clock allows attempts at minutes 0, 5 and 15. After the last rejection, the job stays pending and automatic retry stops.

After a lost acknowledgement, the provider may have already accepted the message. Retrying before reconciliation can produce a second notification. This design hands the job to an operator immediately. Receiving an acknowledgement sets dispatch to `ACCEPTED`. The repair keeps its own state under every outcome.

A **timeout** limits how long the sender waits. When it expires locally, we know the acknowledgement did not arrive in time. To move from `PENDING` to `ACCEPTED`, the operator verifies acknowledgement for that same dispatch. In Q6 a confirmed receipt completes the job without a new attempt. Compare registration. Under [R2](integration-retries.en.md), replaying the same registration with the same key returns the original number. A retry guarantee for one interaction applies within that interaction's contract.

```mermaid
flowchart TD
    accTitle: Decision after a dispatch attempt
    accDescr: An acknowledgement completes the job. An uncertain outcome requires reconciliation. Explicit rejection allows another scheduled attempt within the limit.
    A["Request and job committed"] --> B["Dispatch attempt"]
    B -->|"acknowledgement received"| C["Dispatch ACCEPTED"]
    B -->|"outcome uncertain"| D["PENDING and reconcile"]
    B -->|"explicit rejection before acceptance"| E{"Attempts remaining?"}
    E -->|"yes"| F["Wait until the next scheduled time"]
    F --> B
    E -->|"no"| G["PENDING, retry limit reached"]
```

An uncertain dispatch may have to wait for an operator. If the provider offers a verifiable deduplication agreement, reconsider the decision and test retries after a lost acknowledgement. The lab uses a fixed schedule. For a real service, consider load, latency budget and the risk of many jobs retrying at once.

## Reconstruct two histories from the same observation

The operator sees one outbound attempt, an expired wait and a PENDING job. In one model scenario the request never reached the provider. In the other the provider accepted it and the acknowledgement was lost. The sender's log looks the same. Zero acceptances in the first scenario and one in the second are known only to an observer with both sides of the exercise.

| What the operator knows | What remains unknown | Action |
| --- | --- | --- |
| One attempt timed out without acknowledgement | Whether the request arrived, whether it was accepted, whether it was read | Keep PENDING, stop automatic retries and pass the job for reconciliation |
| Reconciliation matched evidence of acceptance to this dispatch | Whether the recipient read the notification | Set ACCEPTED and keep the attempt count at one |
| The reconciliation evidence is insufficient | Whether acceptance took place | Keep PENDING and record the uncertainty |

Q6 supplies the reconciliation result in the exercise. The diagram represents the flow of evidence. The model has no provider API and makes no external network calls. If the job is sent again without reconciliation in the second scenario, it may be accepted twice. That is the I7 observation. Q6 tests a separate policy that stops automatic retries after uncertainty.

## Trace a lost acknowledgement

```mermaid
sequenceDiagram
    accTitle: Q6 · Reconciliation without another attempt
    accDescr: The dispatcher passes the pending job to the operator. The exercise supplies confirmation, and the dispatcher closes the job.
    participant W as Dispatch worker
    participant P as Provider
    participant O as Operator
    W->>P: Send the request number
    Note over P: Message accepted
    Note over W,P: Acknowledgement missed the deadline
    W-->>O: PENDING, reconcile the outcome
    Note over O: The exercise confirms acceptance
    O-->>W: Complete the job without sending again
```

## Distinguish the signals

| Signal | Question it helps answer |
| --- | --- |
| Metric for the successful readback share from R8 | How many eligible attempts completed on time? |
| Age of the oldest `PENDING` job | How long has dispatch been unresolved? |
| Log event `request.read / denied` | Did the access check reject this read? |
| Registration and readback trace | Where did one journey spend its time? |

The example trace runs from registration start through joint commit, number issuance and readback. A separate clock starts when the job commits and supplies queue age. Correlate the observations using a lab run identifier. Keep record fields outside the diagnostic log.

```mermaid
flowchart TB
    accTitle: Reading a request and waiting for dispatch
    accDescr: The trace, R8 indicator and log describe registration and readback. A separate clock measures PENDING age.
    A["Registration and readback"] -->|"step durations"| T["Journey trace"]
    A -->|"good and eligible attempts"| M["R8 indicator"]
    A -->|"read event and outcome"| L["Diagnostic log"]
    W["Dispatch queue"] -->|"age of PENDING work"| O["Operator signal"]
```

Alert the operator when unresolved dispatch reaches 20 minutes. A known absence of pending jobs means the queue is empty. Missing queue observations mean the threshold cannot be evaluated. The operator first checks provider acknowledgement and the attempt count. The full request description is unnecessary for that check.

## Read the model clock

Minute 0 is when the request and job commit. Each explicit rejection before acceptance leaves the job PENDING. Later times are measured from commit, so the gaps are five and ten minutes. If the third attempt is rejected, the job already needs review at minute 19, but the age threshold has not been reached. The alert fires at minute 20, and there is no fourth attempt.

| Job age, min | What Q5 shows after three explicit rejections |
| --- | --- |
| 0 | First attempt is rejected, PENDING |
| 5 | Second attempt is rejected, PENDING |
| 15 | Third attempt is rejected, retry limit reached |
| 19 | Age alert is off |
| 20 | Age alert is on, no new attempts |

Consider a faulty implementation that resets the age clock on every attempt. At minute 20 it would report only five minutes of waiting. Measure age from commit to the current model time instead. Before computing it, distinguish an empty queue from missing monitoring data.

## Self-check

1. Should dispatch automatically retry after the first acknowledgement is lost?
2. If registration and readback take 100 ms in total but dispatch has waited 20 minutes, which two observations belong in the exercise?
3. What helps distinguish slow readback from a long provider wait?

<details>
<summary>Recall the model</summary>

Separate the request record and dispatch. For each observation, identify the part of the system, the clock and the threshold.

</details>

<details>
<summary>Hint 2 · Start with what you observed</summary>

Compare a lost acknowledgement with a known rejection before acceptance. What fact would you need before resuming automatic retries?

</details>

<details>
<summary>Compare after your attempt</summary>

Reconcile the outcome after a lost acknowledgement. Registration and readback provide one good attempt, and dispatch age reaches the operator threshold. Look at the readback trace for individual step times. Use queue age and attempt outcomes to investigate dispatch separately.

</details>

## Lab

### Assignment and inputs

Use the [template](../artifacts/quality-lab-template.en.md). Predict Q1–Q6 and verify them using a table or the local model. In Q5 record job age separately from whether automatic retries have stopped. Compare with the worked log after your own run.

### What to prepare

A Q1–Q6 log, a short rule for the operator, and two transfer rows for bookings. Record request state, dispatch outcome, job age, and delivery evidence separately.

### How to verify

The log makes clear which event requires reconciliation before any resend and which threshold triggers an alert. The model durations and results are marked as exercise observations.

<details>
<summary>First-step hint</summary>

Begin with three columns for eligibility, successful readback and time. Keep attempt outcome, the model clock and request state separate in dispatch cases.

</details>

<details>
<summary>Hint 2</summary>

Compare two log rows with the same age but different certainty about delivery. Choose the safe next action for each.

</details>

<details>
<summary>Worked example after your attempt</summary>

Read the [completed log and ADR-004](../artifacts/quality-lab-example.en.md). From the repository root, run `node --test courses/is-architecture/artifacts/workshop-m5-model.mjs`. The exercise supplies the observations. The model evaluates the rules against them without measuring a live service.

</details>

Transfer the idea to room booking. Identify which timetable functions stay available during an email outage and how the operator can see that a pending job is old.

For your report, record the outcome and next action after three explicit rejections and, separately, after the first timeout. For each, give the timetable observation, the attempt count, the evidence of acceptance and whether the age alert is due. If queue data is unavailable, record that explicitly.

<details>
<summary>Compare the transfer after your attempt</summary>

The saved booking remains in the timetable in both cases. Three explicit rejections exhaust the retry limit, and the pending job reaches the age threshold at minute 20. The first timeout goes straight to reconciliation with the number of acceptances unknown. If reconciliation confirms acceptance, close the job with one attempt. Missing monitoring data does not establish that the queue is empty.

</details>

[Back to the course outline](../README.md)
