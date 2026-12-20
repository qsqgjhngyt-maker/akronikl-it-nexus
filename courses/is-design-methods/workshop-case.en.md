# Inputs · Workshop request interviews

A training workshop tracks equipment repairs. An employee registers a case. A coordinator finds the request by number and assigns the work. A dispatcher monitors delivery. An independent provider accepts notifications. All actors and data are fictional. Interviews and checks can be carried out on paper or in a spreadsheet.

## Interview statements

| ID | Stakeholder | Initial statement | Clarification from the interview |
| --- | --- | --- | --- |
| U1 | Employee | “I need the number quickly. If the reply goes missing, I submit it again.” | Expects the previous number for the same account and the same data. Expects an explicit rejection when equipment changes under the same key. Another employee may use their own matching key. |
| U2 | Coordinator | “After refreshing, I need to find the work that has already been accepted.” | Needs to find the saved request by the assigned number. The retrieved record must refer to the same equipment. |
| U3 | Dispatcher | “The workshop should keep working if the provider is temporarily unavailable.” | The saved request remains available. The notification waits for acceptance acknowledgement. Acceptance is recorded once acknowledged. |
| U4 | Provider representative | “The request number is enough for the message.” | Only the number from the request contents crosses the boundary. The equipment code and description remain inside the service. |

The words “quickly” and “temporarily” leave two open questions. Q1 asks when timing for the displayed number starts and ends, under what conditions and what limit is acceptable. Q2 asks how long delivery acknowledgement may wait and who sets the retry conditions. The limits, measurement method and retry policy require agreement.

## Agreed teaching baseline

| ID | Workshop rule |
| --- | --- |
| R1 | A saved request receives a number. The coordinator can find it by number after refreshing. |
| R2 | The same account, key, equipment code and description produce the same number. Changed fields under the same key for the same employee are rejected. Another employee can use the same key independently. Fields are compared exactly in the model. |
| R3 | The saved request remains available while the provider is down. Delivery waits until acceptance is acknowledged. Reading the message is outside the scope of this check. |
| R4 | The provider receives only the number from the request contents. The equipment code and description remain inside the service. |

Use `A-17` and `A-18`, the accounts `staff-a` and `staff-b`, the key `K-7` and the description “Unusual noise”. `R-101` is an acceptable number for the first saved request in the paper model. Select initial records before running the model and log observations after each operation.

## Lab inputs

| ID | Starting state and action | What to record |
| --- | --- | --- |
| V1 | Start with an empty model. Register `A-17` as `staff-a` using `K-7`. Refresh the coordinator view and find the request by its assigned number. | Number and equipment before and after refreshing. |
| V2 | After V1, replay the same input. Use `staff-a` and `K-7` again with `A-18`. Then register `A-18` as `staff-b` using `K-7` and the same description. | Returned numbers, explicit rejection on conflict and the records after each action. |
| V3 | Start with the first request and a pending notification. The provider is unavailable. Attempt dispatch and look up the request, then receive acknowledgement after the provider recovers. | Request availability, dispatch status before and after acknowledgement, and the limits of the observation. |
| V4 | Look at the message the provider received in V3. | Exact list of request fields sent to the provider. |

A model observation demonstrates the stated rule for these inputs. Actual latency and reliability of a real service call for separate measurement.
