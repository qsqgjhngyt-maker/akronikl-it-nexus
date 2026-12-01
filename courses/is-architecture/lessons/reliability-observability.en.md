# Dispatch failure and signals for operators

**Outcome.** Distinguish explicit rejection before acceptance from an uncertain outcome, bound retries and choose a signal for the operator. Start with [trust boundaries](trust-boundaries.en.md) and [case I7](../artifacts/interface-lab-example.en.md).

## Preserve the main workflow during partial failure

The coordinator can read a saved request during a provider outage. Dispatch stays `PENDING`. In this scenario an explicit rejection before acceptance carries no duplicate effect from that attempt. The lab clock allows attempts at minutes 0, 5 and 15. After the last rejection, the job stays pending and automatic retry stops.

After a lost acknowledgement, the provider may have already accepted the message. Retrying before reconciliation can produce a second notification. This design hands the job to an operator immediately. Receiving an acknowledgement sets dispatch to `ACCEPTED`. The repair keeps its own state under every outcome.

A **timeout** limits how long the sender waits. When it expires locally, we know the acknowledgement did not arrive in time. To move from `PENDING` to `ACCEPTED`, the operator verifies acknowledgement for that same dispatch. In Q6 a confirmed receipt completes the job without a new attempt. Compare registration. Under [R2](integration-retries.en.md), replaying the same registration with the same key returns the original number. A retry guarantee for one interaction applies within that interaction's contract.

```mermaid
flowchart TD
    A["Request and job committed"] --> B["Dispatch attempt"]
    B -->|"acknowledgement received"| C["Dispatch ACCEPTED"]
    B -->|"outcome uncertain"| D["PENDING and reconcile"]
    B -->|"explicit rejection before acceptance"| E{"Attempts remaining?"}
    E -->|"yes"| F["Wait until the next scheduled time"]
    F --> B
    E -->|"no"| G["PENDING, retry limit reached"]
```

An uncertain dispatch may have to wait for an operator. If the provider offers a verifiable deduplication agreement, reconsider the decision and test retries after a lost acknowledgement. The lab uses a fixed schedule. For a real service, consider load, latency budget and the risk of many jobs retrying at once.

## Trace a lost acknowledgement

```mermaid
sequenceDiagram
    participant W as Dispatch worker
    participant P as Provider
    participant O as Operator
    W->>P: Send the request number
    Note over P: Message accepted
    Note over W,P: Acknowledgement missed the deadline
    W-->>O: PENDING, reconcile the outcome
    O->>P: Check the result of this dispatch
    P-->>O: Acceptance confirmed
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
flowchart LR
    A["Registration and readback"] -->|"step durations"| T["Journey trace"]
    A -->|"good and eligible attempts"| M["R8 indicator"]
    A -->|"read event and outcome"| L["Diagnostic log"]
    W["Dispatch queue"] -->|"age of PENDING work"| O["Operator signal"]
```

Alert the operator when unresolved dispatch reaches 20 minutes. A known absence of pending jobs means the queue is empty. Missing queue observations mean the threshold cannot be evaluated. The operator first checks provider acknowledgement and the attempt count. The full request description is unnecessary for that check.

## Self-check

1. Should dispatch automatically retry after the first acknowledgement is lost?
2. If registration and readback take 100 ms in total but dispatch has waited 20 minutes, which two observations belong in the exercise?
3. What helps distinguish slow readback from a long provider wait?

<details>
<summary>Recall the model</summary>

Separate the request record and dispatch. For each observation, identify the part of the system, the clock and the threshold.

</details>

<details>
<summary>Compare after your attempt</summary>

Reconcile the outcome after a lost acknowledgement. Registration and readback provide one good attempt, and dispatch age reaches the operator threshold. Look at the readback trace for individual step times. Use queue age and attempt outcomes to investigate dispatch separately.

</details>

## Lab

Use the [template](../artifacts/quality-lab-template.en.md). Predict Q1–Q6 and verify them using a table or the local model. In Q5 record job age separately from whether automatic retries have stopped. Compare with the worked log after your own run.

<details>
<summary>First-step hint</summary>

Begin with three columns for eligibility, successful readback and time. Keep attempt outcome, the model clock and request state separate in dispatch cases.

</details>

<details>
<summary>Worked example after your attempt</summary>

Read the [completed log and ADR-004](../artifacts/quality-lab-example.en.md). From the repository root, run `node --test courses/is-architecture/artifacts/workshop-m5-model.mjs`. The exercise supplies the observations. The model evaluates the rules against them without measuring a live service.

</details>

Transfer the idea to room booking. Identify which timetable functions stay available during an email outage and how the operator can see that a pending job is old. [Back to the course outline](../README.md)
