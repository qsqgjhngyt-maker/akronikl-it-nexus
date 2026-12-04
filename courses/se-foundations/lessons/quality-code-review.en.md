# Software quality and engineering code review

**Outcome.** You will review a small Service Desk change, trace a substantive finding to a requirement, and propose a check that shows how the program actually behaves.

The workshop is checking a request about a noisy panel. Submitting exactly the same description again should return the existing number. The author of a change proposes stripping trailing whitespace before comparing descriptions. Most of the workshop's requests have no such whitespace. Would you approve the change on that basis? Decide, then compare your reasoning with the current replay rule.

## What software quality means here

Software quality concerns how well a product does the agreed work under expected conditions. For a workshop employee, that includes finding a request again using the number they received. The team also needs to understand how that result was obtained and how it can be verified. To begin, [recall how the working increment is assembled](first-working-increment.en.md) and read requirements R1–R4 in the [M4 workshop brief](../workshop-quality-case.en.md). You can follow the review before learning how to write automated tests.

There are several related objects of review. A **requirement** needs enough detail to determine whether the result for a particular input is correct. The **code** must apply the agreed rule, with a path to the result that developers can follow. Check **behavior** against what actually happens under the chosen conditions, including the data that remains after the command runs.

| What to check | A reviewer's question | Service Desk evidence |
| --- | --- | --- |
| Requirement R2 | How can we tell the employee repeated the same request? | Employee, key, equipment and description match. A change to either field under the existing pair produces a conflict |
| Code | How do the values reach the decision? | The input is read in `__main__.py`. In `store.py`, the program finds the pair and then compares two fields |
| Result | What does the employee see and what remains on disk? | Exit code, JSON status and a separate lookup using the original number |

“The application handles duplicates well” captures an intention. For acceptance, state what counts as a replay, what a person should see, and what data should stay the same. R2 does not specify normalizing descriptions for comparison. The team can consider that separately as a behavior change with new acceptance examples.

```mermaid
flowchart TB
    accTitle: Engineering quality checks from requirement to result
    accDescr: Review traces an example to the changed branch, execution checks the outcome and stored data, and the team uses that evidence to make a decision
    A["Requirement and example"] --> B["Review the change"]
    B --> C["Run a selected scenario"]
    C --> D["Output and file contents"]
    D --> E["Compare with expectations"]
    E -->|Difference| B
    E -->|Match| F["Decide within verified scope"]
```

## Static and dynamic checks

A **static check** examines requirements, code or a schema without executing the scenario under investigation. A reviewer can follow conditional branches, and a static analysis tool can flag a reference to an undefined name in Python. Reading R2 alongside the comparison lets you predict what stripping trailing whitespace would do. The behavior of a particular execution still needs evidence.

A **dynamic check** runs the program and compares observations with expectations. For R2, run it again with the same synthetic employee, key and equipment, changing only the description. Record the exit code, JSON status and lookup result. Execution shows what happened with that input. Reading the changed branch helps explain the cause and identify related risks.

## Review a finding about the change

Engineering code review examines a small change for its effect on behavior. Consider one branch in the teaching copy. This comparison concerns R2, and the lab links its check to M4-D02.

```text
Existing record: A-17, "Panel noise"
New input:       A-17, "Panel noise "
The employee and key are identical.
```

1. Follow input preparation. The `description` check can reject a string made solely of whitespace. Both descriptions here are nonempty and reach the store as entered.
2. Follow record selection. The store looks up the employee and key pair. Equipment and description then determine whether the input is an exact replay.
3. Compare the branches. With exact comparison, the final character makes the descriptions differ, so `key_conflict` is expected. Removing that final space before comparison makes the values match, and the program may return `replay`.
4. Define an observable check. After the conflict, a separate `find` returns the original description and number. To complete the evidence, compare request and dispatch-job counts before and after.

“Fix the comparison” leaves too much for the author to infer. A useful finding names the location, a reproducible example, the governing rule and the next step. For example, “In the existing-pair branch in `store.py`, adding a single trailing space should yield `key_conflict` under R2. If the check produces `replay`, restore exact comparison and add a case that also checks the stored description.”

