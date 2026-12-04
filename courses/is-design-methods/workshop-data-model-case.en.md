# Inputs for the workshop data model

An employee provides the equipment code and a fault description. The saved request receives a number that the coordinator can look up later. The dispatcher observes the status of the dispatch. Start from the [interview](workshop-case.en.md), [process and scenario brief](workshop-process-case.en.md) and [technical assignment and SRS inputs](workshop-specification-case.en.md).

## Requirements to preserve

| Rule | Outcome the model needs to explain |
| --- | --- |
| R1 | The number identifies one saved request, its equipment code and description. Looking up the number returns the original record. |
| R2 | An exact replay by the same employee with the same key returns the original number. Changed equipment code or description yields a conflict and retains the original. A different employee may use the same key independently. |
| R3 | The record remains available after a known rejection or an unknown dispatch outcome. Reliable acknowledgement for the same dispatch supports ACCEPTED. If acknowledgement is lost, keep PENDING, reconcile evidence and stop automatic retries on that branch. |
| R4 | The provider receives just one request field, requestNumber. CR-01 proposes adding the equipment code and is awaiting clarification. |

Choose storage types and field names when designing the logical and physical models. The assignment and SRS specify observable behavior. Q1 and Q2 remain open for how soon the number appears, how long to wait for acknowledgement and when to retry. Trace only the requirements from this course.

## Rows from the paper log

| Row | Number | Employee | Key | Equipment | Description | Observation |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | R-101 | staff-a | K-7 | A-17 | Unusual noise | Known rejection before acceptance |
| 2 | R-101 | staff-a | K-7 | A-17 | Unusual noise | Acknowledgement received later |
| 3 | R-102 | staff-b | K-7 | A-18 | Unusual noise | Reply lost, outcome unknown |
| 4 | R-101 | staff-a | K-7 | A-18 | Unusual noise | Contradicts the original register |

In the exercise, rows 1–3 were checked against the original register. Row 4 is for the coordinator to resolve. The descriptions intentionally match. Identify which values identify the same request, how its status is established, and which field may cross the provider boundary. Use only the synthetic data from this workshop.
