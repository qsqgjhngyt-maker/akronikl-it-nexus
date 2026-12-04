# Software development models

**Outcome.** You will distinguish sequential, iterative, and incremental ways to organize development. Given a project timeline, you will identify where a team refined an existing result, where it added a working capability, and how it gathered feedback.

## One team, two questions about the work

Imagine a workshop where staff report equipment problems. The first Nexus Service Desk teaching slice validates request fields and says whether the request is ready to save. Saving and issuing a number will come later. To decide what to do first, the team asks two questions. When can we test our understanding of the task? What working capability will the user gain in the next slice?

A product life cycle runs from the original idea through maintenance and retirement. A **development model** describes how stages, feedback, and delivery fit together. A **working method** specifies team practices such as short planning cycles, joint code review, or limits on open work. For example, the team can review code in both a sequential project and a project that works in short cycles.

## Sequential development and the cost of going back

In a sequential model, the team first agrees on requirements and the design, then implements the agreed scope and runs acceptance checks. Each stage has an outcome the team can confirm before moving on. For example, reviewers can confirm what “ready to save” means before other parts of Service Desk rely on that state.

This arrangement helps when requirements are stable, dependencies are understood, and boundaries must be approved before work starts. The team can revisit a decision. Suppose the operator interprets a blank description differently after implementation. The requirement, check, and explanation must change, and sometimes the demonstration must change as well. The number of dependent decisions and checks raises the cost of a late change. Testing the assumption earlier affects less work.

## Iterations and increments in the same example

An **iteration** is a cycle in which the team tests or improves a chosen solution. Imagine an existing form with a working field check. A novice submits a blank description during a walkthrough and gets a generic refusal. The team clarifies the message so the person knows which field to fill in, then reruns the same scenario. The team has changed how the existing capability communicates its result.

An **increment** adds a verified capability to the working result. One slice may validate a request and report readiness to save. A future slice will save it and issue a number after the save succeeds. The user gains a new action. Readiness for a teaching demonstration and readiness for release have different criteria.

A single cycle can deliver both. For example, a team can improve the form’s error message and verify a separate, already agreed feature that finds requests by number. Read the work history using two questions. How did an existing action improve? What new action can someone take from input to observable outcome?

```mermaid
flowchart TD
    accTitle: The distinction between iteration and increment
    accDescr: An iteration clarifies the message from the existing check. A future increment supplies a different working capability.
    A["The slice checks request fields"] --> B["A novice tries a blank description"]
    B --> C["An iteration clarifies the message"]
    C --> D["Repeat the existing check"]
    A --> E["A future increment saves a request"]
    E --> F["The number follows the save"]
```

## Agile approaches and engineering trade-offs

Agile approaches emphasize showing a small working result frequently, learning from evidence, and updating near-term priorities. A short cycle helps when someone can give feedback about clarity or value. If nobody reviews the outcome, more meetings alone leave the uncertainty unresolved. For each cycle, agree in advance on the check and who can observe it.

| How work is organized | Service Desk example | When it helps | What to check |
| --- | --- | --- | --- |
| Sequential stages | Agree on the input field boundary before integration | The rule is stable and other parts depend on it | Entry and exit criteria are agreed |
| Iterations | Clarify the invalid input message | The team is unsure whether a novice can correct the input | The same scenario after the change |
| Increments | Validate input first, then add saving | Capabilities can be separated and checked | Each slice has an observable result |
| Agile working | Shorten the cycle to the next teaching demonstration | A reviewer is available and feedback could change priorities | Demonstration, feedback, and decision on the next step |

A project can agree on a strict data boundary up front, refine messages quickly within it, and deliver capabilities in dependency order. Each choice has costs. A long stage increases the cost of late feedback. Frequent cycles require reviewer time. A very small increment provides little evidence if nobody can observe it from start to finish.

## Self-check

1. Request validation already rejects a blank description. After a walkthrough, the team clarified the message and repeated the same scenario. What changed for the user? What kind of step was it?
2. The teaching build used to validate input only. Now the user receives a number after the request is saved. What capability did the team add? What evidence would demonstrate that it works?
3. Can a team agree on the required fields first and then improve an error message twice? Which ways of working does this combine?
4. The team meets briefly every day but shows nobody the result for three weeks. What assumption remains untested?
5. How does “the team reviews each change” differ from “the team delivers capabilities incrementally”?

<details>
<summary>Recall the theory</summary>

An iteration is a chance to test and refine a chosen solution. An increment adds a working action. A model organizes the work. A specific method or practice helps the team carry it out.

</details>

<details>
<summary>Hint. Compare the result before and after</summary>

Write down what the user could do before the change. Then add one sentence about what they can do now and name the event that makes the difference visible.

</details>

<details>
<summary>Compare your answers after trying</summary>

In the first case, the team iterated on the existing capability. The second case added saving and a number after saving. The saved record and its corresponding number demonstrate the increment. The third case combines prior agreement on a boundary with iterations on a message. In the fourth case, the team still needs to learn whether reviewers understand the result and whether it helps with their task. In the fifth case, review is a practice and incrementality describes how the working result grows.

</details>

## Practice

### Task and inputs

A teaching plan contains four entries. A. The instructor agreed on required fields before implementation. B. The first working slice checked valid and blank input. C. A reviewer asked for a clearer error message. The team changed the message and reran the check. D. In a future module, the team plans to add saving and issue a number after the save. Work only from these entries.

### What to produce

Name each type of work and justify the label with an available fact. For B, C, and D, add an observation that would support the result. Mark what has been done and what remains planned. Explain what rework an earlier check of the error wording could save before teaching materials start referring to it.

<details>
<summary>Hint 1. Separate agreement from evidence</summary>

The instructor agreed on the boundary at A. At B, the running slice should show two distinct outcomes. At C, keep the original invalid input so you can compare the messages.

</details>

<details>
<summary>Hint 2. Mark the boundary for the number</summary>

Choose evidence for D. Look for a saved record and then its number. Readiness to save says nothing about whether a save has taken place.

</details>

<details>
<summary>Compare with the worked material after your attempt</summary>

A records the agreed boundary. B is the first limited increment with an observable validation result. C is an iteration on existing behavior, verified with the same inputs. D is a future increment that will require its own check after implementation. Showing the message sooner might spare the team from revising explanations that refer to it.

</details>

### Assessment criteria

Each label is supported by an observation, and iterations and increments have different evidence. A check includes input and an expected result. Planned saving stays distinct from confirmed behavior.

### Transfer

Apply the same questions to a booking form. One team clarifies an invalid date message. Another adds a working resource availability check. What would you compare before and after each change? What feedback would you need?
