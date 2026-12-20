# Independent capstone project variants

Choose one card. For each scenario, record the starting data, expected result, command, restart state and verification decision. All inputs are synthetic. Exercise installation, update and recovery in separate directories.

## S. Service requests and an equipment summary

The operator needs a count of requests and pending jobs for one equipment code. Use `variants/service-desk/`, preserve R1–R4, and add a separate local summary. Read the file-backed SQLite data again after restarting. The existing input fields, relationships and one-field `requestNumber` external projection stay part of the contract.

| ID | Input and rule | Expected observation |
| --- | --- | --- |
| S-01 | `A-17` has a request and `A-18` has its own job | The summary for `A-17` includes only its data |
| S-02 | Known equipment without requests and an unknown code | The known item gives zero counts. The unknown code gives `unknown_equipment` |
| S-03 | Rerun the summary and perform exact registration replay | The summary reads data. Replay returns the original request number |

Choose an additional input of your own, such as another valid equipment code or a value that should give `invalid_equipment`. Preserve the control data, location of the fix, and verification that the summary left the database unchanged.

## B. Equipment booking

An employee reserves a specific teaching resource. Open `variants/booking/fixtures/cases.json` and use `scope-a` and `scope-b`. Fields `start` and `end` are integer minutes from 0 through 1440. The interval requires `start < end`. To launch, create a file with `python app.py --db demo.sqlite3 init`, submit one JSON object with `operation`, `resource`, `start` and `end` to `apply`, and run `list` in a separate process.

| ID | Input and rule | Expected observation |
| --- | --- | --- |
| B-01 | Intervals `[480,540)` and `[540,600)` for one resource | Both return `booked`. The shared endpoint is allowed |
| B-02 | Interval `[539,541)` on the same resource and on another resource | The first returns `overlap`. The second resource admits the booking |
| B-03 | Exact replay of `operation` and changed input with the same key | `replay` returns the earlier result. `operation_conflict` preserves the existing booking |
| B-04 | Reversed range, out-of-range values and an unknown resource | `invalid` or `unknown_resource`. The previous list is preserved |

Check another day boundary of your own. State the time unit, key scope, and how you checked both resources after restart. For a compatible release, propose a change that preserves the earlier edition's ability to read the data.

## E. Enrollment in a teaching session

The coordinator assigns seats. In `variants/education/fixtures/cases.json`, `class-a` seats two people and `class-b` seats one. Use the synthetic identifiers `learner-a`, `learner-b` and `learner-c`. Commands `init`, `apply` and `list` operate on the specified file. Send a JSON object with `action`, `student` and `session` to `apply`. Actions `enroll` and `cancel` use the active roster.

| ID | Input and rule | Expected observation |
| --- | --- | --- |
| E-01 | Late replay of one participant's enrollment in `class-a` | `replay` and exactly one occupied seat for the existing record |
| E-02 | Both seats are taken and a third participant asks for one | `full`, with earlier records still available |
| E-03 | Cancel an active record and retry the third enrollment | `cancelled` frees the seat. The next enrollment returns `enrolled` |
| E-04 | Cancel a missing record again or name an unknown session | `not_enrolled` or `unknown_session`. Seat availability is unchanged |

Verify independently that the same actions can have different states in different sessions. Add a test for `invalid`. Show a new process reading the saved roster and a clear reason for each refusal.

## Assessment criteria

| Criterion | Points | Evidence |
| --- | --- | --- |
| Requirements and plan | 20 | Goal, constraints and distinct rules trace to evidence |
| Working program | 30 | Clean launch, input validation, file-backed data, the central rule and error behavior |
| Checks and fix | 20 | Reproducible RED, the same check GREEN, a boundary case, and regression |
| Release and preservation | 20 | Repeat build, integrity, new state after update, preservation after rollback, and separate recovery |
| Defense | 10 | Repeatable demonstration, justified decision, response to an objection and limitations |

A complete project presents all five kinds of evidence. Review open mandatory criteria even when the total score is high. Supply the package location and a predictable clean-start sequence.
