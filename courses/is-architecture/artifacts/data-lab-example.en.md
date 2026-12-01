# Worked log · Data and states

Method. Sequential replay using in-memory SQLite with Node.js 24. The [module brief](../workshop-state-case.en.md) defines the initial data. Both views capture the same version before the first assignment.

| Case | Observation | Requirement |
| --- | --- | --- |
| D1 | A state constraint rejects the job insert. Rollback leaves 0 requests and 0 jobs. A valid retry saves `R-101 / NEW / 1` and one `PENDING` job. | R1, R7 |
| D2 | The exact `staff-a` retry returns `R-101`. The changed description conflicts. There is still one request and one job before `staff-b` files `R-102`. | R2 |
| D3 | The foreign key rejects unknown equipment. Both tables still contain two rows. | R7 |
| D4 | The first assignment updates one row. The second with version 1 conflicts. The record remains `ASSIGNED / tech-a / 2`. | R5, R6 |
| D5 | `tech-b` is rejected and the record stays `ASSIGNED / tech-a / 2`. `tech-a` closes it, giving `CLOSED / tech-a / 3`. | R5, R6 |
| D6 | Provider failure leaves the job `PENDING`. Acceptance changes it to `ACCEPTED`. Both dispatch calls pass only `R-101`. The request stays `CLOSED / tech-a / 3`. | R3, R4, R7 |

In D4 both reads capture the same version. The model orders the writes and verifies rejection of a stale version. Concurrent writes and PostgreSQL isolation require a separate two-connection run. A retry after a lost provider acknowledgement remains a separate case from the first module.
