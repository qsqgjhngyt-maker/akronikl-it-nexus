# M3 worked example · Nexus Service Desk traceability and agreement

Technical assignment and SRS teaching baseline, revision 1.0. R1–R4 are agreed. Q1 and Q2 are open. Proposal CR-01 arrived after the baseline was recorded. This example uses the [M3 inputs](../workshop-specification-case.en.md) and [M2 scenarios](../workshop-process-case.en.md).

## Scope, deliverable and glossary

| Section | What the documents record |
| --- | --- |
| Technical assignment · problem and outcome | An employee needs to refer to the same request after a lost reply. The coordinator needs to recover the card by its issued number. The reviewer can locate that outcome in models and criteria. |
| Technical assignment · scope | Registration, storage, lookup, controlled dispatch and its status are within Service Desk. The provider is a separate party at the boundary. A real deployment and measured service targets need separate agreement. |
| SRS · behaviour and data | Input, saved request, number, operation key, replay outcome, dispatch state and the limited external payload. |
| Acceptance of the teaching portfolio | The reviewer reconciles the assignment, SRS, workflow models and trace, then performs selected paper checks. An implemented service needs a defined environment, observations and agreed thresholds. |

| Term | Meaning in this system |
| --- | --- |
| Request number | Saved record identifier that the coordinator uses to find the card. |
| Operation key | Input supplied with an employee's operation. Replay lookup uses the employee and key pair. |
| Acceptance acknowledgement | Provider evidence for the particular dispatch. Human reading needs separate evidence. |
| Baseline | Agreed teaching documents and identifiers against which a request is analysed. |

## Register and traceability

| Requirement and status | Source | Technical assignment or SRS section | Model | Criterion and scenario |
| --- | --- | --- | --- | --- |
| R1 · agreed | U1, U2 | Expected outcome in the assignment. SRS registration and lookup. | UC-01 and UC-02, F1–F4 | AC-01 · S1 |
| R2 · agreed | U1 | Replay, key scope and submitted fields. | UC-01, F1 and F2 | AC-02 · S2a, S2b, S3 |
| R3 · agreed | U3 | Availability of saved cards and dispatch state. | UC-02 and TO-BE, F3–F6 and F8 | AC-03 · S4, with S6 for exploratory analysis of an unknown outcome |
| R4 · agreed | U4 | Boundary and external interface fields. | DFD · F7 | AC-04 · S5 |
| NFR-D1 · draft | U1 and open Q1 | A measurable target for discussion. | From valid submission to a displayed number | QD-01 · calculation using synthetic data |

Q1 remains open. The analyst and customer clarify where to measure, start and end events, environment, workload and acceptable bound. Q2 also remains open. The dispatcher and provider representative clarify allowable waiting, available evidence of acceptance and the rule for next actions. For an unknown outcome, the teaching baseline keeps `PENDING` and suspends automatic retry until reconciliation.

## Acceptance criteria and model observations

| Criterion | Given and when | Expected evidence |
| --- | --- | --- |
| AC-01 · R1 | A valid form was saved. The coordinator refreshes the view and searches by number. | The issued number opens the same record. |
| AC-02 · R2 | A known key is used. Compare exact replay, a separate account and a changed code under the same employee and key pair. | The earlier number, an independent record or an explicit conflict respectively. |
| AC-03 · R3 | A request is saved. The provider is known unavailable before acceptance. The model later receives a supplied acknowledgement for that dispatch. | The card stays readable. Dispatch remains pending until acknowledgement and then becomes ACCEPTED. |
| AC-04 · R4 | Inspect the fields received by the provider for R-101. | The set of request fields is exactly one requestNumber. |

| Case | Observation in the paper model or calculation | Conclusion |
| --- | --- | --- |
| S1 | R-101 was issued. After refresh it still identified A-17. | Confirms lookup by number on the supplied record. |
| S2a, S2b, S3 | Exact replay for staff-a returned R-101. Staff-b got R-102. A changed code for staff-a caused a conflict, and R-101 kept A-17. | In these branches, key scope and exact field comparison behave as specified. |
| S4 | R-101 remained readable during unavailability. Dispatch was PENDING, then ACCEPTED after the supplied acknowledgement. | Request state and dispatch state were checked separately. |
| S5 · baseline | Observed field list: requestNumber. | The paper observation meets AC-04. |
| CR-01 counterexample | A separate proposal card lists requestNumber and equipmentCode. | Current AC-04 detects the extra field. This is a design conflict; it calls for no message to a live provider. |
| QD-01 · draft | The supplied figures have 18 timely outcomes, one late outcome and one error. The share is 18/20, or 90%. | The illustrative 95% threshold within 2.00 s is missed. The target and measurement method remain open in Q1. |

## CR-01 record and decision

The provider representative asks for `equipmentCode` to sort notifications by equipment type. The receiving side asks for sorting. It still needs to specify the categories, where sorting takes place and the observable improvement. Baseline 1.0 limits F7 to `requestNumber`, so adding a field conflicts with R4.

| Affected part | Impact if approved | Current verification |
| --- | --- | --- |
| Technical assignment | The scope of exchange with the provider expands. The goal and boundary of the outcome need agreement. | Current scope remains unchanged. |
| SRS and external interface | The outgoing message field list and agreement with the receiving side change. | R4 and the agreed field list remain in force. |
| TO-BE and DFD | F7 would carry a new field. Context and detailed views would need coordinated changes. | F7 currently carries only the number from the request fields. |
| AC-04 and S5 | The current criterion would need a decision and the new agreed payload would need verification. | The two-field proposal fails AC-04. |

Discuss clarifying the goal and sorting within the workshop using existing fields, if the workshop itself needs the result. If the provider needs sorting, identify who uses it, why the number cannot support their work, and which outcome would show it helped. Both proposals remain under review.

| Teaching minutes entry | Decision basis and participants | Outcome and next action |
| --- | --- | --- |
| Baseline 1.0 | The analyst and project owner reconciled the assignment, SRS and trace using the teaching scenarios. | R1–R4 remain in force. Publication and changes to a running interface fall outside the exercise. |
| Q1 and Q2 | Timing conditions and the decision about later dispatch actions need agreement. | Both questions remain open. The analyst seeks input from the customer and dispatcher. |
| CR-01 | Agreed R4 and AC-04 counterexample. The external interface owner participates in the review. | Returned to the provider representative to clarify the goal and measure of benefit. Baseline 1.0, the contract and its current checks remain in effect. |

If a later revision is approved, verify the permitted fields with the receiving side and repeat the trace through the observed message. This paper run establishes the consistency of the teaching rules, the proposal conflict and its unresolved status. It supplies no measured delivery or response time.
