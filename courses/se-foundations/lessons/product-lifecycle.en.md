# The software product life cycle

**Outcome.** Follow a change from a need to maintenance, plan when to hand over a result, and explain how an observation can change the next decision.

## Follow one change

A Nexus Service Desk coordinator wants to see which requests are eligible for saving. The team clarifies what makes a request eligible, decides what the `intake` command returns, writes the code, checks it with synthetic examples, and hands over the educational slice with instructions. Afterwards, a new user reports confusing readiness to save with a saved request. The team reproduces the situation and determines where to clarify the result.

Recall that a checked slice supports the behavior it was designed to verify. You need to distinguish expected and actual outcomes. You can start without running servers or knowing a particular development model.

## Connect processes to decisions

The product life cycle spans the time from identifying a need to stopping use of a product. Teams may maintain existing parts while designing new ones. An engineering process is a repeatable way to do part of that work and present its result. A release records a version, verified capabilities, and limits. Maintenance collects reports, investigates deviations, and helps decide what to change.

```mermaid
flowchart TD
    accTitle: A change through the product life cycle
    accDescr: A need leads to design, implementation, checking, and handover. Maintenance brings observations back to the next decision.
    N["Need and criterion"] --> D["Design and plan"]
    D --> I["Implementation"]
    I --> T["Verification"]
    T -->|"Discrepancy"| D
    T -->|"Result verified"| R["Release and handover"]
    R --> M["Maintenance"]
    M -->|"New need"| N
```

| Process | What the team asks | What to hand over |
| --- | --- | --- |
| Requirements | Which state must the user be able to identify? | Valid and invalid examples and a clear boundary for the slice |
| Design | How does a caller recognize the outcome? | A contract for status and exit code with its associated check |
| Implementation | Where does the code decide whether the input is admissible? | A code revision, synthetic inputs, and instructions to run it |
| Testing | Can you reproduce both outcomes? | Prediction, actual output, and scope of the result |
| Release and handover | What can you promise the recipient? | Version, run instructions, check results, and limitations |
| Maintenance | What was reported, and can it be reproduced? | Steps to reproduce, affected version, and decision on what to do next |

The process name helps identify the task. Its observable result helps someone else take over. A solo developer can keep these records in one file. Across teams, name the decision owner and the version checked so that people understand exactly what was handed over.

## Decide where the work needs to return

Imagine that the team checked the JSON, but the process exited with code `0` for an empty description. The exit code tells the caller how the process ended. The agreed contract for this case is `status=invalid` with reason `required_text` for the `description` field and exit code `2`. Record the version, input, and two separate results. If the implementation departs from the agreed contract, return to the code and rerun the check. If the agreement itself is ambiguous, clarify it first.

In another case both runs match the contract, but the instructions are titled “Save the request”. The code checks still pass, and the instructions need correction. Hand the slice over again using the updated instructions. A new reader should be able to explain the actual result. Check the specific interface, message, or document that created the misunderstanding.

## Decide when to hand over the result

The educational slice can be handed over with reproducible runs and an accurate description of its scope. This version validates input. A valid request returns `{"status":"ready_to_save"}` with exit code 0. An empty required description is expected to produce `{"status":"invalid","errors":[{"field":"description","reason":"required_text"}]}` with exit code 2. Record the version, inputs, and results together. Saving, looking up the number, and notification belong to later stages.

The release decision depends on the cost of a mistake. An instruction is easier to change and verify when the output format stays stable. A change to the JSON or exit code needs to be checked with the caller because it may rely on the existing behavior. If a contract check fails, identify who is affected and wait to hand over that version until it is checked. Keep a reproducible scenario for maintenance and retain the R1 criterion about issuing a number after saving for the next slice. Q1, Q2, CR-01, and CR-02 retain their statuses in the project log.

## Self-check

1. Which design result lets the tester distinguish an incorrect validation decision from an incorrect exit code?
2. The behavior matches the contract, but the user believes a request was saved. Which artifact should you inspect first?
3. How should you describe a run when the prediction is recorded and the command has yet to run?
4. Why can two educational inputs justify handing over `intake` while leaving R1 unverified?
5. What feedback after handover would change the requirement itself, and what feedback calls for correcting the instructions?

<details>
<summary>Recall the theory</summary>

The life cycle connects decisions and responsibilities. A disagreement with the contract sends work back to implementation, while feedback about the need can change a requirement.

</details>

<details>
<summary>Find where the promise changes</summary>

Compare what the instructions promise, what the code does, and what the user sees. These three sources answer different questions.

</details>

<details>
<summary>Compare your explanation after trying</summary>

The tester needs both the JSON contract and the exit code rules. If the user's expectation is mistaken, inspect the instructions or message. A check that has yet to run is planned. Local validation checks the current slice. R1 needs evidence of saving. A new need can change the agreement, and a misleading description calls for a focused correction and another reader's check.

</details>

## Practice

### Task and inputs

Plan the release path for the educational `intake` slice. Take `fixtures/valid.json` and `fixtures/invalid-description.json` from `artifacts/intake`. Predict the JSON and exit code. If the runtime is available, follow the package instructions to execute both cases and save the observations. Then review a report from a new group who read a promise of saving in the instructions for the validation slice.

### What to produce

Fill six rows using the process table. For each, record a decision, its observable result, and who receives it. State a condition for handing over this release and one for the next slice. Finish with one maintenance record that names the symptom, version, steps to reproduce, and chosen response. Keep predictions and observations separate.

<details>
<summary>Hint 1. Name an observable result</summary>

Start with “This version lets us check”. Complete the sentence with an observation from the JSON and exit code.

</details>

<details>
<summary>Hint 2. Return to the source of the problem</summary>

Read the instructions and run the same input separately. If the instructions are wrong, identify the wording that led to the expectation. If the contract is broken, record the observation and exact version.

</details>

<details>
<summary>Compare after attempting the task</summary>

Handover requires the reproducible pairs `ready_to_save` with 0 and `invalid` with 2. In the invalid case the response identifies the missing description. The instructions describe validation and its two outcomes. A future R1 result needs actual saving and a stable number. If both runs confirm the contract, record the exact wording that led the group to expect saving.

</details>

### Transfer

Suppose the next educational release proposes importing requests from a file. Name one result to hand over from design to testing and one maintenance report that would send the team back to requirements. Choose an appropriate criterion for each.

### What comes next

In the next lesson you will compare ways to organize this path. Keep the expected outcome the same so you can see how the sequence, release size, and frequency of feedback change.
