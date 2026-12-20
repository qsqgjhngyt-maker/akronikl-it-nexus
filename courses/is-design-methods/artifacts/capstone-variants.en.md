# Independent capstone briefs

Choose one brief and complete the [worksheet](capstone-lab-template.en.md). Submit a technical assignment and SRS, a process model, a data model, an interface mock-up, a traceability matrix and a record of what you tested. Defend a failure path and analyse a change.

## A. Media lab requests

A coordinator receives digitisation and editing requests. Urgent work requires clearance. Requesters see the status. The coordinator and assigned staff can open files.

| ID | Author | Recording | Service | State |
| --- | --- | --- | --- | --- |
| SD-11 | U3 | REC-08 | Digitise | In progress |
| SD-12 | U3 | REC-08 | Edit | Queued |
| SD-13 | U9 | REC-08 | Digitise | Completed |

- SD-R1. If author, recording and service match an active request, review it for duplication before queueing.
- SD-R2. Rejecting an urgent assignment for missing clearance preserves its queue state.
- SD-R3. Verify status and file access separately.
- SD-CR. The lab lead requests file access for a deputy. Clarify purpose, expiry and access limits.

Show the assignment flow, access matrix and assignee mock-up. Check a possible duplicate, a different service and a denied file request.

<details>
<summary>Hint 1. Separate the permissions</summary>

Record who can see the request and who can open its file.
</details>

<details>
<summary>Hint 2. Find an edge case</summary>

Reuse the request inputs with a different state and check the queue after a denied assignment.
</details>

## B. Resource bookings

A training centre books studios and equipment. Confirmed intervals for the same resource can meet at a boundary. Use local site time for all records.

| ID | Resource | Time | State |
| --- | --- | --- | --- |
| BK-21 | ST-A | 10:00–11:00 | Confirmed |
| BK-22 | ST-A | 11:00–11:30 | Requested |
| BK-23 | ST-B | 10:30–11:30 | Requested |

- BK-R1. The interval must be non-empty and cannot overlap another confirmed booking for that resource.
- BK-R2. A rejected move preserves the original booking.
- BK-R3. The shared timetable shows free intervals without participant names.
- BK-CR. The operator requests a ten-minute break after each ST-A booking. Evaluate the impact on the existing timetable.

Deliver an interval constraint and rescheduling mock-up. Check adjacent bookings, different resources, overlap, zero duration and concurrent approvals.

<details>
<summary>Hint 1. Draw a timetable</summary>

Mark starts, ends and states on a separate timeline for each resource.
</details>

<details>
<summary>Hint 2. Repeat the observation</summary>

Reopen the original booking after a move attempt and compare its fields.
</details>

## C. Lab enrolment

Class C-A has two places. The records show the instant before a second approval. Find out why S03 is waiting while S04 requests the last place. Clarify who decides the priority.

| ID | Class | Learner | State |
| --- | --- | --- | --- |
| ED-31 | C-A | S02 | Enrolled |
| ED-32 | C-A | S03 | Waiting since 09:00:00 |
| ED-33 | C-A | S04 | Requests final place |
| ED-34 | C-B | S02 | Applied to another class |

- ED-R1. Enrolments cannot exceed class capacity.
- ED-R2. Concurrent approvals follow the agreed priority. The log shows the outcome.
- ED-R3. After a withdrawal the coordinator sees a candidate to invite. Learners see their own applications only.
- ED-CR. The coordinator proposes priority for graduating students. Clarify eligibility, ties and existing applications.

Deliver a capacity model, a flow for assigning and releasing a place, and a status mock-up. Check the last place, access to another record and class independence.

<details>
<summary>Hint 1. Separate the entities</summary>

Distinguish a place, an application and a position on the waitlist.
</details>

<details>
<summary>Hint 2. Reproduce contention</summary>

Try two approval orders and compare the enrolment count and the final application states.
</details>

## Review criteria

Trace all three requirements to observable outcomes. Show what survives a rejected action and which checks would change if the proposal were accepted. Then use the [review guide](capstone-variants-review.en.md).
