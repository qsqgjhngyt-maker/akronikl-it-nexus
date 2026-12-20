# Portfolio template. Releasing and maintaining Service Desk

Author […]. UTC date and time […]. Python and SQLite versions […]. OS and shell […]. Source edition and builder version […]. Teaching run directories […]. Use synthetic data only. Mark an item as unchecked if evidence is still missing.

## Package record and acceptance plan

| Field | My entry |
| --- | --- |
| Version, purpose and known limitations | […] |
| Source and build command in a fresh directory | […] |
| Package contents, dependencies and applicable licences | […] |
| ZIP name, external reference digest and computed SHA-256 | […] |
| Internal manifest and result of `verify` | […] |
| What connects the trusted digest to the publisher | […] |
| Rebuild, matching files and differences | […] |
| Conditions that would delay acceptance | […] |

## Installation, update and recovery record

| Action and command | Version before/after | Expected state | Actual state and evidence |
| --- | --- | --- | --- |
| Clean install and new process finding the first request | […] | Saved number and fields are accessible | […] |
| Snapshot before update | […] | Only the first request is in the snapshot | […] |
| Compatible update, lookup and new record | […] | Old record is accessible and a second is added | […] |
| Program rollback and exact replay | […] | Both records are accessible and no extra row is added | […] |
| Restore to a separate file | […] | Snapshot has one record and active file retains both | […] |
| Unsupported configuration | […] | Execution stops before changing working state | […] |

## Incident and runbook

Identifier […]. UTC time […]. Active version […]. Initial pending count […]. Symptom for the operator […]. Operational impact […]. Conditions that reproduce the defect […]. Local log path without user data […]. Observed JSON, exit code and independent lookup […]. Verified cause and pointer to evidence […].

| Runbook step | My conditions and commands |
| --- | --- |
| Record the signal and version | […] |
| Reproduce the initial state | […] |
| Verify the data independently | […] |
| Choose compatible rollback or a safe stop | […] |
| Verify the correction and neighbouring cases | […] |

## Release Notes and CHANGELOG

Release Notes for the operator […]. What changed and whether an action is required […]. Compatible versions […]. Known limitations […]. Post-activation verification […]. CHANGELOG entry with version, symptom and verified correction […].

## Postmortem, regression and decision

Why earlier checks missed the defect […]. Preventive action […]. Owner and review trigger […]. Residual risk […]. Retained technical limitation and next step […].

| Check | Version | Expectation | Observation, exit code and evidence |
| --- | --- | --- | --- |
| Targeted negative integrity control | […] | Detect the discrepancy | […] |
| Zero, one and two waiting jobs | […] | `false`, `true`, `true` | […] |
| Summary defect in the isolated teaching edition | […] | Mismatch only at one job | […] |
| Repeat diagnosis after rollback and correction | […] | Original request readable and summary correct | […] |
| Earlier 7 + 15 + 3 test methods | […] | Record suite results and count distinct methods separately | […] |

Decision [local acceptance / defer / clarify]. Evidence […]. Unverified properties […]. Repeated executions […]. Acceptance scope limited to these properties […].

## Transfer to another domain

Domain […]. First version and data […]. Compatible change […]. New record […]. Both records observed after program rollback […]. Difference between recovery snapshot and active data […]. Independent test or log […].
