# What happens when a request is retried

**Outcome.** Distinguish a confirmed failure from uncertainty and predict what repeat registration does. Bring the [API contract](interface-contracts.en.md) and R2 from the [workshop brief](../workshop-case.en.md).

## Reconstruct events after a lost response

An employee presses Send. The client fails to receive a response in time. This tells us only that the acknowledgement did not arrive. The server could still have stored nothing or could have assigned a number. Starting a new operation loses the relation to the first click and can create a duplicate.

**Idempotency** here means that an exact retry of one intent under the same employee and key preserves one result in the store. A 201 on creation and a 200 on replay can both be correct while the stored number and row counts stay the same. HTTP alone offers no such guarantee for POST. The workshop specifies it in a separate contract.

```mermaid
sequenceDiagram
    accTitle: Response lost after joint commitment
    accDescr: R-101 and a job already exist. The client sees no response. An exact retry with the same actor and key finds the previous result.
    participant C as Client
    participant A as API
    participant S as Store
    C->>A: K-7, A-17, noise
    A->>S: Save both records
    S-->>A: R-101 saved
    A--x C: Response lost
    C->>A: Exact retry
    A->>S: Find the key pair
    S-->>A: Fields match
    A-->>C: 200, R-101
```

**History 1 · The store committed.** Read the diagram from top to bottom. The server saved the actor and key association, request `R-101` and its job. Contacting the provider is separate work. After the response is lost, the client sees a timeout while one request and one job remain in the teaching store. The exact retry finds the pair, compares values and returns `200` with `R-101`. Two HTTP calls produced one request record.

**History 2 · The joint save did not commit.** The first attempt reaches the server, but the save fails. In I5 the teaching model returns `503 save-failed` and checks that no record exists. For comparison, imagine that this response also gets lost on the way back. Both cases then look like timeouts to the client. Inside the service, the rollback leaves neither a request, a job nor a saved actor and key pair.

```mermaid
flowchart TB
    accTitle: Response lost after rollback
    accDescr: Joint commitment fails, leaving no request or job. After recovery, the exact retry finds no old result and creates the first request and job.
    FIRST["First request K-7"]
    FAIL["Rollback<br/>0 requests, 0 jobs"]
    LOST["503 response lost"]
    AGAIN["Same request after recovery"]
    CREATE["201 and R-101<br/>1 request, 1 job"]
    FIRST --> FAIL
    FAIL -.-> LOST
    LOST --> AGAIN
    AGAIN --> CREATE
```

**After rollback.** A lost reply does not change the store. When saving works again, the exact retry finds no result for the pair and commits the first request. The response is `201` for creation. I5 itself checks rollback and creation after recovery. Losing the `503` is an extra condition of this thought experiment.

| Moment | History 1 · Commit | History 2 · Rollback |
| --- | --- | --- |
| Client receives no response | Sees a timeout | Sees a timeout |
| Store before retry | 1 request, 1 job, key pair exists | 0 requests, 0 jobs, key pair absent |
| Exact retry after recovery | `200`, existing `R-101` | `201`, newly created `R-101` |
| Store after retry | Same 1 request and 1 job | First request and job now exist |

A new key after a timeout breaks the link to the original pair. In history 1 the server can treat it as a new intent and save another request. Reuse the original key while resolving uncertainty and record the observed result. Use a new key for a new intent.

## Check key, actor and fields separately

| Repeat after R-101 is saved | Result | Requests and jobs |
| --- | --- | --- |
| `staff-a`, `K-7`, `A-17`, “noise” | 200 and existing `R-101` | 1 and 1 |
| `staff-a`, `K-7`, `A-18`, “noise” | 409, key conflict | 1 and 1 |
| `staff-b`, `K-7`, `A-17`, “noise” | 201 with its own number | 2 and 2 |

The key scope is the pair of trusted actor and key. Compare the two parsed field values without transformation. Changing JSON field order preserves the values; adding a space inside the description changes one. The teaching contract retains stored key associations throughout the exercise.

