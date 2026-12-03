# Agree on a requirement and verify it

**Outcome.** Link a stakeholder statement to a requirement and an acceptance criterion. Specify a testable scenario, run it on paper and distinguish the observation from your prediction. Start with your [requirement notes](requirement-clarification.en.md).

## Move from a criterion to an observable result

You read a report that says “R3 checked, all working.” The report leaves out the type of disruption, the record that was retrieved and what the tester saw. Review it as you would a repair outcome. You need a starting state, an action and an observation another person can reproduce.

An **acceptance criterion** states the condition under which a requirement can be considered satisfied in a scenario. Split it into three parts. “Given” describes the state before the action. “When” names the action or event. “Then” specifies the expected result for an observer. After the run, record the expectation and observation separately.

**Requirements traceability** connects the original statement, rule, scenario and evidence. A changed customer request can then be traced to affected entries. For example, a new timing target is related to U1 and Q1. A lookup after refreshing checks R1. Measuring the timing target requires a separate agreement and its own scenario.

## Work through one scenario with a reviewer

Given: request `R-101` is saved, delivery is pending and the provider is unavailable. When: the dispatcher attempts delivery and the coordinator looks up the number. Then: the coordinator opens the same record and delivery remains pending. The starting state matters. A request that has yet to be saved is outside this R3 scenario.

| Link in the chain | Working entry |
| --- | --- |
| Source U3 | The workshop keeps operating when the provider is temporarily unavailable. |
| Rule R3 | A saved request remains available. Delivery waits for acceptance acknowledgement. |
| Scenario V3 | Create the starting records, model unavailability, attempt dispatch and look up `R-101`. Receive an acknowledgement after recovery. |
| Observation | The paper model returns the record during the outage. Delivery changes from `PENDING` to `ACCEPTED` after acknowledgement. |
| Question Q2 | The acceptable waiting time and retry conditions still need agreement. |

```mermaid
flowchart TD
    accTitle: From the U3 statement to a V3 observation
    accDescr: The dispatcher statement leads to R3, scenario V3 and its observation log. Waiting time remains open in Q2.
    A[U3 · Dispatcher statement] --> B[R3 · Testable rule]
    B --> C[V3 · Inputs and action]
    C --> D[V3 observation]
    A --> E[Q2 · Waiting and retries]
```

## Find weak evidence and improve it

The entry “The provider returned `ACCEPTED`, so every requirement is satisfied” describes just one event. It gives you neither the starting records nor the evidence for lookup after refreshing or the list of transmitted fields. R1 needs its lookup scenario. R4 needs the list of fields received. Add each observation and its ID to the log.

A **prediction** is written before checking. An **observation** records what happened in a particular run. A **conclusion** explains which part of the requirement the observation supports and where uncertainty remains. A paper run checks the consistency of the rules and helps identify data needed for a real test. Milliseconds require a timing measurement in the agreed environment.

Role-play a disagreement. The reviewer asks whether `ACCEPTED` proves a person read the message. Show who gave the acknowledgement and which outcome it records. If reading matters to the customer, open a new question about the event to confirm and the way to verify it.

## Self-check

1. Write Given, When and Then for V1. State what the coordinator can observe after refreshing.
2. Identify which delivery claim `ACCEPTED` supports and propose an observation for R4.
3. The customer asks for a limit on the time to show a number. Name the existing open question and explain what separate scenario is needed after agreement.

<details>
<summary>Review the concept</summary>

Start with one requirement and one observer. Record what exists before the action and what change the observer can see afterwards.

</details>

<details>
<summary>Hint for the exercise</summary>

Check who acknowledges each event. Each log entry needs a clear source for the observation.

</details>

<details>
<summary>Compare after your attempt</summary>

In V1, a saved request receives a number. The coordinator refreshes and opens the record with the same number and equipment. `ACCEPTED` shows that the provider acknowledged acceptance. R4 needs the exact fields from the message received. Q1 stays open until the measurement boundaries, conditions and limit are agreed. A timing run then follows the agreed method.

</details>

## Lab

### Assignment and inputs

Open the [workshop statements and lab inputs](../workshop-case.en.md), then take the [editable agreement sheet](../artifacts/portfolio-template.en.md). Role-play the interviews or complete the worksheet individually. Use `staff-a`, `staff-b`, `K-7`, `A-17` and `A-18` as specified in V1–V4. Use a paper or spreadsheet model and carry its state through related operations.

### What to prepare

Prepare a four-stakeholder map, a table for R1–R4, open questions Q1 and Q2, and a V1–V4 matrix. Each row contains the input, action, prediction, observation from your run and requirement ID. Show the exact replay, conflict and independent reuse by another account as separate V2 subcases.

### How to verify

Give the sheet to another learner. They reproduce lookup after refreshing, three replay outcomes, an outage and recovery, and the message field check. Starting states and evidence are clear in every case. The target time for displaying the number and the retry policy remain open. Handle uncertain acknowledgement in the independent transfer exercise.

<details>
<summary>Hint 1</summary>

Start with a single row. Link the stakeholder statement to a rule and name the outcome the reviewer should observe after the event.

</details>

<details>
<summary>Hint 2</summary>

For V2, compare the account, key, equipment code and description at each substep. For V3, put the observations from the request record and delivery log in separate fields.

</details>

<details>
<summary>Worked example after your attempt</summary>

[Completed agreement sheet and V1–V4 log](../artifacts/portfolio-example.en.md).

</details>

Transfer the method to a case in which the provider accepted the message but the acknowledgement was lost. Record what the workshop can observe and what evidence it needs from the provider. Write the question to resolve before deciding on another dispatch attempt.

<details>
<summary>Compare the transfer after your attempt</summary>

The workshop sees that an acknowledgement did not arrive. The provider can reconcile the incoming message with its own acceptance record. Agree on which evidence establishes dispatch outcome and who can decide to retry while evidence is still missing.

</details>
