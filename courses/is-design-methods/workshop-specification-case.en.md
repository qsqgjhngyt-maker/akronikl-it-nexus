# Inputs for the workshop technical assignment and SRS

The coordinator wants to retrieve registered requests by number during a provider outage. The employee wants to receive the original number when resubmitting the same details. The dispatcher needs to distinguish confirmed acceptance from a dispatch whose outcome still needs checking. Start with the [interview and original requirements](workshop-case.en.md) and the [process models and checks](workshop-process-case.en.md).

## Baseline 1.0 scope

| ID | Agreed rule and observable outcome | Module 2 evidence |
| --- | --- | --- |
| R1 | The number is issued after saving. The coordinator refreshes the view and finds the same record by number. | UC-01, UC-02 · S1 |
| R2 | For one employee and key, an exact replay returns the original number. Changing the equipment code or description produces an explicit conflict and retains the old record. The same key is independent for another employee. | UC-01 · S2a, S2b, S3 |
| R3 | A confirmed rejection before acceptance leaves the record available and dispatch PENDING. Acknowledgement for the same dispatch supports recording ACCEPTED. If acknowledgement is lost, keep PENDING and reconcile before choosing another action. Automatic retries stop on that branch. | UC-02 · S4, S6 |
| R4 | The provider receives only requestNumber from the request fields. The equipment code and description stay within the workshop service. | DFD F7 · S5 |

Transport, database, key storage and the recovery approach after a known rejection remain design choices. Q1 is open for measurement boundaries, operating conditions and time to issue a number. Q2 remains open for waiting time and agreed retry rules. ACCEPTED records that the provider accepted the message. A person reading the notification requires separate evidence.

## Inputs to the approval meeting

The team added draft phrases to the request: “the record should appear instantly”, “undo all work after a dispatch error”, and “send the request details to the provider”. Check each against R1–R4. Identify which part can be clarified within the agreement and which question goes back to its author. NFR-D1 supplies example values for Q1 in the quality lesson. The operational timing requirement and real-system results remain unknown.

CR-01 came from the provider representative: “Add the equipment code to the request number so we can sort notifications by equipment type.” Approval to transmit that code has not been supplied. Clarify who uses the sort order, whether it requires the code itself and how to show its value. Compare R4, flow F7, S5 and AC-04. Record the affected artifacts, observable baseline, decision and owner. Review this change separately from the agreed baseline.

Use the synthetic employees `staff-a` and `staff-b`, `K-7`, `A-17` and `A-18`. Reuse S1–S6 inputs from module 2 for registration, replay, conflict, confirmed rejection and uncertain outcomes. R1–R4 form the mandatory acceptance scope. Treat priority settings for new proposals as recommendations to be agreed.
