# Worked log · Quality, access and failure

Method. Synthetic milliseconds cover registration and readback. Dispatch minutes use a separate model clock starting at commit. Replay the supplied outcomes with [the local Node.js runner](workshop-m5-model.mjs).

| Case | Observation | Requirement |
| --- | --- | --- |
| Q1 | The ineligible caller is excluded. 200 ms counts and 201 ms misses. The result is 5/6, about 83.3%. The 90% target is missed. | R8 |
| Q2 | The internal failure remains in the denominator. The result is 4/6, about 66.7%. The empty window is “no data”. | R8 |
| Q3 | The employee receives 403 with no record fields. The coordinator receives 200 and the record. Two `request.read` events contain outcomes `denied` and `ok`. | R10 |
| Q4 | Attempts at minutes 0, 5 and 15. Acknowledgement sets dispatch to `ACCEPTED`. The payload is `{"requestNumber":"R-101"}`. The record remains readable and the repair stays `CLOSED / tech-a / 3`. | R3, R4, R9, R10 |
| Q5 | No new attempt after the third rejection. The job stays `PENDING`. The alert is off at 19 minutes and on at 20. An empty queue and missing observations are distinct. | R9, R10 |
| Q6 | The uncertain outcome at minute 0 leaves the job `PENDING` and stops automatic retry. With no further evidence it stays pending. A confirmed receipt changes it to `ACCEPTED` with the attempt count still at one. | R3, R9 |

## Teaching incident · A readable request and a delayed notification

First, the coordinator opens the record by number. Then the team observes a `PENDING` job and an uncertain first attempt. Reconciliation shows that the provider accepted the message. The operator completes the job without another send. Until reconciliation, the count of attempts says nothing conclusive about acceptances. [D3 and D4](data-lab-example.en.md) leave different evidence. D3 rejects an equipment reference before saving, and D4 preserves the request version after a conflict. Both differ from a delay in an already saved dispatch.

## ADR-004 · Retry after explicit rejection

**Context.** R3 keeps the request readable during an outage, and I7 shows a possible duplicate after acknowledgement loss. A returned request number provides no evidence of dispatch.

**Decision.** Under R9, retry only after explicit rejection before acceptance. Allow up to three attempts. Reconcile uncertain outcomes with an operator. Keep repair and dispatch states separate under ADR-003.

**Alternative.** Automatically retry every failure. This reduces waiting for an operator but can repeat an action that already happened when the response was lost.

**Review.** If the provider adds a verifiable deduplication contract, rerun Q6 with a lost acknowledgement and count acceptances. Revisit the age threshold after measuring a running queue under load.
