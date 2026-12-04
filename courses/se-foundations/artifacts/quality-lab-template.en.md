# Evidence template. Checking Service Desk quality

Author [name]. Date [date]. Starter archive [version and SHA-256]. Fixed archive or sources [version and SHA-256]. Python [version]. SQLite [version]. OS and shell [environment]. Use anonymised paths to teaching files.

## Test plan

| Scenario | Requirement | File and initial state | Steps and expected observation | Evidence source |
| --- | --- | --- | --- | --- |
| M4-D01 | R1 | […] | Stored row, a new process and the exact number […] | [test name, output file] |
| M4-D02 | R2 | […] | Exact replay and a one-space difference […] | […] |
| M4-D03 | R3 | […] | Two different observations, independent history check […] | […] |
| Projection | R4 | […] | Keys inside `payload` […] | […] |
| M3 regression | R1–R4 | […] | Transaction, conflict, replay, observations and projection […] | […] |

## Defect entry

ID […]. Short description of the symptom […]. Requirement […]. Severity and rationale […]. Priority and rationale […]. Version and environment […]. Starting state and steps […]. Expected and actual results […]. Observation that distinguishes the suspected cause from an alternative […]. Modified file and smallest correction […]. Neighbouring case […]. Final status and evidence pointer […].

Create a separate entry for each defect. Preserve exact values in a form that shows trailing spaces, and include the relevant part of the observed output.

## Actual runs

| Edition | Suite and unchanged command | Distinct scenarios in the suite | Expected run result | Observed result and exit code |
| --- | --- | --- | --- | --- |
| M4 starter | New targeted tests […] | […] | RED on intended assertions | […] |
| Corrected | Same targeted tests […] | Same […] | GREEN | […] |
| Corrected | Existing M3 suite […] | […] | REGRESSION PASS | […] |
| Standalone check | Transfer or manual control […] | […] | […] | […] |

Distinct scenarios within the suite […]. Repeat executions of those scenarios […]. Conclusions supported by independent checks […]. Conditions still awaiting checks […].

## Debt register and change log

| Record type | ID and status | Consequence or purpose | Review trigger or evidence | Owner |
| --- | --- | --- | --- | --- |
| Technical debt | […] | […] | […] | […] |
| Correction | […] | […] | […] | […] |
| Open request or risk | […] | […] | […] | […] |

## Decision and limits

Reviewer […]. Criterion […]. Evidence […]. Decision [local acceptance / correction required / awaiting confirmation]. Scope [local CLI, file-backed SQLite, simulated observation]. Open questions and conditions for revisiting the decision […].

## Independent transfer

Scenario in another domain […]. Requirement […]. Initial state and synthetic input […]. Precise red test […]. Smallest correction […]. Green rerun of the same test […]. Control for earlier working behaviour and conclusion […].
