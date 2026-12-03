# Write a requirements specification

**Outcome.** Turn the agreed technical assignment into a software requirements specification. Detect ambiguity, gaps and conflicting wording. For each entry, prepare an input, observable outcome and link to a check. Use your [draft technical assignment](technical-assignment.en.md) and the [Module 3 inputs](../workshop-specification-case.en.md).

## Specify the behaviour that will be checked

The workshop assignment promises to save the request, issue a number and support lookup during a provider outage. The developer has to decide what a replay returns. The reviewer needs the employee, key, equipment code and description as inputs. If one document accounts for the entire replay while another compares only the equipment, two readers will build different processes.

An **SRS** is a software requirements specification. It describes observable software behaviour, data, business rules, external interfaces, constraints and quality requirements. The technical assignment defines scope, deliverables and overall acceptance. The SRS clarifies the conditions, inputs, responses and verification of each requirement. A small project can cover both purposes in agreed sections of one document. This case uses separate documents to practise aligning both views through one requirements register.

| What to specify | Workshop SRS example | How to check the source relationship |
| --- | --- | --- |
| Functional behaviour | Under R1 a saved request receives a number, and the coordinator can find the record by that number. | UC-01 describes registration. UC-02 describes lookup. AC-01 and S1 trace both observations. |
| Business rule | R2 compares the employee–key pair, equipment code and description. | Separate S2a, S2b and S3 in AC-02. A change to the description alone takes the same conflict branch. |
| Data and external exchange | The request retains equipment code and description. R4 sends `requestNumber` as the only request field to the provider. | Compare the data-flow boundary with the actual field list in S5 for AC-04. |
| Quality, constraints and open conditions | R3 covers behaviour when the provider is down. Timing conditions for issuance and waiting remain open in Q1–Q2. | AC-03 and S4 verify record availability and acknowledgement. Q1–Q2 require agreement and separate checks. |

Define important terms in a glossary. “Saved request” means the coordinator can retrieve its record. `ACCEPTED` refers to a dispatch acknowledged by the provider. Reading by a recipient would call for separate verification. These terms occur in the diagram, log and scenario, so use the same wording throughout.

## Turn one entry into verifiable branches

Take R2 and state the precondition. The model holds `R-101` from `staff-a` with `K-7`, `A-17` and the description “Unusual noise”. Then describe the input, response and observation. When a branch of the existing requirement can be clarified and linked to a scenario, keep its requirement ID.

| Input variation | Required response | Observation for verification |
| --- | --- | --- |
| `staff-a` and `K-7`, same code and description | Return the old number. | The response gives `R-101`. There is one original record. |
| `staff-a` and `K-7`, code `A-18` or changed description | Report an explicit conflict. | Original request `R-101` is retained and no new record appears. |
| `staff-b` and `K-7`, input for a second request | Process it independently of the first employee's key. | On a successful save, the second request gets its own number, for example `R-102`. |

A requirement describes the outcome the reviewer observes. A constraint gives a mandatory condition, such as the boundary on transmitted fields. The selection of a table, algorithm or storage method belongs to design. If a method is agreed as a constraint, state its source. In this exercise, replay compares exact values of equipment code and description as defined in the case.

```mermaid
flowchart TD
    accTitle: From an assignment entry to a specification check
    accDescr: Trace the source to the starting context, inputs and observable response. Link the acceptance criterion and scenario, then compare expectation with observation.
    A[Assignment entry and requirement ID] --> B[Context and input]
    B --> C[Behaviour and observation]
    C --> D[Criterion and scenario]
    D --> E[Verification result]
```

## Diagnose defects before agreement

Consider “The request is completed successfully after notification”. “Completed” is ambiguous. It can refer to a repair, a dispatch attempt or confirmed acceptance. State the observable condition, which record holds it and which event changes it. A reviewer can then distinguish `PENDING` from `ACCEPTED` and retrieve the saved request independently.

| Defect | Draft wording | Analysis and action |
| --- | --- | --- |
| Incompleteness | “A replay compares equipment code.” | The description and key scope are missing. Add them from R2 and test a description-only change. |
| Contradiction | “A conflict always adds a backup request.” | R2 retains the original record and reports a conflict. Trace S3 and resolve the contradiction through agreement. |
| Ambiguity | “Successfully delivered.” | Ask which acknowledgement exists and what the dispatcher sees. Provider acceptance and recipient reading are different events. |
| Unverifiable wording | “The number appears without delay.” | Clarify measurement start, end, conditions and limit in Q1. Record any assumption about a limit separately with source and status. |

