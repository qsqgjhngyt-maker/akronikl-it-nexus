# Organizing a complete engineering project

**Outcome.** You will choose an independent project, turn a user need into testable requirements, and plan a first working slice with evidence for the defense.

The workshop needs to know which equipment has a backlog of work. Service Desk already registers, stores and retrieves requests. In M6 you will take a small change from a conversation with the customer through a release and a defense. Choose a change that you can run, check and demonstrate to another person using teaching data.

Before you begin, review [managing changes](change-and-results.en.md) and [readiness criteria](technical-debt-readiness.en.md). You need to be able to read JSON, run Python and execute a query against SQLite. The [M6 workshop case](../workshop-capstone-case.en.md) supplies the starting materials, and the [capstone options](../artifacts/capstone-variants.en.md) describe different problems.

## Choose a problem with observable outcomes

A goal describes a task the user will be able to perform. A requirement defines an observable result for given input and initial data. A constraint sets the conditions under which that result is promised. A useful requirement can be linked to an executable check and demonstrated by running the product.

The instructor has a worked example for M6. Under REF-01 an operator selects known equipment and gets a local summary of its requests and pending jobs. Known equipment can have a count of zero. Unrecognized equipment produces a distinct error. The established R1–R4 requirements cover registration, replay, dispatch observations and the provider projection. The local report preserves those contracts. For example, the response for the provider under R4 still contains only `requestNumber`.

| Option | User and outcome | Risk to check first |
| --- | --- | --- |
| S · Service Desk | An operator gets a local summary for one item of equipment | The count includes a request for another item or reports zero for an unknown item |
| B · booking | A coordinator reserves an interval for a particular resource | Another resource can use the same time, and an overlapping booking for the same resource is rejected |
| E · education enrollment | A participant joins a session with a seat limit | Duplicate enrollment and a full session have distinct outcomes, and the record count remains correct |

For your option, write one acceptance criterion in the user's terms. State a fact before the action, the resulting state and what a separate process will read. If the result depends on a booking interval or available seats, define units and boundaries. Keep the first release focused on one main operation, error handling, a SQLite file and verification of the release lifecycle.

## Build a first end-to-end slice

A **backlog** is an ordered list of work. The first end-to-end slice takes a small useful scenario through input, business rules, storage, a command and verification. One booking written and read by a new process gives stronger evidence than a complete screen with no stored records. Add a boundary rejection next. Build the release and its evidence after confirming the expected behavior.

```mermaid
flowchart TD
    accTitle: The first engineering slice of the capstone
    accDescr: A need leads to an observable rule, then stored data, a new process, a check and a demonstration
    A["User need"] --> B["Rule and observable result"]
    B --> C["Small path from input to SQLite"]
    C --> D["A new process reads the result"]
    D --> E["Check a rejection and the stored data"]
    E --> F["Package and demonstrate a release"]
```

The project connects several familiar kinds of artifacts. The technical assignment records the agreement with the customer. The SRS, or software requirements specification, describes behavior and boundaries. The process model describes roles and their actions, the data model describes records and relationships, and the prototype shows the intended user interaction. Locate the approved inputs for the worked example in the offline kit and record their versions. For your project, identify the decisions you make yourself. Evidence from a prototype and evidence from the executable product answer different questions, so demonstrate the intended scenario and its actual result.

Divide the work into small tasks. Define an ordinary acceptance case and one refusal first. Then create the teaching database, implement the command and run a check in a separate process. If the outputs differ, record the expected and observed results and choose which layer to investigate. Record the version and conditions for reproducing the result before packaging.

## Trace each task to evidence

A **traceability matrix** connects a requirement, a scenario, the implementation and evidence. Fill in the final column after you run the checks. One report can include several checks, and one check can observe a result in several places.

