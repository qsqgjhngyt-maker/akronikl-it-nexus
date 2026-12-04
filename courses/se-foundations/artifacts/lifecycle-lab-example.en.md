# Review after your attempt. The first workshop release

## Decision

The first increment accepts one synthetic request and reports validation. The process owner accepts the release boundary. Dispatch chooses a typical case and a likely input error. Development submits the program and reproducible commands. Review records stdout and exit status. At the demonstration, watch whether staff can identify the failed field and correct it.

| Approach | Feedback point | Cost of late change | When it fits |
| --- | --- | --- | --- |
| One agreed release | Acceptance occurs at the booked session | A later field change affects the program and its tests | Inputs are stable and reviewers are available only at the final demonstration |
| An increment with refinement iterations | Intake validation comes first, then revisions to error feedback | Feedback changes can be tested before work on storage | The wording affects whether staff know how to retry |

The second approach produces an early outcome that can be checked. Refining the explanation for an invalid field is an iteration of that increment. The next increment could add storage and number assignment under R1 after the input contract and failed storage scenario are agreed.

## Executed checks

| Input | Observed result | Evidence |
| --- | --- | --- |
| fixtures/valid.json | ready_to_save, exit 0 | Local CLI execution |
| fixtures/invalid-description.json | invalid, description / required_text, exit 2 | Local CLI execution |
| Input supplies requestNumber | invalid, input / unexpected_field, exit 2 | Test rejects a supplied number at the intake boundary |

Choose a transfer example from the lesson and explain where its data would change the plan. Keep external notification open until agreed. After the demonstration, record input files, sources, outcomes and the owner of each open decision.
