# What software engineering adds to programming

**Outcome.** Distinguish between writing code and making engineering decisions, propose a first result the team can verify, and explain which promise is still premature.

## Agree on the outcome first

A learner writes a program that reads the details of a service request. For valid input it says the request is ready to save. A coordinator reads the message and assumes it is already in the list. The program did its current job, but two people understood the result differently. To catch this misunderstanding early, the team names exactly which action the program performs and where its responsibility ends.

You need to be able to read a task and compare data before and after a change. You can start without server development experience. We will connect requirements, scenarios, and checks to actions in one example.

## Connect each responsibility to a result

Programming uses code to perform work. Software engineering includes programming and helps teams create, verify, and maintain a product repeatably. A requirement describes expected behavior. An acceptance criterion describes an observation that supports accepting the result. A check compares that observation with the output from a particular version and input.

```mermaid
flowchart TD
    accTitle: From user expectation to engineering evidence
    accDescr: The team agrees on the outcome and its scope, implements testable behavior, and records an observation for the next decision.
    U["User expectation"] --> R["Outcome and scope"]
    R --> C["Code and check"]
    C --> E["Observation and team decision"]
    E -->|"New observation"| R
```

| Situation | What the programmer does | What the team also needs to do |
| --- | --- | --- |
| A request has no description | Handles invalid input | Agrees on what the user sees and records a check |
| A number appears in the result | Finds where the value is assigned | Determines when issuing a number is permitted and traces a check back to that requirement |
| There is a simpler way to validate data | Changes the code and runs an example | Explains which cases are still covered and checks the risk to callers |

The chain is useful when one person both develops and checks a change. Writing down expected behavior first helps that person distinguish a fix from an accidental change in the result.

## Walk through the first working slice

Nexus Service Desk requirement R1 ties the request number to successful saving. The first educational slice, `intake`, takes on one part of that work. It validates synthetic data and returns JSON, a text format for structured data. The `status` field is `ready_to_save` for valid input and `invalid` for invalid input. Both branches end at validation. Saving, the request number, and notification belong to later work.

Follow three operations. The command reads the input. The validation rule decides whether it is admissible. The output writes the corresponding `status`. A reviewer compares that field and separately checks for any claim that saving or dispatch occurred. Successful validation lets the team discuss the next part without assuming that all of R1 has been verified.

Use this synthetic input.

```text
{"reporter":"staff-a","equipment_code":"A-17","description":"The control panel does not turn on"}
```

Predict the result. Then empty the required description while preserving the other fields. Run both versions and compare the JSON. If both have the same status, verify that only the description changed and then inspect its validation rule. If the program returned a number, check whether it performed a successful save. R1 ties the number to successful saving, and saving is part of a future slice.

## Compare the cost of two promises

The team has two reasonable options. It can validate input first and show that result to the coordinator. Agreeing on messages is easier while few components depend on them. The coordinator will need a later slice before they can work with saved records. The team can also plan a demonstration from entering data to reopening a saved record. That is closer to the user's goal, and it needs decisions about saving, checks, and error handling.

The decision depends on the uncertainty that would cost the most. If admissibility is still disputed, test that rule first. If a retry after a failure is already the known problem, plan a saving slice and checks for R1/R2. The agreed requirements set the direction. The observed validation result supports just that part of the work.

## Self-check

1. Two people read `ready_to_save` differently. How would you describe the result so that its boundary is clear?
2. Which is more useful for diagnosing a rule: two unrelated inputs or changing a single field in one input? Why?
3. The program starts showing a number for valid input. What would you need to observe before accepting it as evidence for R1?
4. The team proposes demonstrating “all of Service Desk” after one `intake` run. What could they promise instead?
5. How would you justify the first slice if the coordinator cares more about finding a saved request than about validating its description?

<details>
<summary>Recall the theory</summary>

An acceptance criterion describes observable behavior, and a check record ties the actual observation to a particular run. Teams can verify part of a requirement before implementing the full workflow.

</details>

<details>
<summary>Start with the input and the boundary</summary>

Write down what the input brings into the program and what the output confirms. Say whether saving occurs between those actions.

</details>

<details>
<summary>Compare your explanation after trying</summary>

`ready_to_save` means admissible input. Changing just the required description links a status change to one condition. R1 needs evidence of actual saving and issuance of its number. The current promise can cover two validation outcomes you have checked. Reopening a saved request is a reason for the next slice and its criterion.

</details>

## Practice

### Task and inputs

Use the workshop example and open `artifacts/intake`. Copy `fixtures/valid.json` and empty just the required description. Predict the outcome for each version before running anything. Follow the package instructions to run `main.py` with both inputs, record the output, and compare it with your prediction. If the environment is unavailable, record your conditions and expectations in a plan and add observations when you have access.

### What to produce

Prepare a short record with input, prediction, actual output, and version. Check for the absence of a request number. In two sentences state what the slice handles and which claims about operating the system still lack evidence. Then propose a verifiable next step linked to one user task.

<details>
<summary>Hint 1. Change one fact</summary>

Lay the two inputs side by side. Check that the only difference is the description.

</details>

<details>
<summary>Hint 2. Compare the result with the contract</summary>

For each case record the expected `status`, the observed `status`, and whether a number appears. Check each item separately.

</details>

<details>
<summary>Compare after attempting the task</summary>

Expect `{"status":"ready_to_save"}` with exit code 0 for valid input. An empty required description produces `{"status":"invalid","errors":[{"field":"description","reason":"required_text"}]}` with code 2. Neither case produces a number. Someone with the same input and output can assess the claim “validated these two cases”. A next step is to save a valid request and verify that its number can be found again. Keep this as a plan until it is implemented and run.

</details>

### Transfer

Imagine an equipment reservation form that validates input, with reservations planned for the next release. Name an accurate message for the first release and one observation that would support saying a resource has been reserved.

### What comes next

Connecting a promise to an observation will help in the life cycle lesson. You will follow one result from a decision through verification, handover, and maintenance.
