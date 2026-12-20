# Estimates, priorities, dependencies and risks

**Outcome.** Estimate work with room for uncertainty, justify the order of dependent tasks, and propose a demonstration plan that accounts for risk and the cost of error.

## Five minutes to demonstrate and six hours to prepare

At a meeting, the dispatcher wants to show an employee how to get a request number and find the saved request again. Nexus Service Desk has executed P01: `intake` validates a synthetic request. One developer has six hours of work time before the session. The choice is between a shorter demonstration of verified validation and a full saving and retrieval scenario. Priority depends on the purpose of the meeting and the result you can implement and verify in the time available.

Use the cards from the previous lesson. Find the observable result and its dependency on each card. The numbers in this lesson are illustrative estimates under stated assumptions. How long the operating product may take to issue a number remains open under Q1 and is independent of planning this session.

## Distinguish priority, dependency, and estimate

Priority shows which result matters most now. A dependency states a condition that must hold before a task can start or be accepted. An effort estimate covers a person's implementation and verification time. Calendar time also includes waiting for people, environments, and decisions. When uncertainty matters, provide a range and say which observation could narrow it.

| Entry | How to read it | Example |
| --- | --- | --- |
| High priority | A delay puts the goal at risk | P03 matters for a demonstration of R1 |
| Hard dependency | Without the earlier result, the check is meaningless | P03 requires the successful write from P02 |
| Work that can run in parallel | A task already has the inputs it needs | A teammate prepares synthetic data and scenarios during P02 implementation |
| Estimate of 1–2 hours | A range under known conditions | P03 with its check after P02 and a review of both branches |
| Calendar deadline | Work and required decisions will be ready by a time | Schedule the session around acceptance, access, and availability |

```mermaid
flowchart TD
    accTitle: Nexus Service Desk task dependencies
    accDescr: Validation leads to saving and a number. Retrieval, replay, and the outbound projection depend on the number. Release requires retrieval, conflict checks, and the outbound boundary.
    A["P01: input validation"] --> B["P02: saving"]
    B --> C["P03: number"]
    C --> D["P04: retrieval"]
    C --> F["P05: replay"]
    F --> X["P06: conflicts and errors"]
    C --> Y["P07: outbound data"]
    D --> V["P08: educational release"]
    X --> V
    Y --> V
```

Start with the result that acceptance depends on. P03 may matter more to the dispatcher than P02, but issuing a number requires saving. In a small team, a reviewer can define inputs and expectations before the developer finishes P02. End-to-end evidence comes after the related steps are put together. The initial work-in-progress limit counts tasks in Doing and Review together. A solo developer allows one task, and a team of two allows two. When the limit is reached, finish or help check an active task before taking on another.

## Estimate a verifiable chain

Suppose the educational storage can be launched and the record format and failure scenario are agreed. Estimate 2–4 hours for P02, 1–2 for P03, and 1–2 for P04. One person doing this work sequentially needs 4–8 hours. Each estimate includes a local check. Set aside another 30–60 minutes for a full rehearsal and to record the results. Choosing a storage approach or a way to reproduce a failed write would change these estimates.

With six hours available, a full saving and retrieval demonstration could fit at the lower end of the range. The upper end exceeds the time available. Set a decision point after the P02 check. Compare the time remaining with the estimate for P03, P04, and the rehearsal. If there is too little time, reduce the demonstration to a result you have verified. Keep the expectations for the full scenario and agree on a new date. Showing P01 and discussing the future steps has evidence and leaves the goal of retrieving a saved request open.

## Record a risk and when to act

An engineering risk describes something that may happen and its consequence. Once it has happened, handle it as an issue and update the plan. For each risk, state a trigger, an owner, and an action. This helps compare options when likelihood, impact, or the cost of prevention changes.

| Risk | Trigger | Impact | Response |
| --- | --- | --- | --- |
| P02 has no reproducible failed-write check | The team can exercise only the success branch | The team may wrongly claim a number is issued only after saving | The developer prepares a controlled failure in the learning environment. Demonstrating R1 requires both branches. |
| Reusing a command after a failure creates a duplicate | P05/P06 have no original-record or record-count check yet | Numbers and record contents can diverge | The reviewer prepares exact and conflicting replays. Replay remains planned until checked. |
| A hurried design adds internal fields to the provider message | P07 produces a second key alongside the number | The approved external boundary is violated | The reviewer compares the entire field set with R4 and returns the discrepancy for correction. |

