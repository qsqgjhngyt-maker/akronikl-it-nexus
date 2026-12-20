# Worked log · Data and states

Method. Sequential replay using in-memory SQLite with Node.js 24. The [module brief](../workshop-state-case.en.md) defines the initial data. Both views capture the same version before the first assignment.

| Case | Observation | Requirement |
| --- | --- | --- |
| D1 | A state constraint rejects the job insert. Rollback leaves 0 requests and 0 jobs. A valid retry saves `R-101 / NEW / 1` and one `PENDING` job. | R1, R7 |
| D2 | The exact `staff-a` retry returns `R-101`. The changed description conflicts. There is still one request and one job before `staff-b` files `R-102`. | R2 |
| D3 | The foreign key rejects unknown equipment. Both tables still contain two rows. | R7 |
| D4 | The first assignment updates one row. The second assignment and closure using version 1 both conflict, preserving `R-101 / ASSIGNED / tech-a / 2`. A version mismatch also preserves `R-102 / NEW / 1` with no assignee. | R5, R6 |
| D5 | `tech-b` is rejected and the record stays `ASSIGNED / tech-a / 2`. `tech-a` closes it, giving `CLOSED / tech-a / 3`. | R5, R6 |
| D6 | Provider failure leaves the job `PENDING`. A received acknowledgement changes it to `ACCEPTED`. Both dispatch calls pass only `{"requestNumber":"R-101"}`. The request stays `CLOSED / tech-a / 3`. | R3, R4, R7 |
| D7 | The trigger rejects renaming unused `A-18`. The `STRICT` table rejects a fractional version. Both equipment codes and `CLOSED / tech-a / 3` remain. | R6, R7 |

In D4 both reads capture the same version. The attempted closure isolates the version check because the other closure conditions hold. Concurrent writes and PostgreSQL isolation require a separate two-connection run. The [module 3 scenario I7](interface-lab-example.en.md) covers a lost acknowledgement.

## ADR-003 · Separate repair and dispatch states

**Context.** R3 requires requests to remain readable during provider failure. R5 preserves closed repairs in the history. A provider may accept the message later.

**Decision.** Store repair state and version on the request, and dispatch state on the linked job. Commit both rows together on registration. Send only the request number to the provider.

**Alternative.** One field would simplify the card but would need to encode combinations. Replacing `CLOSED` with `ACCEPTED` would erase the current repair state.

**Verification and review.** D1 checks joint commit and D6 confirms independent states. Reconsider the one-job-per-request relation and retry rules if one repair must notify several independent recipients.