In a real store, looking up a key and preventing simultaneous insertions must agree. A sequential memory check demonstrates the rules, while two concurrent clients could both see no prior row before either inserts. [M4](atomic-updates.en.md) covers the uniqueness constraint and transaction for the save.

### Compare two almost identical bodies

Suppose the original body was `{"equipmentCode":"A-17","description":"noise"}`. The body `{"description":"noise","equipmentCode":"A-17"}` only changes the order. Both values still match after parsing, so replay returns `200`. The body `{"equipmentCode":"A-17","description":"noise "}` adds a space to a value. The parsed description differs, so the same pair returns `409`. The original request and job are unchanged. Compare these two checks in I2 and I3.

## Challenge an assumption

Write “zero records” in the log immediately after a timeout, then follow the arrows to the store. Which observation would justify zero? A controlled rollback followed by a store check in the lab is one example. In a client log after a lost response, record “no acknowledgement received” and the result of the follow-up check.

## Check your understanding

1. Why does an exact retry return the same number even though its status differs?
2. A second employee uses the same key. Should they get R-101? Which rule applies?
3. What happens if a repeat uses the same key with a different description?

<details>
<summary>Hint</summary>

Write the pair used to find a result. Then compare the intent with the stored fields.

</details>

<details>
<summary>Hint 2 · Count records before replay</summary>

For each timeout, write the number of requests and jobs you expect in the store. Then decide whether there is an existing result for the operation to return.

</details>

<details>
<summary>Compare after an attempt</summary>

The status distinguishes a creation from a replay. The idempotent result is one stored request and one job. The other employee has a different pair and can create a separate record. Changed fields for a prior pair give 409 and preserve the original row.

</details>

## Practice

### Assignment and inputs

Fill in results for a lost response and a joint save that fails before commit. In each case decide when the retry sees 200 or 201. Transfer the rule to booking a classroom. Which pair scopes an operation retry, and why does it leave the separate overlap check unresolved?

### What to prepare

A log for two registration paths and a separate sketch for the two requests for a room. For each path, record the key, the commit outcome, the replay response, and the record count before and after replay.

### How to verify

Replay recognises the existing operation only within its key scope. After a lost response, replay preserves the record count. The overlapping-booking case tests the resource and time constraint separately.

<details>
<summary>Hint 1</summary>

Pause both traces immediately before replay. Record what can be read from storage at each point.

</details>

<details>
<summary>Hint 2</summary>

Before comparing responses, note whether the key-to-result mapping persisted. For different teachers, separately compare what the two bookings share.

</details>

<details>
<summary>Worked main task after your attempt</summary>

A response lost after commit leaves a request and its key-to-number mapping. Repeating the same input returns `200` and the previous number. A failure before commit leaves no new rows, so retrying after the cause is addressed can produce `201`. These are different starting states even if the client initially sees the same timeout.

</details>

### Transfer · Booking the same interval

Two instructors request the same room at the same time. After a timeout, the first tries again with the original key. The second uses a key of their own. Trace each request and predict the number of bookings. Identify which check returns a saved result and which prevents overlapping bookings.

<details>
<summary>Transfer hint</summary>

For the first check, compare the person, key and original field values. For the second, name the shared constraint that applies to both instructors.

</details>

<details>
<summary>Compare after an attempt</summary>

An exact retry by the first instructor returns the saved booking after commitment, or can create the first booking after rollback if the room is still free. The second instructor has a separate pair and intent. The overlap rule must reject another intent if the room is already occupied. It applies even when the keys differ. For concurrent requests the overlap check and save must agree in the store. This transfer states a requirement to check and provides no evidence of concurrent behavior.

</details>

## Sources

- IETF, RFC 9110. Compare method idempotency with the agreement for a particular operation. [Idempotent Methods, § 9.2.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)

[Next · How to handle an integration failure](async-notifications.en.md)
