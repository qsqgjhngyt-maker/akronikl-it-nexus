# Review example. The first engineering increment

The future iteration aims to show that a valid request survives restart and receives a number after persistence. Begin with P02, then P03. If test data delay the persistence check, use the review slot to show the verified P01 and leave the persistence goal open. P04 follows P03. Lookup evidence leaves room for a separate failed-write check.

| ID | Basis | Acceptance criterion | State in the verified slice |
| --- | --- | --- | --- |
| P01 | Intake preparation for R1 | Valid input returns ready_to_save and invalid input returns invalid | Executed locally, seven tests |
| P02 | R1, agreed SRS | The record survives restart. A failed write leaves no new record | Planned, Ready |
| P03 | R1, agreed SRS | The number is returned after a successful write | Planned, waiting for P02 |
| P07 | R4, F7/S5 | The external field set is exactly requestNumber | Planned, waiting for P03 |

For a pair, use WIP 2 across Doing and Review. One item in each column fills the limit. Help review or remove a blocker before pulling new work. For solo work, start at WIP 1. P02 can enter work once the input, P01 dependency and reproducible check are established. The shared Definition of Done requires executed checks, agreed boundaries and retained evidence. P02 and P03 stay planned in M2, with no completed implementation to record.

| Input | Actual outcome | Decision |
| --- | --- | --- |
| fixtures/valid.json | ready_to_save, exit 0 | P01 accepts valid input |
| fixtures/invalid-description.json | invalid, description / required_text, exit 2 | P01 rejects a blank description |
| All current checks | Seven tests passed | This is the reproducible boundary. R1 needs P02/P03/P04 |

In the review, show the actual run and the next plan. In the retrospective, propose preparing negative inputs earlier. Compare the review wait in the next iteration. Keep CR-01 open and link it to P07. Approval would affect R4, S5 and the external agreement. For another domain, such as a classroom booking tool, pick your own rejection case and specify which state must survive.
