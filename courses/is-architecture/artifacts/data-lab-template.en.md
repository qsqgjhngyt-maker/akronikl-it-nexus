# Portfolio · Workshop data consistency

Add your ER diagram, state diagram and verification log. Use the [R5–R7 rules and exercise data](../workshop-state-case.en.md).

| Rule | Where it is checked | Observable result |
| --- | --- | --- |
| One operation key per reporter | … | … |
| Request and job commit together | … | … |
| Closure preserves the assignee | … | … |
| An operation from a stale view | … | … |
| A provider acknowledgement | … | … |

Method …

Start with empty request and dispatch tables. Accounts and two equipment rows are ready. Keep state from D1 through D6.

| Case | Action | Prediction | Observation and requirement |
| --- | --- | --- | --- |
| D1 | Register `R-101` and fail the job write before commit. Retry with a valid job. | … | … |
| D2 | Resend `staff-a`'s `K-7` with the same data, then a different description. Use the same key under `staff-b` with a new number. | … | … |
| D3 | Submit a new request with a nonexistent equipment code. Check both tables. | … | … |
| D4 | Copy one request version into two views. The first assigns `tech-a` and the second submits `tech-b` with its original version. | … | … |
| D5 | Attempt closure as `tech-b` and then as `tech-a`. Check all three fields after each step. | … | … |
| D6 | Simulate provider failure and then acceptance. Record the provided payload and compare the request fields. | … | … |

In the conclusion, distinguish paper traces, SQLite runs and evidence needed for concurrent transactions in PostgreSQL.
