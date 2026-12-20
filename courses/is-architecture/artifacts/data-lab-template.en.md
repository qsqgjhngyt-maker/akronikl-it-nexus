# Portfolio · Workshop data consistency

Add your ER diagram, state diagram and verification log. Use the [R5–R7 rules and exercise data](../workshop-state-case.en.md).

| Rule | Where it is checked | Observable result |
| --- | --- | --- |
| One operation key per reporter | … | … |
| Request and job commit together | … | … |
| Closure preserves the assignee | … | … |
| An operation from a stale view | … | … |
| A provider acknowledgement | … | … |
| Immutable equipment code and integer version | … | … |

Method …

Start with empty request and dispatch tables. Accounts and two equipment rows are ready. Carry state forward from D1 through D7.

| Case | Action | Prediction | Observation and requirement |
| --- | --- | --- | --- |
| D1 | Register `R-101` and fail the job write before commit. Retry with a valid job. | … | … |
| D2 | Resend `staff-a`'s `K-7` with the same data, then a different description. Use the same key under `staff-b` with a new number. | … | … |
| D3 | Submit a new request with a nonexistent equipment code. Check both tables. | … | … |
| D4 | Both views read version 1 of `R-101`. One assigns `tech-a`, the other proposes `tech-b` using the old version. Then `tech-a` submits closure with version 1. To isolate the assignment check, submit version 2 for new `R-102`, still at version 1. | … | … |
| D5 | Attempt closure as `tech-b` and then as `tech-a`. Check all three fields after each step. | … | … |
| D6 | Simulate provider failure and then a received acknowledgement of acceptance. Record the provided payload and compare the request fields. | … | … |
| D7 | Try to rename unused equipment `A-18` to `A-19` and try to set the closed request's version to 3.5. Check the records after both separate actions. | … | … |

Record a short architecture decision. Explain why repair and dispatch have separate lifecycles. Compare this with a single status field and name an observation that would lead you to revisit the decision.

In the conclusion, distinguish paper traces, SQLite runs and evidence needed for concurrent transactions in PostgreSQL.
