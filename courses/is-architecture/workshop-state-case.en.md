# Workshop · Data and states

This module continues the [workshop request service](workshop-case.en.md) and its [integration contract](workshop-interface-case.en.md). Requirements R1–R4 still apply. Employees file requests, a coordinator assigns technicians and the assigned technician completes the repair. Use fictional data and fixed example times. The runnable option uses an in-memory SQLite database.

| ID | Additional rule |
| --- | --- |
| R5 | A request starts in `NEW` at version 1, with no assignee. A coordinator can move it to `ASSIGNED` by selecting an existing technician. Only the assigned technician can move it from `ASSIGNED` to `CLOSED`. Closed requests and their assignees remain in the history. |
| R6 | Each successful assignment or closure increments the request version by one. An update with a stale version returns a conflict and preserves the current record. |
| R7 | A request always identifies its reporter and existing equipment. The equipment code is immutable. Registration creates one pending dispatch job. An acknowledgement of acceptance changes the dispatch job alone. |

Use employees `staff-a` and `staff-b`, coordinator `coord` and technicians `tech-a` and `tech-b`. Use equipment `A-17` and `A-18`. The first request uses key `K-7`, description “noise” and number `R-101`.

Commit the request and dispatch job in one transaction. The version belongs to the request and is stored as an integer. An equipment record keeps its original code even before any request refers to it. The provider receives only `{"requestNumber":"R-101"}` under the module 3 contract. Acceptance may precede or follow closure. Reassignment, cancellation, reopening and limits on repeated repairs are left for a later extension.