P05 and P06 move up when the next part depends on safe replay. P06 also includes an unknown dispatch outcome and preservation of the record under R3. P07 takes priority ahead of any planned use of the external projection. Real delivery and real accounts are outside the educational plan. P08 waits for P04, P06, and P07. A short P01 demonstration can be a review of the current state. The agreed statuses of Q1/Q2 and CR-01/CR-02 remain in effect.

### Connect a risk to a trigger

Read the diagram and identify what can be observed before a review slot is lost. Without a failure input, leave the persistence conclusion open. Without a reviewer, record a local run. A clear trigger links the source of risk to a response the team can take.

```mermaid
flowchart LR
    accTitle: Risks before the review
    accDescr: Check whether the negative input and reviewer are available before deciding which result can be verified
    A["Before review"] --> B{"Failure input prepared?"}
    B -->|no| C["Prepare input, P02 stays open"]
    B -->|yes| D{"Reviewer available?"}
    D -->|no| E["Record the local run"]
    D -->|yes| F["Repeat the scenario together"]
```

## Self-check

1. P03 gets the highest priority. Why might it still come later in execution?
2. What does the 4–8 hour range mean if six hours are available? Which costs are separate?
3. A developer and a reviewer are available at the same time. What can they do in parallel, and when can they run acceptance?
4. The developer has tried and failed to reproduce a failed write for P02. Where does a risk become an issue?
5. Which meeting goal would raise P05/P06 or P07, and what would you verify before showing it?

<details>
<summary>Recall the theory</summary>

Priority assesses value, dependencies determine possible order, estimates describe effort under stated conditions, and risks connect uncertainty to consequences.

</details>

<details>
<summary>Start from the constraints of the meeting</summary>

Write down what the dispatcher needs to see. Separately record the available time and the result required before claiming success.

</details>

<details>
<summary>Compare your reasoning after trying</summary>

P03 needs the confirmed P02 result. The sequence could fit within six hours or require more time. Rehearsal and recording results add 30–60 minutes. The reviewer can prepare data and expectations, while acceptance waits for the combined implementation. If only the success branch can be run, there is already a problem with the plan. Replay and the external field set each have separate acceptance conditions.

</details>

## Practice

### Task and inputs

Use the [workshop brief](../workshop-delivery-case.en.md) and your task cards. The owner wants to see retrieval by number after six hours of work. Plan for one developer and outline an alternative for a small team. Say what you would choose if P02 used four hours and you still could not reproduce a failed write. You can use the verified P01 result for a shorter demonstration with a clear scope.

### What to produce

Draw the dependencies for P01–P04. Add one link to P05–P08 and explain when it applies. Estimate the sequential chain and account for the rehearsal separately. Name the main risk, the trigger for stopping, and the response. For the remaining tasks propose the next increment, a set of related changes with a verifiable outcome. Keep additional criteria as hypotheses until the owner decides.

<details>
<summary>Hint 1. Check the order first</summary>

Find the results that a later task needs and draw the arrows. Then estimate the time along the chain.

</details>

<details>
<summary>Hint 2. Choose what to show if time runs out</summary>

Compare the time remaining with the lower estimate for P03, P04, and rehearsal. Separately ask whether you have evidence for the failed-write branch.

</details>

<details>
<summary>Compare after your attempt</summary>

After four hours, two hours remain. P03, P04, and rehearsal need at least 2.5 hours, and a separate failed-write check is missing. Offer to show verified P01 and schedule a new check of the full chain. A reviewer on a small team can prepare failure scenarios early, while acceptance still waits for the combined implementation. The next release depends on checks that have actually run and preserves the R4 boundary.

</details>

### Transfer

A learning system has a short slot for demonstrating enrollment. The class needs an available place, the enrollment must be saved, and confirmation can appear only afterwards. Name a dependency, a priority for the meeting, and a risk with a trigger. State what smaller result you could show if time runs out.

### What comes next

Use the goal, order, and estimates to organize an engineering iteration with clear completion criteria and a review of the result.
