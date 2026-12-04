# Organizing an engineering iteration

**Outcome.** You will set an iteration goal, limit work in progress, and verify whether a task can start given its dependencies.

You have two days, one dispatcher available to review the result and four cards. The team has verified intake. Decide which result to show next and what to do if review gets stuck.

## An iteration goal names an observable result

Start with the [workshop brief](../workshop-delivery-case.en.md). The coordinator wants to find the same request by number. You can narrow the teaching goal to proving that storage works and that the number follows successful persistence. That needs P02, P03 and a failure scenario. P04 is part of completing R1, but it can follow in another slot if this one is short. Explain that boundary during review.

In Scrum, the Sprint is a fixed timebox. The Sprint Goal explains its purpose. The Sprint Backlog contains the goal, selected Product Backlog items, and the plan for delivering them. The team can negotiate scope as it learns while protecting the Sprint Goal. A solo developer can borrow these practices. Full Scrum involves the framework's accountabilities, events, artifacts and commitments.

## Ready to work and ready to deliver

Agree on synthetic input, the available P01 check and an observable failure for P02. A team may call such an agreement its Definition of Ready. It is an optional working practice. The Scrum Guide lists no Definition of Ready artifact.

Task acceptance criteria describe concrete behavior. In P03 the number appears after successful storage. The Definition of Done describes common quality conditions for the increment. For example, success and failure checks ran, the runs are reproducible, and code and evidence are available to reviewers. A card stays under review while the failed-write check still needs to run.

```mermaid
flowchart LR
    accTitle: How a card moves from ready to done
    accDescr: Work starts after an entry check and finishes with reproducible acceptance evidence
    A["Ready: inputs and dependency"] --> B["Doing: implementation"]
    B --> C["Review: evidence check"]
    C -->|accepted| D["Done: evidence"]
    C -->|defect| B
```

## Limits on work in progress

Kanban starts with an explicit definition of workflow and its policies. WIP is started work that remains unfinished. Doing and Review share a total limit in this board. Pull an item when capacity is available and its entry conditions hold. Work item age tracks time since it entered the flow. A small board can record the start date and why an item is blocked.

| Scenario | Ready | Doing | Review | Team action |
| --- | --- | --- | --- | --- |
| Pair, limit 2 | P07 after P03 | P04 check | P03 under review | Hold further work and help review P03 |
| Solo, limit 1 | Empty | P02 | Empty | Finish and verify P02, then record the fact |
| Starting board | P02 | Empty | Empty | Pull one ready card. P01 is already verified |

The first two rows describe possible future states. Only P01 has run. If the first row requires P03 to be done, P07 and P04 cannot start yet. That exposes a board error. Ask the teammate why they treated the dependency as resolved.

### A map of the teaching increments

Plan P02, P03 and P04 as the first complete recording path. Replay, conflict handling and the external field boundary follow on separate branches. A user gains a verifiable outcome at each increment. If this release covers only intake, the visible result is feedback on invalid input or readiness to save. Finding the same record after restart remains a goal for the next release.

```mermaid
flowchart LR
    accTitle: Teaching increment map
    accDescr: Intake has run, while persistence, number assignment, replay and the external field boundary are planned
    A["I1: P01, intake check"] --> B["I2: P02–P04, save, number, find"]
    B --> C["I3: P05–P07, resilience and fields"]
    C --> D["I4: P08, repeatable release"]
```

## Self-check

1. What is the workshop iteration goal and what result can someone observe?
2. How does a P02 entry condition differ from the shared Definition of Done?
3. What is the WIP with two cards in Doing and one in Review?
4. What should you fix in the first board row before pulling P07?
5. What changes for a solo developer when the reviewer is away until Friday?

<details>
<summary>Recall the theory</summary>

Entry conditions help decide whether to pull a card. Acceptance criteria describe a particular outcome. The Definition of Done links the increment to verifiable quality conditions.
</details>

<details>
<summary>Hint. Count the cards in the flow</summary>

Note which columns count toward WIP. Find the dependency of the Ready card and compare it with the predecessor's state.
</details>

<details>
<summary>Check your answers after trying</summary>

The goal covers persistence and the number that follows. P02 needs its inputs and P01. The DoD needs reproducible checks and recorded evidence. WIP is three. P07 and P04 wait for P03. A solo developer can run checks locally and reserve the available review slot, with external review still pending.
</details>

## Practice

### Plan an iteration for a pair

Use the [teaching board JSON](../artifacts/delivery-board.en.json). Record a goal, a review slot and two Done criteria. In a copy, move P03 to Doing while P02 remains Ready. Run the plan check from the starter ZIP and compare its output with the dependency. Run the existing M1 intake slice separately.

### Record what happened

Submit the board before and after correction, the command, one plan check result and the P01 output. Identify what a second reviewer can reproduce. Keep the status of each check separate.

<details>
<summary>Hint 1. Check the start condition</summary>

Read dependsOn for P03 and the state of P02. Free capacity in Doing does not close the predecessor.
</details>

<details>
<summary>Hint 2. Separate the two runs</summary>

The plan check examines the movement of cards. P01 reads request input. Put the commands beside the expected outcomes.
</details>

<details>
<summary>Check after your attempt</summary>

The plan rejects Doing for P03 and says it is waiting for P02. Return P03 to Backlog. The M1 program accepts the valid training JSON. The two results support a board rule and the intake check respectively.
</details>

### Transfer

In a reading group, requests can be checked whenever they arrive, but only the organiser can confirm a reservation at the end of the week. Propose a WIP limit and a pull rule. Explain how you would spot an application that has waited too long.
