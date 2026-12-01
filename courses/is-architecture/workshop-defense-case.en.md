# Capstone · Architecture decision and defense

Choose one option. Prepare an architecture description for the requester, builder and reviewer. Define your own acceptance criteria and run the checks. The [final lesson](lessons/architecture-defense.en.md) contains a worked example to open after your attempt.

## Option A · Nexus Service Desk

**Task.** Employees file equipment repairs, coordinators manage the record and technicians close the repair. An independent provider accepts notifications. Use the [original requirements](workshop-case.en.md), [interface contract](workshop-interface-case.en.md), [state rules](workshop-state-case.en.md) and [quality objectives](workshop-quality-case.en.md).

**Defense change.** The workshop wants separate notifications for the coordinator and the person responsible for the room. Decide how to distinguish the two dispatch states and scope retry. Explain which earlier guarantees must survive and what to revisit in ADR-003.

**Acceptance cases.** The same employee with the same key and input receives the original number. Changed input with the same key gives a conflict. Another employee's key is independent. Acknowledgement for one recipient leaves the other dispatch unresolved. During acknowledgement loss the record stays readable and sending is reconciled separately. A stale update preserves the current record.

**Runnable part.** Replay the existing I, D and Q scenarios as your baseline. Build a local model of your change and test its new boundary. Separate model results, database evidence and future HTTP tests in the report.

## Option B · Equipment reservations and checkout

**Task.** Workshop members reserve equipment ahead of time. Checkout staff check reservations and returns. Only one member can reserve a device for an overlapping interval. Adjacent intervals are allowed. Use a single date and time zone, with half-open intervals `[start, end)`.

**Defense change.** A new device must be checked out with a mandatory kit. Decide whether the kit is an independent resource or part of one operation. Compare integrity guarantees, history and the cost of cancellation.

**Acceptance cases.** For one device, 10:00–11:00 and 11:00–12:00 are allowed. The 10:30–11:30 interval conflicts with both. Another device may be booked at the same time. A partial failure leaves no confirmed half of a checkout. A cancelled slot becomes available and the cancellation remains in history.

**Runnable part.** Create a local booking and cancellation run. State whether the checks cover overlapping operations from two clients or sequential actions alone.

## Option C · Assignment submissions

**Task.** A learner saves a draft and then submits a separate attempt. A teacher reviews a specific attempt. The learner sees the result after it is published. Use fictional records. The system clock determines the deadline, and two clients follow the same response rules.

**Defense change.** The teacher returns an attempt for revision. Decide whether a revision is a new attempt or a version of the existing one. Defend how a grade remains linked to the version the teacher reviewed.

**Acceptance cases.** A draft remains available during a review failure. Replaying the same submission does not create a duplicate. A grade stays tied to the original revision. Before publication the learner sees review status without a grade. After publication the learner and assigned teacher can read it, and a different learner's request is denied. After the deadline, new submissions are refused and prior attempts remain readable.

**Runnable part.** Build a local state and permissions model with fictional roles. Demonstrate an allowed and a denied operation from the same initial state.

## Defense package

For any option, collect boundaries and responsibilities, requirements and constraints, C4 and a failure sequence, ER and states, a contract table, one decision with an alternative, a threat map, positive and negative checks and a teaching release and rollback plan. Compare an alternative using outcomes tied to a requirement. Keep editable sources and your own log. Identify each run's environment and limits. [Template](artifacts/defense-lab-template.en.md)