| Requirement | Input and initial state | Observation | Evidence to record |
| --- | --- | --- | --- |
| REF-01 · equipment summary | Known item A-17 has two requests, and A-18 has one. All jobs are PENDING | Both counts in the A-17 report equal 2. The A-18 row does not contribute | Command, expected counts and actual output |
| Rule B · interval boundary | A resource has a booking for [480,540). Request [540,600), followed by [539,541) | The adjacent interval is accepted. The overlap is rejected and both earlier records remain | Outcomes of both actions and a separate list operation |
| Rule E · capacity and uniqueness | Two different participants are enrolled in a session of capacity 2 | The third participant receives a capacity refusal. Two records remain | Refusal status and another read from the same file |

Record the source for each rule and the backlog item that addresses its risk. “Ran successfully” describes execution. Readiness requires a comparison with the acceptance criterion and a statement about the observed data. If a build succeeded and the restoration case still lacks evidence, that criterion stays open.

## Self-check

1. Which observations would verify the local equipment summary for two known equipment codes and one unknown code?
2. What minimum chain from input to a new process would show that B writes a booking to disk?
3. A participant is already enrolled in a full E session. Which two rules apply, and where should the response precedence be recorded?
4. The prototype displays the number 2. What would you add to the matrix to confirm this count for the current executable?
5. Rebuilding the package produced the same hash. What evidence would still be needed to show that records survive a rollback?

<details>
<summary>Recall the theory</summary>

A task describes something the user wants to do. An acceptance criterion connects an input, expected effect and data state. A matrix traces the criterion from its source to an observed result.
</details>

<details>
<summary>Hint. Name the observations separately</summary>

For each case write down the input condition, the response and what an independent read shows. For a rollback, record the active versions and when each row was created.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Use one known item with requests and one known item without requests. Compare each count with the data for that item. Check an unknown code separately and record the error.
2. Submit a valid action, wait for confirmation and process exit, then read from the same SQLite database in a separate process and compare the resource, interval and identifier.
3. Capacity and uniqueness apply. Record the precedence in the response specification and in a test covering both conditions together.
4. Identify the executable version, exact data, command, expected count and a way to read the data independently. Attach the observed result.
5. Record one row written by each version, the active version after switching back and a read that finds both rows in the same database. Check a subsequent action or a replay that creates no duplicate.
</details>

## Practice

### Choose a path to demonstrate

Pick S, B or E. In your [portfolio template](../artifacts/capstone-lab-template.en.md), reference the [M6 case](../workshop-capstone-case.en.md) and copy the key constraints from the [chosen option](../artifacts/capstone-variants.en.md). State the user, one task they can complete and the boundary of the result you can verify.

### Plan the first two steps

Design a useful operation and a refusal scenario. Split them into two deliverable increments with observable results. For each, state what a second run should read and which artifact you will attach to the matrix.

### Review your plan briefly

Use clean synthetic data. Predict the status and stored state after two actions by hand, paying attention to order and boundaries. Swap plans with a partner or review your matrix after a break. You succeed when another person can repeat the sequence and compare the outcome unambiguously with your prediction.

<details>
<summary>Hint 1. Make the first slice smaller</summary>

Describe one command and one read from a separate process. Add exactly one refusal case that represents a real risk for your option.
</details>

<details>
<summary>Hint 2. Specify the boundary</summary>

In B check where the first booking ends exactly as the second begins. In E distinguish an enrolled participant from a person refused because the session is full. In S distinguish zero requests for known equipment from an unknown equipment code.
</details>

<details>
<summary>Compare with the example after trying</summary>

Read the [worked engineering report](../artifacts/capstone-lab-example.en.md). Look for the link between a rule, data, version, command and result. Explain one difference between your problem and the worked Service Desk example, and name a check that covers it.
</details>

### Transfer

A municipal equipment store keeps a record of returns. Plan a first end-to-end slice that shows a returned item becomes available to another renter. Identify the record that must survive between processes and one refusal that leaves the original state intact. Bring these observations to the next lesson about integration.
