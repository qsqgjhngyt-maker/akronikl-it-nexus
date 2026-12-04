# Nexus Service Desk complete project example

Use this after your attempt. Start your own work with the [editable template](capstone-lab-template.en.md). This example shows how to connect decisions, checks, and documents. Results from educational M4 and M5 runs are listed separately from the checks participants still need to perform.

## Project details and contents

**Package.** Nexus Service Desk, educational requirements baseline 1.0, M6 capstone. The package uses synthetic data. A staff member receives a number for a saved request, a coordinator can find it, and the external dispatch has its own status. Educational roles follow the approved scenarios. The provider receives only `requestNumber`. A real provider connection, server-side authorization, and load testing would require separate work.

| Section | Approved materials | How to check completeness |
| --- | --- | --- |
| Purpose, roles, and interviews | [M1. Workshop case](../workshop-case.en.md) | Each role has a task, a boundary, and a source in U1–U4 |
| Processes and scenarios | [M2. AS-IS/TO-BE and scenarios](../workshop-process-case.en.md) | Steps F1–F8 can be read alongside the scenarios |
| Project specification, SRS, and criteria | [M3. Requirements baseline](../workshop-specification-case.en.md), [completed example](specification-lab-example.en.md) | R1–R4, AC-01–04, and check locations are present |
| Model and dictionary | [M4. Data](../workshop-data-model-case.en.md), [model review](model-lab-example.en.md), [SQL](workshop-data-model.sql) | The saved record, dispatch job, and observations are distinct |
| Interface and prototype | [M5. Prototype brief](../workshop-prototype-case.en.md), [UX acceptance scenarios](prototype-lab-example.en.md) | The request number, dispatch states, and one-field projection can be found |
| Trace and defense | [M6. Case](../workshop-capstone-case.en.md), matrix and checks below | The open questions, changes, results, limits, and next step are visible |

## Requirements trace matrix

| ID and source | Process | Design decision | Acceptance and location |
| --- | --- | --- | --- |
| R1 · U1/U2 | UC-01/UC-02, F1–F4 | The number follows saving, and request_id identifies the record | AC-01/S1, M5 UX-01 and UX-07 |
| R2 · U1 | UC-01, F1/F2 | A unique reporter/key pair, with the original fields compared before returning the existing number | AC-02/S2a/S2b/S3, M4 MD-01/03, M5 UX-04–06 |
| R3 · U3 | TO-BE F3–F6 and F8 | Saving and dispatch are independent, and acknowledgment applies to the same dispatch | AC-03/S4/S6, M4 MD-06/09, M5 UX-08–10 |
| R4 · U4 | F7 | Outbound ProviderPayload contains requestNumber, while equipment code and description remain in the record | AC-04/S5, M4 MD-07, M5 UX-11 |

Reverse trace. UX-11 shows the approved outbound projection. R4, F7, and AC-04 justify its single field. A new attribute in the provider message preview would require a separate decision about its contents.

## Engineering check record

| ID | Input and expectation | Result and limits |
| --- | --- | --- |
| D6-01 | Follow all four rows from U1–U4 to criteria and trace backward from UX-11 | The worked matrix is above. In your own handover, name the locations you reviewed and log any gaps. |
| D6-02 | The practice copy lists requestNumber and equipmentCode. Compare the row with F7 and the external interface in the SRS. | For the review exercise, identify the faulty row and remove equipmentCode from it. The executed sequential SQLite MD-07 confirmed the one-field projection and distinguishes it from the proposed extra field. M5 UX-11 observed requestNumber: R-101. |
| D6-03 | Save staff-a, A-17, a description, and K-7. Try an exact replay, A-18 with the original key, and K-7 from staff-b. | M4 MD-01/03 checked registration, replay cases, and uniqueness. M5 UX-04 kept one R-101 row. UX-05 preserved its original content after a conflict, and UX-06 returned R-102 to the other reporter. |
| D6-04 | Save R-101. Start dispatch and record the loss of an acknowledgment. Then verify an acknowledgment for the same dispatch. | In M5 UX-09 the record remained visible, no automatic retry took place, and acceptance was unresolved. UX-10 applied confirmation to R-101 and left R-102 PENDING. M4 MD-06/09 checked history and confirmation constraints in SQLite. |
| D6-05 | Analyze CR-02 while preserving the approved contract. | The design review is below. Feature checks are planned after a decision about recipient and approach. Current AC-04/S5 still expects one outbound field. |
| D6-06 | Explain a decision, run a check, and respond to an objection. | An example talk is below. Attach the presentation record and the result of the demonstration for your own defense. |

In a rerun of the M4 source files, `workshop-data-checks.py` completed MD-01–09 using SQLite 3.50.4 in memory. The UX entries above refer to Chromium tests of M5 version 0.1.7-design-methods-m5-preview.2, including the Russian interface at 390 px. Review of M5 .3 used that full run and a separate comparison confirming the relevant files were unchanged. The prototype uses educational roles and synthetic data. F5 resets its session, while the lab draft is saved separately. Sequential SQLite and interface simulation provide evidence for the educational setup.

## Discrepancy, change requests, and open questions

**D6-02.** A practice copy of the project specification or matrix says that the outbound message contains `requestNumber` and `equipmentCode`. R4 in the [process brief](../workshop-process-case.en.md) and the [provider_request view](workshop-data-model.sql) define the approved message. Apply the correction to the practice copy. Verify the full set of field names using approved AC-04/S5.

| ID | Current state and impact | Decision or next step |
| --- | --- | --- |
| Q1 | The time to issue a request number remains open | Agree on measurement conditions with the process owner |
| Q2 | The acknowledgment timeout and retry policy remain open | Agree on conditions separately from the scenario with an unknown outcome |
| CR-01 | The proposal to send equipmentCode to the provider was returned for clarification | Clarify the purpose and criterion. R4 and the one-field projection are in effect. |
| CR-02 | The coordinator asks for an internal export of saved requests with equipment codes and descriptions. Under review. | Clarify the recipient, selection, and handling of copies. Current workflows and permissions are in effect. |

**D6-05.** Compare a filtered list on screen with a separate file for CR-02. If reconciliation happens inside the system, the list reduces copies. If staff need to work with a report outside the system, agree on the recipient, the protected storage location, and how long they should have access. The owner can decide once the work is understood. Approval would affect a new scenario, the project specification and SRS, the interface, the selection query, and access criteria. Planned checks cover saved records only, denial for an unauthorized recipient, a clear empty result, and unchanged AC-04/S5. The current design remains in effect.

## Example defense

**Problem.** “The employee needs a stable request number while the overall outcome is still uncertain. R3 separates saving the request from dispatching the notification.”

**Evidence.** “Here are R3 and UX-09. In the educational prototype I save R-101, select an unknown dispatch outcome, and open the record again. The record remains visible and provider acceptance is unconfirmed. I record separate observations for the request and the dispatch.”

**Alternative.** “An automatic retry after a lost response could repeat an action that already happened. Acceptance requires verified acknowledgment for the same dispatch. The provider receives the number under the current design. CR-01 and CR-02 need to be considered with their respective recipients in mind.”

**Response to an objection.** “A successful educational run supports the state model. A real delivery guarantee would need testing with the provider. Concurrent registration and Q1/Q2 remain for review before implementation. CR-02 needs a decision about the recipient and handling of copies.”

Include the source files, matrix, check record, and presentation in your portfolio and ensure the contents lead to the files. After completing your own work, consult the [variant review material](capstone-variants-review.en.md) and explain how your conclusions depend on the chosen domain.