Handle changes that violate agreed behavior or threaten data first. Record uncertainties and identify the cheapest way to investigate them. Suggestions about readability that leave behavior intact can follow. A reviewer can ask for evidence about a risk. Changing R2 requires agreement from whoever owns the requirement.

## Self-check

1. A developer says “lookup works.” Rewrite this as a verifiable R1 result across two processes.
2. A reviewer sees `rstrip` before the comparison but has yet to run the program. What kind of check is this, and what remains a prediction?
3. Two descriptions differ by one final space. What two results will reveal an incorrect replay and confirm that the record was preserved?
4. One change has a poorly named variable and prints `registered` before the write is successfully committed. Which finding should the team investigate first, and why?
5. A `lookup` call found R-101. What additional case would check transition across a number ending in zero? What data does it require?

<details>
<summary>Recall the theory</summary>

A requirement describes expected behavior. Review and static analysis help identify risk before execution. Dynamic checking compares expected behavior with program output and stored data. A finding's priority depends on which part of the system's work it affects.
</details>

<details>
<summary>Hint. Name the input and the observation</summary>

For each claim, write down what the contract already establishes and what you need to see after running the program. For lookup, specify how the request was created and which file the next process reads.
</details>

<details>
<summary>Check your answers after an attempt</summary>

1. After successful registration, another process opens the same file and locates the request by its assigned number. The number and fields match the saved input.
2. It is a static code check. Getting `replay` instead of `key_conflict` remains a prediction until you run a particular scenario.
3. The second input produces `key_conflict`. A separate lookup returns the original description and number. Counting requests and jobs also checks that no new records appeared.
4. Investigate early confirmation first. The employee may act on a request number before the request has been saved.
5. Create requests up through R-110 in a separate teaching database. Look up R-109 and R-110 by their assigned numbers in a new process and compare the fields with the registered values. One familiar number does not exercise this transition.
</details>

## Practice

### Separate facts from hypotheses in a review

Consider this result from the teaching copy. After a confirmed refusal, a second response again reports a refusal, although the command received `UNKNOWN`. Decide which part of the code you would read first. Identify which data could remain correct even if the response were wrong. Use synthetic data from the [workshop brief](../workshop-quality-case.en.md).

### Write a professional review finding

In the [report template](../artifacts/quality-lab-template.en.md), record R3, the point to inspect between saving an observation and displaying the response, the two commands in order, and the fields you will compare. Write one behavior finding and one readability suggestion. Indicate which requires evidence before acceptance.

### Show how to verify the finding

List what you expect in the second command's response, the observation history, and the job state. State a condition under which your finding would no longer hold. Save your work as one review finding and one scenario to run later.

<details>
<summary>Hint 1. Follow three surfaces</summary>

Write down the second command's input, its returned `observation` field, and the two history entries separately. Then add the `dispatchStatus` check. A mismatch in one surface does not establish a mismatch in the other two.
</details>

<details>
<summary>Hint 2. Make your finding verifiable</summary>

Use the observations `REJECTED_BEFORE_ACCEPTANCE`, then `UNKNOWN`. Compare the new `observation` field with the argument passed to the second command. Check `PENDING` separately and trace both expectations to R3.
</details>

<details>
<summary>Compare with the example after an attempt</summary>

For M4-D03 the second command should display `observation: UNKNOWN` and `dispatchStatus: PENDING`. History retains both original observations in order. If history already contains `UNKNOWN` but the second response displays the previous refusal, inspect which value was selected for output first. Check that the request is still available. Compare your findings with the [sample report](../artifacts/quality-lab-example.en.md) and mark conclusions that require a separate run.
</details>

### Transfer

Imagine a calibration log for thermometers. After a record is accepted, the operator resubmits it using the same key with a changed unit of measurement. Describe a replay rule for this case, one risk you could spot statically, and a scenario that would confirm the original record was preserved. Your review is ready when a colleague can reproduce the check using your data. In the next lesson, these observations feed into the test plan.
