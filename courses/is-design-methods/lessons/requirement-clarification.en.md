# Turn a wish into a requirement

**Outcome.** Write a functional requirement with an observable result, distinguish a quality requirement from a constraint, and record an unresolved condition as a question. Use your [stakeholder map](domain-stakeholders.en.md) as a starting point.

## Break down the customer's statement

The coordinator says, “The number must appear quickly, even if the notification is delayed.” The sentence combines three observations. The employee receives a number. The coordinator finds the saved record. The dispatcher sees the delivery state. “Quickly” still requires agreement and measurement. Split the statement into conditions that can each be checked.

A **functional requirement** describes observable system behaviour, such as finding a saved request. A **quality requirement** specifies how well that behaviour must be performed under agreed conditions. One possible measure is the time between submitting the form and seeing the number. A **constraint** sets a mandatory boundary on the solution. For example, only the request number can be passed to the provider from the request contents.

Compare “Records always open instantly” with “After refreshing, the coordinator finds the saved request by number.” The first needs conditions, a measurement method and a limit. The second can be checked immediately by taking the assigned number, refreshing the view and finding the matching record. Both statements are useful at different stages of agreement.

## Record the role, condition, action and outcome

Take one confirmed incident. In the registration step the employee gets the number after the save. In a separate step the coordinator refreshes and looks up the record. State what exists before the action and what an observer sees afterwards. Keep the interview source so you can revisit the stakeholder's words if a detail is disputed.

| Item | How to check | Status |
| --- | --- | --- |
| R1. A saved request receives a number. The coordinator finds its record by number after refreshing. | Compare the number and equipment before and after refreshing. | Confirmed by U1 and U2 |
| R3. While the provider is down, the saved request remains available. Delivery waits for acceptance acknowledgement. | Open the record and read the dispatch state as separate checks. | Confirmed by U3 |
| R4. Only the request number from the request contents goes to the provider. | Inspect the list of transmitted fields. | Confirmed by U4 |
| Q1. How fast and under what conditions must the number appear? | Agree on measurement start, end, conditions, method and limit. | Open question |

```mermaid
flowchart TD
    accTitle: Clarifying the request for a number
    accDescr: The statement leads to a role and an event, then an observable outcome. The confirmed behaviour can be tested. The time limit remains open for agreement.
    A[Number needed quickly] --> B[Role and event]
    B --> C[Observable outcome]
    C --> D[Behaviour confirmed]
    C --> E[Time limit open]
```

## Clarify retries through three cases

“Retry never creates a duplicate” leaves the scope of the rule unclear. Use `staff-a`, `K-7`, `A-17` and the description “Unusual noise”. After the initial save, an exact replay by `staff-a` returns the previous number. If that employee changes the equipment to `A-18` under the same key, they get an explicit rejection. The employee `staff-b` may use `K-7` independently. These cases check different parts of R2.

The weak requirement “compare the same equipment” leaves out the description. A retry with the same equipment code and a changed description conflicts just as a changed code does. Check both parts of the input against the [case rules](../workshop-case.en.md) and describe the outcome for each change in input.

Agree on measurement conditions before approving a quality requirement. For example, the client can measure the interval between form submission and showing the number. Ask whether replays and lost responses belong in the sample. Ask the customer to set a limit and determine how provider outages are counted. Until the measure, limit and sample are known, keep Q1 open with an owner and a discussion date.

## Self-check

1. Rewrite “The number must appear quickly” as two items. Describe observable behaviour in one and the quality decision in the other.
2. Write the outcome for the same account and key with a changed description. Explain which part of R2 determines it.
3. Propose a check for R4. What would the tester see and where?

<details>
<summary>Review the concept</summary>

Identify the role, the situation before the action and the observable outcome. List the measurements that still need agreement separately.

</details>

<details>
<summary>Hint for the exercise</summary>

For a replay, compare the account, key and both request fields. For a constraint, list the fields at the transfer boundary.

</details>

<details>
<summary>Compare after your attempt</summary>

The behaviour is showing the number for a saved request. The quality decision covers measurement start and end, conditions and acceptable time. Changing the description under the same account and key produces a conflict. For R4, inspect the fields received by the training provider. The number is present and equipment code and description are absent.

</details>

## Portfolio practice

### Assignment and inputs

Use U1 and U3 from the [workshop statements](../workshop-case.en.md). Write requirements for a replay and behaviour during provider unavailability. Leave Q1 and Q2 open. Use the approved workshop rules as constraints for your wording.

### What to prepare

Write two requirement entries with an ID, source, starting state, action and observable outcome. Add a separate list of open questions with the role responsible for each answer and a next action.

### How to verify

The three input variations for R2 give distinguishable outcomes. R3 covers both request availability and pending delivery. The reviewer can point to the time limit and retry policy that still need agreement.

<details>
<summary>Hint 1</summary>

Make a table of state before the action, the action itself and the state afterwards. Keep request state and delivery state separate.

</details>

<details>
<summary>Hint 2</summary>

Change one thing at a time. First replay the same input. Then change the input under the same account. Finally consider another account.

</details>

<details>
<summary>Compare after your attempt</summary>

R2 returns the previous number on an exact replay, explicitly reports a conflict when fields change under the same key, and scopes key comparison to the account. R3 keeps the record retrievable during an outage and delivery pending until acknowledgement. Q1 asks for the metric and limit for displaying the number. Q2 asks about how long to wait and under what conditions to retry.

</details>

Transfer the method to issuing a certificate. The customer asks to “issue the document quickly even when printing is unavailable”. Write one observable requirement, one question about timing and one question about what counts as issuing the document. [Next lesson](acceptance-traceability.en.md)
