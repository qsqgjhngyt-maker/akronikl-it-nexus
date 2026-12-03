# Worked example · Nexus Service Desk requirements agreement

Teaching example version 1. The document records synthetic inputs and a demonstrative paper-model outcome. Use the [same inputs](../workshop-case.en.md) to compare after your own attempt.

## Problem and stakeholders

After a lost response, the employee cannot tell whether a request was created. During a provider outage the workshop still needs to find saved requests and see the delivery state. The original statements describe operational outcomes. Interface details can be decided later.

| Source | Role | Expected outcome |
| --- | --- | --- |
| U1 | Employee | Receive a number and understand what a replay did. |
| U2 | Coordinator | Open the saved record after refreshing. |
| U3 | Dispatcher | Tell whether dispatch is waiting for acknowledgement during an outage. |
| U4 | Provider representative | Receive a number with the agreed scope of request data. |

## Agreed rules

| ID | Source | Observable rule |
| --- | --- | --- |
| R1 | U1, U2 | A saved request receives a number and is retrievable by the coordinator after refreshing. |
| R2 | U1 | The same key and fields from the same employee return the previous number. Changed fields under that pair produce an explicit rejection. A different employee's key is compared independently. |
| R3 | U3 | The saved record is available during provider unavailability. Dispatch remains pending until acceptance acknowledgement. |
| R4 | U4 | From the request contents, the provider receives only the number. |

| ID | What needs agreement | Owner and next step |
| --- | --- | --- |
| Q1 | Timing boundaries, conditions and acceptable limit for showing the number | A workshop representative and analyst agree on the start, end, conditions and limit. |
| Q2 | Acceptable wait for acknowledgement and conditions for retrying | The dispatcher and provider representative agree on the acknowledgement, waiting period and decision owner. |

## Demonstration run log

Request and dispatch tables start empty. The paper model assigns `R-101` to the first saved request and `R-102` to the second independent request. The state shown after each step is kept for later checks.

| Scenario | Requirement | Input and action | Prediction | Demonstration observation |
| --- | --- | --- | --- | --- |
| V1 | R1 | `staff-a`, `K-7`, `A-17`, “Unusual noise”. Save and find after refreshing. | Same number and equipment. | `R-101` returned. Its record shows `A-17` after refreshing. |
| V2a | R2 | Replay the V1 input with its request already saved. | Previous number, one record. | `R-101` returned. There is one record. |
| V2b | R2 | Change equipment to `A-18` for `staff-a` and `K-7`. | Explicit rejection, original record retained. | Conflict recorded. `R-101` still refers to `A-17`. |
| V2c | R2 | `staff-b` submits `A-18` with the same `K-7` and description. | New number for the different account. | `R-102` assigned to `A-18`. There are two records. |
| V3 | R3 | Start with saved `R-101`. Attempt delivery during the outage, then repeat the teaching action after recovery and receive acknowledgement. | Record available. Dispatch state changes after acknowledgement. | Record found during the outage and dispatch `PENDING`. After acknowledgement, dispatch `ACCEPTED`. The number stays the same. |
| V4 | R4 | Inspect the model of the accepted message from V3. | Number is the only request field. | Full message field list contains `requestNumber` with value `R-101`. |

A reviewer can reconstruct the starting conditions, action and observation for every row. The run checks concordance between the wording and the inputs. Real timings and the retry policy remain open. Acknowledged acceptance establishes the event within the provider model.
