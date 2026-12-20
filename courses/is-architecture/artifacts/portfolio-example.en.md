# Worked portfolio · Workshop request service

## Model

The team owns the browser interface, requests API, PostgreSQL and dispatcher. Employees register requests and coordinators look them up by number. The provider receives the number. The remaining request data stays in the store. The [C1 view](../lessons/system-context.en.md) and [C2 view](../lessons/container-responsibilities.en.md) represent the same boundary.

| C1 relationship | Corresponding path on C2 |
| --- | --- |
| Employee → service | Employee → web interface → API → store |
| Coordinator → service | Coordinator → web interface → API → store |
| Service → provider | Dispatcher → provider |

## ADR-001 · Return the number after recording the request

**Status.** Accepted in the teaching model.

**Conditions.** The number acknowledges a saved record and helps the user continue. The provider can be unavailable. A retry after a lost response should preserve the original number. See R1–R4 in the [project brief](../workshop-case.en.md).

**Alternatives.** In A, the server saves and then waits for the provider. This simplifies the first path, but a timeout delays the number and lost dispatch work needs separate recovery. In B, a transaction commits both the request and its job, and a background process handles sending.

**Decision.** Use B so provider unavailability does not stop the user getting a number. Uniqueness of the employee–key pair is enforced in the store. The only request field shared with the provider is the number. Record provider acceptance after its acknowledgement.

**Consequences.** Dispatch jobs can be retried. A separate process, dispatch delay and duplicate-notification risk after a lost acknowledgement now need attention. Track the age of the oldest pending job. Revisit the decision if there is a measurable delivery deadline or provider acknowledgement must precede returning the number.

## Walkthrough

The model starts with empty tables. The first number is `R-101`. Each resubmission keeps the same description.

| Case | Action | Result under the model's rules | Requirement |
| --- | --- | --- | --- |
| F1 | `staff-a` files `A-17` with `K-7`, and the coordinator reopens it | One number `R-101`. Lookup works. Dispatch is pending | R1 |
| F2 | `staff-a` retries the same operation | The same `R-101`. There is still one request and one job | R2 |
| F3 | `staff-a` sends `A-18` with `K-7` | Explicit conflict. `R-101` still records `A-17` | R2 |
| F4 | The provider reports unavailable while dispatching `R-101`. The coordinator opens it | `R-101` is readable and dispatch is pending | R1, R3 |
| F5 | The next cycle receives an acceptance acknowledgement | Provider receives `R-101`. One request remains and dispatch is accepted | R3, R4 |

This checks an execution model. When a provider reply goes missing, the log still says “pending”. A second send could duplicate a message. Verifying safe retries after a timeout requires a contract and a test with that provider.

## Transfer to classroom booking

An operation retry is scoped to the instructor–key pair. Scheduling also needs a separate overlap check for bookings of the same room. Confirm a booking to the instructor after it commits in the system that owns the room schedule.
