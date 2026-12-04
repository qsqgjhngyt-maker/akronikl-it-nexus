# Decomposing requirements into engineering work

**Outcome.** Turn an approved requirement into small tasks with observable results, identify their dependencies, and design a check that distinguishes completed work from a promise.

## Why “build service requests” is hard to verify

A Nexus Service Desk dispatcher asks for a request number that staff can use. A developer shows a number on screen after checking the form. The dispatcher searches the list and cannot find the request. A value appeared on screen, while the employee needs a number tied to a real saved record. That distinction determines how to break up the work and what to check before a demonstration.

You need to be able to read a requirement, name the state before and after an action, and recall the M1 `intake` output. Database experience can help later when implementing the agreed check.

## Break an obligation into outcomes

Decomposition breaks a goal into parts with their own results and a clear link to the original need. An approved requirement describes promised behavior, a scenario gives it a context, an engineering task delivers a small result, and a criterion specifies an observation that supports acceptance. Developers may also organize subtasks by file or component. A customer can verify the work when those pieces come together in a testable user action.

```mermaid
flowchart TD
    accTitle: From a requirement to a verifiable task
    accDescr: An approved requirement leads to a scenario and engineering tasks. A check records an observation that can be traced back to the requirement.
    R["Approved requirement"] --> S["Observable scenario"]
    S --> T["Engineering tasks"]
    T --> A["Check criteria"]
    A --> E["Actual observation"]
    E -->|"Review the boundary"| R
```

Start with two branches for R1. After a successful write, the saved record remains available after restarting, and the employee gets its number only after the write. A failed write produces no new record or number confirming registration. P01 returns `ready_to_save` for valid input. R1 needs P02 for successful and failed writes, and P03 to issue a number after a successful write. P04 adds a check for retrieving the same record by number after restarting. These tasks remain planned.

| Part of a task | P03 example | Review question |
| --- | --- | --- |
| Need it addresses | R1, the number of a saved request | Who needs confirmation and why |
| Precondition | Admissible data and a known result from P02 | Has saving been confirmed |
| Observable result | After success, return the number of that same record | Can the number be matched to the saved record |
| Observation on failure | A failed write produces no number confirming registration | Did the system falsely report success |
| Where to record the check | Input, version, run, output, and state of the record | Can another learner repeat the scenario |

## Put the tasks on a shared list

A Product Backlog is an ordered list of work for the product. An entry should help a teammate find the goal, its source, and the next decision. Teams use different names for levels of work. This lesson uses these four.

| Level | Meaning here | Nexus Service Desk example |
| --- | --- | --- |
| Epic | Groups several outcomes under a broad goal | Take a request from input to a retrievable record |
| Feature | Gives a user or team a recognizable capability | Save a request and obtain its number |
| User Story | Names the user, desired action, and benefit | An employee gets a number after saving so they can return to the request |
| Task | Delivers a bounded change or check with a verifiable result | P03 ties the number to a successful write |

An acceptance criterion for the whole story states what the user can expect. Test scenarios show what it means for concrete inputs. Keep the goal, requirement, dependency, expected outcome, and status in the backlog. A separate check record can hold detailed conditions and evidence.

## Preserve the boundaries as you split the work

| Plan | Result | Status at the start of M2 |
| --- | --- | --- |
| P01 | Validate synthetic requests in `intake` | Executed in M1. The valid and invalid cases are known. |
| P02 and P03 | Save with success and failure branches, then issue a number after success | P02 is ready after P01. P03 is in the backlog and depends on P02. |
| P04 | Find the saved record | In the backlog, depends on P03. |
| P05 and P06 | Exact replay, conflict, errors, and an unknown dispatch outcome | In the backlog. P05 depends on P03, and P06 depends on P05. |
| P07 | External projection with only `requestNumber` | In the backlog, depends on P03. |
| P08 | Educational release of the chosen slice | In the backlog. Depends on P04, P06, and P07. |

Split R2 into exact replay and conflicting replay. The exact case checks that matching original data from the same reporter with the same key returns the original result. The conflict case checks the conflict and confirms that the original record remains intact. Change one original field between examples so the results are comparable. P01 remains an input check, and its earlier run says nothing about saving or replay.

For R3, track the status of the saved request and external dispatch separately. A rejection or unknown dispatch outcome leaves the saved request intact. P07 describes the R4 projection with one field, `requestNumber`. Checking the projection verifies its field set. Access and actual delivery would need their own checks. Q1/Q2 remain open, CR-01 awaits clarification, and CR-02 is under review.

## When a narrow task is useful

Separate P02 and P03 for estimation and fault checking. You can ask whether a write finished before discussing number issuance. The owner needs both parts in a demonstration that claims R1 is fulfilled. If only P02 is ready, report that observation and keep the user-level commitment open. Record a suggestion to add search by equipment name as a hypothesis. The current P04 plan checks search by number, and a new search mode would need a separate decision.

## Self-check

1. What can you check in P02 independently of P03? Which claim about R1 remains open?
2. Why does P01 returning `ready_to_save` fail to establish that a record exists?
3. What single input fact would you change to compare P05 with the conflict case of P06?
4. How would you show that P07 preserves the data boundary? What does the check establish about delivery?
5. What would you need to agree on if your task criterion suddenly specifies a time to issue a number while Q1 is open?

<details>
<summary>Recall the theory</summary>

A task describes a verifiable result, while a dependency names a fact needed before doing or accepting it. A check record describes the actual behavior for a particular input.

</details>

<details>
<summary>Start with observable state</summary>

For each step, say what you can see in the program output and in the saved record. Record both branches before choosing code for them.

</details>

<details>
<summary>Compare your reasoning after trying</summary>

P02 establishes the outcome of the write, while P03 adds the condition for issuing a number. P01 reports input eligibility. For the conflict case, change the description but keep the same reporter and key. P07 checks the full field set of the projection, where only `requestNumber` is allowed. A timing target belongs to open question Q1, so record it as a question with a test condition.

</details>

## Practice

### Task and inputs

Open the [workshop brief](../workshop-delivery-case.en.md). Start with P01 as the executed input check. Write task cards for P02, P03, and P04, then add an exact replay check for P05 and its counterpart for P06. Keep each task ID, its link to R1/R2, and the R4 boundary. Record newly proposed behavior as hypotheses with a decision owner.

### What to produce

For each task state the source need, input, precondition, verifiable outcome, and location for future evidence. Give two reasoned expectations for P02/P03, one after success and one after failure. Ask another learner to use your card to explain what should change. Keep executed checks separate from planned ones.

<details>
<summary>Hint 1. Check whether the result is visible</summary>

Replace “add a handler” with an observable change for the user or reviewer. Name the thing you will inspect.

</details>

<details>
<summary>Hint 2. Trace the failure before tracing success</summary>

Imagine the write failed. Check the state visible to the employee and whether a message could still show a number. Then trace the successful branch.

</details>

<details>
<summary>Compare after your attempt</summary>

P02 records a successful or failed write. P03 issues a number only in the successful branch, and P04 retrieves the same record. P05 returns the original result for an exact replay. The P06 control check detects a conflict on a changed description and preserves the original record. P02–P06 are planned. The earlier P01 check still concerns input.

</details>

### Transfer

Split “an employee receives confirmation of an equipment booking after the reservation is saved” into two verifiable tasks. Give one failure example and state what one teammate can hand to another before the demonstration.

### What comes next

A task card with an observable result and known dependencies lets you discuss scope and order. In the next lesson you will review how risk and limited time affect the estimate.
