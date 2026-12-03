# Quality requirements and acceptance criteria

**Outcome.** Turn a vague quality request into a testable draft. Specify starting conditions, units, counting rules and an acceptance criterion. Record which numbers still need agreement. Start with the [requirements specification](requirements-specification.en.md).

## Identify the quality a stakeholder needs

The workshop employee says, “I need the number quickly.” Their goal at work is clear. The start and end events and acceptable delay are still unknown. The coordinator faces a different situation: a saved card needs to stay findable during provider unavailability. Ask when the problem occurs, who it affects, and what observable result lets their work continue.

A functional requirement describes software behaviour. A quality requirement states how well the behaviour needs to work under defined conditions. A constraint limits the acceptable solution. An acceptance criterion translates one agreed requirement into a question about what a reviewer observes, where and when.

| Statement | How to work with it |
| --- | --- |
| “The coordinator finds the saved request by number after refreshing” | Keep this as agreed behaviour R1. S1 checks lookup using a previously issued number. |
| “I need the number quickly” | Keep Q1 open. Clarify the start, end, measurement conditions and acceptable bound. |
| “The card stays available during provider unavailability” | Keep scenario requirement R3 and S4. A system-wide availability objective needs its own period and measurement method. |
| “The provider receives only the request number from its fields” | Keep R4 as an external payload constraint. AC-04 and S5 observe the received field list. |
| “Use a fast database” | Ask the stakeholder to identify the expected result. Number issuance time can be discussed separately from the storage choice. |

## Draft Q1 with two events

Teaching draft NFR-D1 describes a first valid submission. Timing starts when the employee submits a valid form. It ends when the number of the saved request appears in their interface. The demonstration conditions are a chosen environment, sequential submissions and a defined class of valid inputs. Key replays form a separate group: their path may differ from a first save.

For the teaching calculation set illustrative numbers: at most 2.00 seconds inclusive from submission to a displayed number in at least 95% of eligible attempts. The number must refer to a saved request. NFR-D1 stays a draft for Q1. The assignment and SRS can agree the numerical rule after clarification of the target environment, workload, boundary and criterion.

```mermaid
flowchart TD
    accTitle: From a quality request to a test proposal
    accDescr: The employee statement leads to open question Q1. A draft defines endpoints and conditions. A synthetic calculation demonstrates the check. Agreement on target conditions and bounds remains a separate step.
    A[I need the number quickly] --> B[Q1 · Start, end, conditions]
    B --> C[NFR-D1 · Teaching draft]
    C --> D[QD-01 · Worked check]
    D --> E[Agree conditions and bounds]
```

## Calculate the share and explain the result

Exercise QD-01 sets 20 synthetic eligible first submissions in advance. Each records whether the saved number appeared and, when successful, the delay. An error after valid submission stays in the denominator: the employee joined the check and received no number.

| Outcome in the teaching dataset | Count | In denominator | Timely |
| --- | --- | --- | --- |
| Number of the saved request appears within 2.00 seconds, including one attempt exactly at the boundary | 18 | Yes | Yes |
| Number appears after 2.40 seconds | 1 | Yes | No |
| Valid form submitted, software reports an error, no number appears | 1 | Yes | No |

Divide 18 by 20. The timely share is 90%. The worked example falls short of the illustrative 95% target. Dropping the late response and error would give 18 out of 18 and falsely suggest success. Agree the counting rule before calculating. An invalid-form scenario can use a separate criterion and exclude those inputs from this group.

An instrumented check needs start and end observations from an agreed clock, a workload description and error records. A report distinguishes a supplied numerical dataset, an observation from a paper model, and a measurement on a running service. This exercise uses a supplied dataset. Timing until an internal write measures a different event from timing until the number appears on screen. Agree the endpoint before the instrumented run.

## Keep behavioural checks alongside quality checks

Use [S4 and AC-03](user-scenarios.en.md) for R3. Given a saved `R-101` and provider unavailability before accepting an attempted delivery, when the coordinator refreshes and looks up the card and the dispatcher inspects status, then the card is unchanged and status is `PENDING`. Supplied, reliable acknowledgement for that same dispatch gives a separate observable `ACCEPTED`.

When a reply is lost, provider acceptance may be unknown. Until reconciliation, the record remains `PENDING` and this teaching branch suspends automatic retry. Q2 still addresses allowable waiting and the complete decision rule for the next action. Acceptance and human reading require different evidence. S4 establishes no wait duration or service-wide availability percentage.

## Self-check

1. For “I need the number immediately”, name four clarifications needed before a numerical criterion can be agreed.
2. In QD-01 one attempt ends exactly at the boundary, one is late and one ends in error. Calculate the result and explain what belongs in the denominator.
3. The coordinator opens the same card during provider unavailability. Identify which part of R3 this supports and which observation is still needed to judge dispatch status.
4. Propose a checkable external payload limit and draft a separate timing condition. Identify which requirement is already agreed in the case.

<details>
<summary>Recall the theory</summary>

Identify an observer, two measurement events and the eligible inputs against which they apply. Record each unresolved condition separately.

</details>

<details>
<summary>Hint for the calculation</summary>

First record every eligible attempt. Then mark only those where the required result appeared within the specified time.

</details>

<details>
<summary>Compare after your attempt</summary>

Q1 needs the start, end, operating conditions and threshold. QD-01 has 20 eligible attempts and 18 timely outcomes, a 90% share. A readable card supports its availability in the specified outage scenario. Judge dispatch status using the log and acknowledgement. R4 already limits external request data to the number. The NFR-D1 numerical target remains a draft.

</details>

## Portfolio practice

### Assignment and inputs

Use the [M3 lab materials](../workshop-specification-case.en.md). An employee asks for the number “quickly even if notifications have a problem.” Separate the behaviour in R1, the event in R3 and the measurable objective to discuss under Q1. Q2 concerns the separate decision about allowable waiting for acknowledgement.

### What to prepare

Write NFR-D1 as a draft, with conditions, two events and the counting rule. Put the supplied dataset for QD-01 into a table and write a prediction before calculating. Separately record the agreed AC-03 check for the saved card and dispatch status.

### How to verify

Another student can reconstruct the starting conditions, keep errors and late outcomes in the denominator, count the boundary attempt correctly and reproduce the calculation. The conclusion describes the draft threshold and the bounds of the synthetic dataset. AC-03 states what the coordinator and dispatcher observe.

<details>
<summary>Hint 1</summary>

Write down what the employee must see and distinguish it from the software's internal records. Describe the start and end in two short phrases.

</details>

<details>
<summary>Hint 2</summary>

Keep all 20 eligible inputs in the denominator. Check what “at most” means, then record where provider acceptance belongs.

</details>

<details>
<summary>Compare after your own attempt</summary>

In the draft, timing starts when a valid form is submitted and ends when the number of its saved request appears. The illustrative dataset gives 18 out of 20, or 90%. In AC-03, the coordinator reads `R-101`, while the dispatcher checks `PENDING` and subsequent `ACCEPTED` after acknowledgement. The number issuance target awaits Q1 and the provider waiting policy is discussed separately under Q2.

</details>

Transfer the method to a pass application: the applicant sees a submission number and a separate printer receives a job later. Describe two events for the timing and identify separately what the printer has to confirm. [Next lesson](requirements-change-control.en.md)
