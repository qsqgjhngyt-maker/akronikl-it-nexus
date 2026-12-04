# M4 worked example · A verifiable workshop data model

Compare with the [M4 dataset](../workshop-data-model-case.en.md), [M2 process brief](../workshop-process-case.en.md) and [M3 baseline](../workshop-specification-case.en.md). Agreed R1–R4 remain in force. Q1 and Q2 are open. Proposal CR-01 to transmit the equipment code remains under clarification. These are predicted observations for the [teaching SQL](workshop-data-model.sql). Record actual output after your own run.

## Transform the original data

| Flat draft | Decision | Restored property |
| --- | --- | --- |
| `R-101` with `staff-a`, `K-7` and `A-17` is repeated for two observations | Identify the request by number and retain one copy of the consistent fields | The same request facts do not need to be updated in several rows. |
| Rows 1 and 2 record rejection before acceptance and later acknowledgement for R-101. Row 3 records an uncertain result for R-102 | Keep one current job per request and transfer the three observations with separate identifiers | The history is preserved. Acknowledgement makes R-101 ACCEPTED, and R-102 remains PENDING. |
| A variation on the original pair proposes A-18 instead of A-17 | Review the contradiction separately and leave the original row intact | A conflict remains visible and cannot silently become an update. |

The table below gives a minimal data dictionary. Revision of this model needs a separate agreement and a check against the sources.

| Field | Meaning and example | Storage rule |
| --- | --- | --- |
| `account.account_id` | Stable account `staff-a` | Text primary key. |
| `equipment.asset_code` | Equipment code `A-17` | Text primary key in the equipment catalog. |
| `request.request_id` | Saved request `R-101` | Text primary key and source of `requestNumber`. |
| `request.reporter_id`, `request.operation_key` | Employee and key `staff-a`, `K-7` | Both required. `reporter_id` references an account. The pair is unique. |
| `request.asset_code`, `request.description` | Saved equipment code and description | The first field references the catalog, and description is required. Replay checks compare both values. |
| `dispatch_job.request_id`, `status`, `accepted_at` | Current state of one dispatch | The number is both primary and foreign key. Before acknowledgement, the state is PENDING and the time is absent. |
| `dispatch_observation.observation_id`, `request_id`, `outcome`, `evidence_ref` | Individual observation and its evidence | ID identifies the observation, number references the job and outcome must be an allowed value. Acknowledgement needs evidence of acceptance for this job. |

## Actions, data and criteria

| Action | Request | Dispatch job | Observation history |
| --- | --- | --- | --- |
| New registration | C | C | — |
| Replay or conflict | R | — | — |
| Read the saved card and status | R | R | — |
| Known rejection before acceptance or uncertain outcome | R | R | C |
| Acknowledgement of the same job | — | R, U | C |

| Requirement | Documents and process | Physical support and observation |
| --- | --- | --- |
| U1/U2 → R1 | Assignment names the outcome. SRS defines registration and lookup. UC-01, UC-02, F1–F4 | `request_id` and atomic creation of request and job. AC-01, S1. |
| U1 → R2 | Assignment requires the preservation of accepted work. SRS defines replay. F1/F2 | Composite uniqueness and exact input comparison during registration. AC-02, S2a/S2b/S3. |
| U3 → R3 | Assignment calls for a readable saved card. SRS defines current state and acknowledgement. TO-BE, F3–F6 and F8 | Job linkage, separate observations, PENDING and ACCEPTED. AC-03, S4 and additional S6. |
| U4 → R4 | Assignment draws the external boundary. SRS defines the message fields. F7 | Number-only projection, checked by field name and count. AC-04, S5. |

## What to observe when repeating the checks

| Check | Input and action | Predicted evidence |
| --- | --- | --- |
| MD-01 | Complete registration, repeat the same pair and fields, try a second employee and try changed fields | The first number is saved, replay returns it, the other employee gets a separate number and a conflict leaves the original data. |
| MD-02 | Insert an otherwise valid request with an unknown reference | The foreign key rejects the row. |
| MD-03 | Insert a new number for an existing pair | `UNIQUE` rejects the new row. The replay response is tested separately. |
| MD-04 | Set a mandatory field to NULL | The required-field constraint rejects the row. |
| MD-05 | Try an invalid status and then an invalid type of observation | Each attempt is rejected. |
| MD-06 | Store different outcomes for one dispatch and acknowledge it with an evidence reference. Try updating, deleting and replacing an earlier event | The correct job is ACCEPTED. Attempts to rewrite history are rejected, and earlier events remain readable. |
| MD-07 | Compare the observed one-field set with the CR-01 proposal | The agreed set is exactly `requestNumber`. The extra field fails AC-04. |
| MD-08 | Change the description in just one of the two R-101 rows. Record the difference, restore the source and transfer verified facts | Two requests and three observations survive. Row 4 contradicts the agreed equipment code for R-101 and is held for review. |
| MD-09 | Attempt acceptance without evidence and separately roll back a registration after its second write fails | Neither unproven acceptance nor either new registration row remains. |

Check duplicate reduction by field values and key groups. Counts alone cannot show that links and history survived. Submit the inputs, log and unresolved decisions for review. A separate working-service experiment is needed for concurrent registration of one pair. A sequential SQLite run cannot settle that result or close Q1/Q2.

In the library version, an order number identifies the saved row, a key is scoped to the reader and an acknowledgement refers to a specific order. Only agreed fields leave the library. A negative check tries to record acknowledgement for a missing order and verifies that no history row was created.
