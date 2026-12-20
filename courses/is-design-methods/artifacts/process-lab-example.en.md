# Worked example · M2 workshop process design

Nexus Service Desk. Teaching revision 1.0. This example uses the [M2 starting information](../workshop-process-case.en.md) and records one paper-model run.

## Current and proposed workflow

| View and step | Actor | Event or action | Observable outcome |
| --- | --- | --- | --- |
| AS-IS A1 | Employee | Reports A-17 and “Unusual noise”. | The coordinator receives two fields. |
| AS-IS A2 | Coordinator | Copies the fields into a paper log, assigns R-101 manually and tells the employee. | The log has one numbered record to inspect. |
| AS-IS A3–A4 | Dispatcher | Sends the number to the provider. Records an outage when the provider is unavailable. | The record stays readable. The note describes a separate dispatch state. |
| TO-BE | Employee and coordinator | The program saves a card, issues its number and lets the coordinator find it after refreshing. | Teaching rules R1 and R2 specify reproducible save and replay outcomes. |
| TO-BE | Dispatcher | Separately observes dispatch state and acknowledgement. | R3 and R4 govern availability of the saved record and the fields sent outside. |

In the paper scenario the coordinator tries to recognise a replay from the log. The scenario supplies no repeatable rule for a second similar report. The target workflow checks the employee and key pair, then compares the exact equipment code and description. The current view keeps the manual assignment of a number. The timing of number issuance and the allowable wait for acknowledgement remain Q1 and Q2.

## Diagrams and data boundary

Attachments include [context and detail for F1–F8](../lessons/data-flow-models.en.md) and the [UC-01 branch diagram](../lessons/user-scenarios.en.md). The context bounds the software. At the detailed level P1 writes and reads registry D1, P2 reads cards from D1, and P3 reads and updates dispatch status in D2.

| ID | Sender | Recipient | External flow contents | Detailed process |
| --- | --- | --- | --- | --- |
| F1 | Employee | Program | Code, description and operation key | P1 |
| F2 | Program | Employee | Number or conflict | P1 |
| F3 | Coordinator | Program | Number to look up | P2 |
| F4 | Program | Coordinator | Saved request card | P2 |
| F5 | Dispatcher | Program | Number for a dispatch status query | P3 |
| F6 | Program | Dispatcher | Dispatch status | P3 |
| F7 | Program | Provider | Request number | P3 |
| F8 | Provider | Program | Acknowledgement or explicit rejection | P3 |

The detailed view adds no external fields. Inspect the provider record in S5 to verify F7. The number passed from P1 to P3 after a new request is saved stays inside the boundary. With a lost reply, F8 gives no observation about acceptance.

## Scenarios and stories

| ID | Actor and starting state | Main flow and outcome | Branch and verification |
| --- | --- | --- | --- |
| UC-01 | An employee known to the program submits a form with a valid equipment code, description and key. | The program checks the employee and key pair. A new pair saves a request and issues a number. | S2a returns the earlier number on exact replay. S2b follows the main flow for a new pair. S3 reports a conflict for changed fields and keeps the original. |
| UC-02 | The coordinator knows a saved request number. | The coordinator refreshes, enters the number and checks the returned card. | S4 repeats lookup during a provider outage. The same card remains readable, and the dispatch outcome is observed in a separate log. |

US-01. As an employee, I want a stable number so that an exact replay refers to the same request. Trace to AC-01 and AC-02.

US-02. As a coordinator, I want to find a saved request during a provider outage so that I can continue arranging repairs. Trace to AC-01 and AC-03.

## Traceability and paper-model run

Registry and dispatch log are empty before S1. Manually assign R-101 to the first saved request. Use R-102 for the second independent record. Carry the state forward between scenarios. Write each prediction before acting.

| Case | Rule and criterion | Inputs and action | Prediction | Observation |
| --- | --- | --- | --- | --- |
| S1 | R1 · AC-01 | staff-a submits A-17 with K-7 and “Unusual noise”. The coordinator refreshes and looks up the number. | The saved card opens by the issued number. | D1 has one request, R-101. After refresh it still shows A-17. |
| S2a | R2 · AC-02 | staff-a replays K-7, the same code and description. | The earlier number returns and the registry count stays the same. | R-101 returns. One record remains. |
| S2b | R2 · AC-02 | staff-b first submits A-18 with K-7 and the original description. | The second employee gets an independent number. | R-102 is issued. D1 has two distinct requests. |
| S3 | R2 · AC-02 | staff-a changes the code to A-18 under the earlier K-7. | Conflict with the original fields retained. | Explicit rejection. R-101 still corresponds to A-17. D1 still has two records. |
| S4 | R3 · AC-03 | Open R-101 after a known failure before acceptance. Inspect D2, then supply the scripted acknowledgement for the same dispatch. | The card remains available. Dispatch changes after acknowledgement. | R-101 is readable. Dispatch is PENDING, then ACCEPTED once acknowledgement is recorded. |
| S5 | R4 · AC-04 | Inspect the received fields for R-101 in S4. | The number is the only request field sent. | The received list contains only requestNumber with value R-101. |

In S6 the reply is lost and acceptance is possible. The dispatch log shows missing acknowledgement and the outcome is unknown. The teaching rule suspends automatic retries until reconciliation. The dispatcher asks the provider for an agreed receipt. Q2 still concerns acceptable waiting and the full decision on next actions. Q1 still needs the timing boundaries and operating conditions. The run demonstrates reproducible scenarios and rule consistency. Actual response-time measurements belong in a separate test on an implemented system.
