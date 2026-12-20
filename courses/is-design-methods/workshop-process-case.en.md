# Inputs · Workshop current and target processes

The Nexus Service Desk teaching workshop tracks equipment repair requests. This module uses two teaching views of the work. The as-is view is a fictional paper-log incident. The to-be view is a proposed process based on R1–R4. Both can be played out on paper or in a spreadsheet. A separate test is required to measure the time and reliability of a real service.

## As-is · A workshop incident

| Step | Who acts | What the reviewer can inspect |
| --- | --- | --- |
| A1 | The employee tells the coordinator the equipment code `A-17` and the description “Unusual noise”. | A report containing the two fields. |
| A2 | The coordinator transcribes those fields to a paper log. They assign the manual number `R-101` and tell the employee. | A log entry with the code, description and number. |
| A3 | The dispatcher passes only the number from the request fields to the independent provider. | A message to the provider with `R-101`. |
| A4 | The provider is unavailable. The dispatcher makes a manual outage note. The coordinator can still find the entry in the paper log. | A manual note and a retained log entry document different outcomes. |

Employees sometimes report the same fault again. The coordinator tries to recognise it from the paper log. This incident supplies no repeatable rule for detecting a duplicate. The time to issue a number, how long to wait for acceptance and how one shift hands over to another are open questions. Keep them open until clarified. When comparing another incident, use the same starting conditions.

## To-be · Agreed rules

| ID | What the target process preserves |
| --- | --- |
| R1 | A saved request receives a number. A coordinator separately looks it up by number and finds the record after refreshing. |
| R2 | The same `staff-a`, `K-7`, equipment code and description return the earlier number. Changed fields for the same employee and key produce an explicit conflict. The old entry is retained and no new entry is created. Another employee uses `K-7` independently. |
| R3 | Provider unavailability leaves the saved request available and delivery `PENDING`. Reliable acceptance acknowledgement supports recording `ACCEPTED`. When there is no acknowledgement and the outcome is unknown, dispatch remains `PENDING` for reconciliation and automatic retries stop on that branch. Reading by the recipient needs separate evidence. |
| R4 | The provider receives only `requestNumber` from the request contents. Equipment code and description stay in the service. |

Q1 remains open for the boundaries, conditions and acceptable limit of measuring the time to show the number. Q2 remains open for the time to wait and the agreed conditions for retries. In the teaching branch with an unknown outcome, reconcile before deciding whether to retry. The model allows an acknowledgement for the same dispatch to be supplied as an input. It sets no observed timings or method for obtaining evidence from a particular provider.

## Starting states for verification

Use `A-17` and `A-18`, “Unusual noise”, the employees `staff-a` and `staff-b`, and the key `K-7`. `R-101` is the first model request number and `R-102` is an example number for a second independent request. UC-01 covers registration and UC-02 covers looking up the saved request as a coordinator.

| Case | Observable action and result | Trace |
| --- | --- | --- |
| S1 | `staff-a` submits `A-17` with `K-7`. The saved request receives `R-101`. The coordinator refreshes the view and finds `A-17` by that number. | R1 · UC-01, UC-02 |
| S2a | `staff-a` replays all the S1 fields under `K-7`. `R-101` is returned and there is still one record. | R2 · UC-01 |
| S2b | `staff-b` submits `A-18` with the same `K-7` and description. An independent number `R-102` is issued and there are now two records. | R2 · UC-01 |
| S3 | `staff-a` uses `K-7` with the changed code `A-18`. Comparison returns a conflict, `R-101` still refers to `A-17`, and no new record appears. A change to the description alone takes the same branch. | R2 · UC-01 |
| S4 | The provider is confirmed unavailable before acceptance. Saved `R-101` is retrievable and dispatch is `PENDING`. On the next specified step, the model records confirmed acceptance for the same dispatch and sets `ACCEPTED`. | R3 · UC-02 |
| S5 | The provider's modeled message for `R-101` is examined. `requestNumber` is the only included request field. | R4 |

S6 is a separate transfer case. Acknowledgement did not arrive and the provider may have accepted the message. Record what the coordinator and dispatcher can observe, which evidence is missing and who reconciles the outcome. Base any retry decision on confirmed evidence and the agreed rule.
