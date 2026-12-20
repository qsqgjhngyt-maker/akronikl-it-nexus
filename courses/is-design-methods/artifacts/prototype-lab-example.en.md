# M5 worked trace and verification log

This example uses the [M5 case](../workshop-prototype-case.en.md), [M2 process model](../workshop-process-case.en.md), [M3 baseline](../workshop-specification-case.en.md) and [M4 data model](../workshop-data-model-case.en.md). Open the [standalone teaching prototype](../prototype/service-desk.en.html) to reproduce the checks. The inputs and expected signs appear below. Record your own observations separately with version and width.

## Flows and states

| Role and goal | What happens in the flow | How to recover |
| --- | --- | --- |
| Employee receives the saved number | Enters the equipment code, description and operation key. Valid registration shows the number. | The error identifies the field and retains the rest. Replay returns the previous number, and a conflict preserves the original card. |
| Coordinator finds an earlier card | Looks up the number and compares the fields. | A no-result state allows another lookup. |
| Dispatcher explores the dispatch outcome | Looks at a separate status and chooses a teaching outcome for the named job. | An uncertain outcome leaves PENDING and calls for reconciliation. The simulation sends no real message and performs no automatic retry. |

Saving the request and receiving acknowledgement are separate results. Known rejection before acceptance and UNKNOWN both leave PENDING and show different explanations. Acknowledgement for the same dispatch supports showing ACCEPTED. In this exercise ACCEPTED means simulated provider acceptance. A person reading the message is a separate event.

## Traceability

| Requirement | Process and model | Screen and action | Check |
| --- | --- | --- | --- |
| R1 · U1/U2 | UC-01/UC-02, F1–F4. The number follows saving, and `request_id` identifies the record. | Register, then look up the returned number. | AC-01 · S1 · UX-01/UX-07 |
| R2 · U1 | UC-01, F1/F2. Compound uniqueness and comparison of the code and description under the employee–key pair. | Submit identical or changed fields and then retrieve the original. | AC-02 · S2a/S2b/S3 · UX-04–UX-06 |
| R3 · U3 | TO-BE, F3–F6 and F8. The card and dispatch are stored independently. | Request card and dispatch panel. Check rejection, unknown outcome and acknowledgement. | AC-03 · S4, S6 · UX-08–UX-10 |
| R4 · U4 | F7. The outgoing projection contains `requestNumber`. | Dispatcher message preview | AC-04 · S5 · UX-11 |

Q1 about time to issue a number and Q2 about waiting and retry remain open. CR-01 about sending the equipment code was returned for clarification. These items cannot be closed on the basis of a prototype scenario.

## Verification plan and expected results

Start with `staff-a`, `A-17`, “Unusual noise” and `K-7`. Check a clean teaching session first. For the status cases, you can repeat registration in a new session. Change one precondition at a time.

| Check | Action | Expected observation |
| --- | --- | --- |
| UX-01 | Register the baseline input. Look up the returned number as coordinator. | First number R-101 and a card for A-17 with the original description. |
| UX-02 | Remove the required description before submission. | Field error. The code and key remain. |
| UX-03 | Use the unknown A-99 instead of A-17. | The code is rejected. Other values remain available for correction. |
| UX-04 | Submit exactly the same input as staff-a. | R-101 returns. No second card appears. |
| UX-05 | For staff-a and K-7, submit A-18 instead of A-17. Then find R-101. | Conflict message. The original R-101 still shows A-17. |
| UX-06 | Register A-18 with K-7 as staff-b. | A separate number R-102. R-101 remains. |
| UX-07 | Find R-101, then look up R-999. | No-result state. The earlier card is no longer presented as the latest result. |
| UX-08 | Simulate known rejection before acceptance for R-101. | Card accessible, dispatch PENDING and a specific explanation of rejection. |
| UX-09 | In a separate run, simulate lost acknowledgement for R-101. | Card accessible, dispatch PENDING and a specific explanation of uncertainty and reconciliation. |
| UX-10 | Simulate acknowledgement for that same request's dispatch. | ACCEPTED for the named dispatch, with the original card fields intact. |
| UX-11 | Examine the message for R-101. | requestNumber is the sole outgoing field. Code and description stay internal. |
| UX-12 | Look for a dispatch action under the employee or coordinator role. Then open the dispatcher view. | Dispatch controls are separated in the UI. The role switch remains a teaching choice. |
| UX-13 | Use Tab, Shift+Tab and Enter to move through the form and response. | Focus is visible, fields and labels are connected, and result and error are reachable. |
| UX-14 | Repeat the form, error and lookup at 320, 390 and 1366 px. | Labels and controls remain usable. The full page has no horizontal overflow. |
| UX-15 | Create a request and reload the standalone prototype. Separately reload the Academy lab after entering a note. | A new teaching session begins in the prototype. The Academy draft is restored. |

## Example review decision

An early mockup retained the most recently found card on empty lookup. Reproduce issue UX-07 by finding R-101 before looking for R-999. Give the results region a distinct no-result message and hide the old card on a new lookup. Repeat UX-07 and the adjacent valid UX-01 with the same inputs. In practice the owner marks the change agreed after this retest, a keyboard check and review by the scenario owner.

Keep the editable diagram, images at both widths and runnable HTML for handover. The document screenshot records the appearance of one version. The local run checks the teaching model's reactions. User permissions, provider integration, delays and usability with real participants require separate evidence.