If acknowledgement is missing after possible acceptance, R3 keeps the dispatch `PENDING` for reconciliation and stops automatic retries. A confirmed refusal before acceptance and an unknown outcome are separate branches. Further retry conditions and timing still belong to Q2. This entry draws on the [Module 2 target process](to-be-process.en.md) and the agreed case rules.

Record a source, clarification owner, status and priority in the register. R1–R4 are agreed obligations of the teaching version. Q1–Q2 remain open, so proposed values belong in the clarification list. Trace both directions. Starting from a requirement, find its scenario and evidence. Starting from an observation, find the rule and its source. If the technical assignment and SRS disagree, raise the discrepancy before agreeing either entry.

ISO/IEC/IEEE 29148:2018 covers requirements engineering processes for systems and software and the information items those processes produce. In a project, record the selected standards or the customer's documentation rules and verify their applicability. The exercise structure supports practising how to write and check requirements. Conformity to a specific edition calls for a separate review.

## Self-check

1. The SRS leaves out the description comparison on replay. Give an input that exposes the gap. What observation would you record for R2?
2. A draft sends the entire record to the provider. Find the related rule, diagram and verification case. Which evidence confirms which fields were sent?
3. The system can issue a number and store a request, and the timing target remains open. Where will that difference appear in the register and criteria?

<details>
<summary>Review the concept</summary>

Choose one obligation and check for an input, a system response and an observation someone else could reproduce.

</details>

<details>
<summary>Hint for the exercise</summary>

Change exactly one field and keep the starting records the same. Look for the criterion that distinguishes the outcomes. For the external interface, inspect the fields at the receiver.

</details>

<details>
<summary>Compare after your attempt</summary>

Keep `staff-a`, `K-7` and `A-17` and change only the description. R2 produces an explicit conflict and keeps the original entry. For an outbound message containing every field, find R4 and the DFD boundary. S5 and AC-04 inspect the provider's actual field list, which includes only `requestNumber` from the request. R1 and AC-01 check the number and lookup. Q1 remains open until measurement conditions are agreed.

</details>

## Portfolio practice

### Assignment and inputs

Use your technical assignment draft and the [Module 3 inputs](../workshop-specification-case.en.md). Diagnose two possible statements. “When no acknowledgement arrives, always send the notification again.” “The previous number is returned for the same key.” Use S2a, S2b, S3 and transfer case S6 from the [Module 2 case](../workshop-process-case.en.md).

### What to prepare

Write one entry each for R2 and R3. Include source document and ID, precondition, acceptable inputs, response, observation and scenario. Add Q2 as open for agreement about waiting and retry conditions. Identify which draft wording conflicts with which branch and why. Keep the entries for the next lesson's acceptance matrix.

### How to verify

Another learner can distinguish exact replay, changed fields, a different account and lost acknowledgement. They can name the observation that checks each case. Comparison fields and the link to R2 are visible. R3 reconciliation remains separate from request availability and from the open conditions of Q2.

<details>
<summary>Hint 1</summary>

List the fields that must match on replay. Try an input with a different employee and another with only the description changed.

</details>

<details>
<summary>Hint 2</summary>

Separate “acknowledgement did not arrive” from “the provider explicitly declined before accepting”. In the first case, identify the evidence missing for a retry decision.

</details>

<details>
<summary>Compare after your attempt</summary>

R2 requires exact matching fields for the same employee and key. Exact replay returns the previous number, changed fields produce an explicit conflict and a different employee gets an independent result. In S6, R3 leaves dispatch `PENDING`, stops automatic retries and calls for reconciliation of the same dispatch. The request remains retrievable separately. Waiting time and retry conditions remain in Q2.

</details>

Transfer the method to booking equipment in a university lab. A student replays a booking after a missing response, and acknowledgement from an external calendar may be late. Write an input, response and observation for two requirements and one question about quality measurement. [Next lesson](quality-acceptance.en.md)
