# What happens when a request is retried

**Outcome.** Distinguish a confirmed failure from uncertainty and predict what repeat registration does. Bring the [API contract](interface-contracts.en.md) and R2 from the [workshop brief](../workshop-case.en.md).

## Reconstruct events after a lost response

An employee presses Send. The client fails to receive a response in time. This tells us only that the acknowledgement did not arrive. The server could still have stored nothing or could have assigned a number. Starting a new operation loses the relation to the first click and can create a duplicate.

**Idempotency** here means that an exact retry of one intent under the same employee and key preserves one result in the store. A 201 on creation and a 200 on replay can both be correct while the stored number and row counts stay the same. HTTP alone offers no such guarantee for POST. The workshop specifies it in a separate contract.

```mermaid
sequenceDiagram
    participant C as Client staff-a
    participant A as Request API
    participant S as Store
    C->>A: K-7, A-17, noise
    A->>S: Save request and job
    S-->>A: Commit R-101
    A--x C: Response is lost
    C->>A: Same K-7, A-17, noise
    A->>S: Find pair staff-a and K-7
    S-->>A: Matching fields and R-101
    A-->>C: 200, existing R-101
```

## Check key, actor and fields separately

| Repeat after R-101 is saved | Result | Requests and jobs |
| --- | --- | --- |
| `staff-a`, `K-7`, `A-17`, “noise” | 200 and existing `R-101` | 1 and 1 |
| `staff-a`, `K-7`, `A-18`, “noise” | 409, key conflict | 1 and 1 |
| `staff-b`, `K-7`, `A-17`, “noise” | 201 with its own number | 2 and 2 |

The key scope is the pair of trusted actor and key. Compare the two parsed field values without transformation. Changing JSON field order preserves the values; adding a space inside the description changes one. The teaching contract retains stored key associations throughout the exercise.

In a real store, looking up a key and preventing simultaneous insertions must agree. A sequential memory check demonstrates the rules, while two concurrent clients could both see no prior row before either inserts. [M4](atomic-updates.en.md) covers the uniqueness constraint and transaction for the save.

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
<summary>Compare after an attempt</summary>

The status distinguishes a creation from a replay. The idempotent result is one stored request and one job. The other employee has a different pair and can create a separate record. Changed fields for a prior pair give 409 and preserve the original row.

</details>

## Practice

Fill in results for a lost response and a joint save that fails before commit. In each case decide when the retry sees 200 or 201. Transfer the rule to booking a classroom. Which pair scopes an operation retry, and why does it leave the separate overlap check unresolved?

## Sources

- IETF, RFC 9110. Compare method idempotency with the agreement for a particular operation. [Idempotent Methods, § 9.2.2](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)

[Next · How to handle an integration failure](async-notifications.en.md)
