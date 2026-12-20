# Managing changes and development outcomes

**Outcome.** You will plan an increment, run two local checks, and justify how to handle a change request.

During review, the coordinator asks about an export for a technician. The supplier also asks for the equipment code in an external notification. Both proposals involve the same field, but they affect different data boundaries.

## From change request to decision

The [workshop baseline](../workshop-delivery-case.en.md) allows requestNumber only outside the workshop under R4. CR-01 affects that boundary and scenario S5. CR-02 concerns an internal export. It needs decisions about the recipient, access, retention and purpose. Q1 and Q2 remain open. Logging a request does not approve implementation.

Record the requester, the problem, affected requirements and scenarios, alternatives, the cost of repeating checks and a decision owner. Compare the proposal with what the increment currently supports. Sending an internal value to an external recipient requires approval. For the internal proposal, compare a filtered view with a separate file. Keep both options out of the current implementation.

```mermaid
flowchart LR
    accTitle: How a change proposal reaches a decision
    accDescr: The team assesses requirements and tests, and approved changes enter the plan
    A["Proposal"] --> B["Affected requirements and checks"]
    B --> C{"Owner decision"}
    C -->|approved| D["Update the plan and criteria"]
    C -->|open| E["Record the question and its basis"]
```

## Evidence for a review and changes from a retrospective

During the review, discuss what works and whether priorities should change. Repeat P01 with a colleague. Record the outcome, exit status and scope. A successful intake release does not fulfill R1. A subsequent review can test P02, P03 and P04 once implemented.

Use a retrospective to inspect how the team worked. For example, a reviewer received a negative input at the end of the day. Prepare it before starting the next task. Decide how to observe improvement. On a comparable iteration, record the time until the first check. This gives the team an experiment and a result to collect.

Technical debt arises when deferred engineering work raises the cost of later changes. Record the consequence, a trigger for revisiting it and an owner. For instance, manual test data preparation delays review. Automation might reduce the wait if the same steps recur. A vague request to “improve everything” gives the team nothing it can estimate or verify.

## Self-check

1. Which requirements and checks would CR-01 affect? Who can change the current boundary?
2. What should the team ask about CR-02 before estimating implementation?
3. What did P01 prove and what evidence would establish R1?
4. Which activity belongs in a review, and which belongs in a retrospective?
5. How can you describe technical debt so the team can choose when to address it?

<details>
<summary>Recall the theory</summary>

Check the existing agreement first. Bring reproducible results to a review. Bring observations about the way people worked to a retrospective.
</details>

<details>
<summary>Hint. Identify the two boundaries</summary>

Write the recipient and relevant SRS clause beside each proposal. Mark the checks you would rerun if the owner approved it.
</details>

<details>
<summary>Check your answers after trying</summary>

CR-01 would change the R4 field set and S5. CR-02 needs an explicit recipient and access policy for the internal copy. P01 demonstrates validation. R1 needs P02/P03/P04. A review examines the outcome and priorities. A retrospective can change how negative inputs are prepared and measure the wait. Record a debt's consequence, trigger and owner.
</details>

## Lab

### Organize the first engineering increment of a software product

Use the [workshop brief](../workshop-delivery-case.en.md) and fill out the [editable worksheet](../artifacts/delivery-lab-template.en.md). Choose two or three items for one review slot. Build a Product Backlog with source requirement IDs, dependencies and observable criteria. Record Ready, Done and WIP policies, a change in priority, and one risk with a trigger. Justify estimates using reviewer availability and the cost of repeating checks.

### Run the checks

Download the M2 starter ZIP and extract it. Open a terminal in artifacts. Use Python 3.10 or later.

```sh
python -B -m unittest discover -s intake -v
python -B -m unittest discover -s delivery-tools -v
```

Make a copy of the [teaching board](../artifacts/delivery-board.en.json). Move P03 to Doing while P02 is Ready. Run this command in PowerShell. Then fix the state and compare the results.

```sh
Get-Content -Raw -Encoding UTF8 board-attempt.json | python -X utf8 delivery-tools/check_board.py
```

In bash or Windows Command Prompt use stdin redirection. The run leaves requests untouched.

```sh
python -X utf8 delivery-tools/check_board.py < board-attempt.json
```

### Submit the report and review a change

Record the goal, plan and actual result of both commands. Keep CR-01 and CR-02 on the change log and compare them with R4 and access constraints. Explain what to show during a review, which improvement to test next, and which work belongs in M3.

<details>
<summary>Hint 1. Start from the baseline</summary>

Check what R4 leaves outside the external message and when R1 allows a number. Choose P02 before P03 for a short review slot.
</details>

<details>
<summary>Hint 2. Look for evidence</summary>

Record the board check exit status separately from the two intake outcomes. State when a card stays planned.
</details>

<details>
<summary>Compare after your attempt</summary>

Open the [worked plan and report](../artifacts/delivery-lab-example.en.md). Compare dependencies, review availability, change scope and P01 evidence. P03 in Doing before P02 triggers a board error. A successful board check supports the plan. A successful P01 run supports intake validation.
</details>

### Transfer

A tool booking lab has an approver available only on Mondays. A technician proposes a new field, and borrowers want reservation confirmation. Outline three tasks, a dependency and evidence for a refusal. Say what you can verify before Monday and who decides what happens to the field.
