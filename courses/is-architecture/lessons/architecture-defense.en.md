# Defend a decision under change

**Outcome.** Present an architecture decision, demonstrate a failure and respond to a change in the brief. Prepare [the evidence map](traceability-review.en.md) and choose a [capstone option](../workshop-defense-case.en.md).

## Build the presentation around a decision

Start with the problem and the people who need the outcome. Show one complete journey and identify where the system can confirm success. Name two design options and one selection criterion. In the workshop, compare confirming after a joint commit with waiting for the provider. The workshop prioritizes readback of the issued request number during a notification outage.

Show two checks in the same environment, one allowed path and one failure. On failure, state the starting condition, action, observed result and evidence. One well-explained chain is enough for the presentation. Keep the complete registry and replay commands in the appendix.

## A defense excerpt · Atomic registration and job creation

**Situation.** A coordinator must find the saved request by its number. If writing the dispatch job fails, the client must never receive a number for a partially saved request. This walkthrough covers the current schema, before the requirements in your capstone change.

**Choice.** We could commit the request and create the job in a second operation. A stop between operations would then require recovery for missing jobs. We can instead write both rows in one transaction and issue the number after commit. Choose the second option for R7 and explain it through ADR-003. The trade-off is that a job insert failure also rolls back the request. The provider call happens later, outside the transaction.

```mermaid
flowchart TB
    accTitle: Defending R7 · Two branches in D1
    accDescr: An invalid job status rolls back both inserts. The corrected attempt stores R-101 and its PENDING job.
    B["Before the write · 0 requests, 0 jobs"]
    F["Invalid job status · rollback"]
    P["Valid PENDING status · commit"]
    N["After failure · 0 and 0"]
    Y["After success · R-101 and PENDING"]
    B --> F --> N
    N --> P --> Y
```

| Case in the same process | Action | D1 observation |
| --- | --- | --- |
| Negative | Start in empty SQLite, create R-101 and try to write job status INVALID | A CHECK constraint rejects the job insert. Rollback leaves zero requests and zero jobs |
| Allowed | Retry with the valid PENDING status after rollback | CREATED with number R-101. The request is NEW at version 1, with a linked PENDING job |

**Reviewer.** A foreign key already links the rows. Why is that not enough? **Answer.** It prevents a job for a nonexistent request. It cannot roll back an independently committed request when the job insert fails. In the negative branch both tables are empty after the second insert is rejected. The allowed branch shows that D1 exercises a working path too, rather than a system that rejects every input.

A weak argument is “transactions are always more reliable.” Defend a specific claim: “The transaction preserves consistency between two rows if job insertion is rejected in the teaching SQLite model.” Add the [D1 log](../artifacts/data-lab-example.en.md) and the command `node --test courses/is-architecture/artifacts/workshop-m4-model.mjs` to your appendix. That in-memory result cannot establish concurrent behavior, live HTTP behavior or the provider's behavior.

## Which artifacts change for a new requirement

Take a separate change for this worked example. After 48 hours of waiting, an operator hands the notification over for manual review. The saved request remains readable. The provider's acceptance is still unknown. Clarify where to start the clock. Here we choose the job commit. If you store a separate status for manual review, revisit the dispatch state diagram and the SQL constraint on allowed states. Put a job signal in the queue and leave record access under the existing rule. Record the choice and alternative in the ADR. A derived flag without a new status still needs a reliable time from which to calculate it.

Plan checks at 47:59 and 48:00. The record remains readable in both, and automatic retry after an unknown outcome stays paused. At the boundary, verify the state transition or manual-review flag. Test late confirmation separately. If the change introduces a new stored state, try reverting the previous build against data written by the new one. This is a planned teaching experiment. The completed D1 run supports the current contract, which has no 48-hour handoff.

## Respond to the change

The requester needs two independent notification recipients. The job's current primary key is `request_id`, the request number. It permits one dispatch row per request. Compare one shared job with recipient states and two separate records. Consider joint commit, independent retries and queue handling. Plan a check in which one recipient has acknowledged acceptance and the other outcome is uncertain.

The defense includes a future teaching release plan. State the version, checks and an observable rollback trigger. In the workshop, stop a trial if a rejected job insert leaves a request without its dispatch row. Before returning to the old build, verify that it can read new records. For incompatible data, describe recovery on a teaching copy and verify retained requests.

## Self-check

1. Which facts would let a reviewer reproduce a run?
2. What do you say if the requester asks to report the 90% exercise target as observed availability?
3. What needs checking before returning to an older build after a storage change?

<details>
<summary>Recall the model</summary>

Tie each claim to a revision, input, expected result and observation. Check both the software version and stored state in the rollback plan.

</details>

<details>
<summary>Hint 2 · Compare the branches</summary>

Choose two inputs that differ in one condition. Name the record you can observe after each one and the claim that remains unverified.

</details>

<details>
<summary>Compare after your attempt</summary>

Record the revision, conditions, command and observation. Ninety percent is the exercise goal. Report the observed share from the chosen window when measurement exists. Data compatibility and recovery need their own checks before reverting the build.

</details>

## Capstone

### Assignment and inputs

Open the [defense template](../artifacts/defense-lab-template.en.md). Choose an option, run the checks and prepare your response to the change. In the workshop, audit the package from the repository root with `node --test courses/is-architecture/artifacts/workshop-m6-review.mjs`.

### What to prepare

A defense package for the selected variant: change context, option comparison, linked architecture views, a success and refusal log, and a release and rollback plan.

### How to verify

A reviewer can follow one identifier from requirement to decision and observation. The refusal case shows post-action state. The rollback plan includes a stop condition and a check on the data after rollback.

<details>
<summary>First-step hint</summary>

Write down one requirement, one starting state and one observable outcome. Find the artifact that explains the transition. Build the defense around that chain.

</details>

<details>
<summary>Hint 2 · Check coverage</summary>

Before comparing, verify that the failure scenario shows the stored state after the action. Name the documents you will rebuild for the new requirement.

</details>

<details>
<summary>Worked example after your attempt</summary>

Compare your work with the [worked Nexus Service Desk defense](../artifacts/defense-lab-example.en.md). Review the selected alternative, evidence boundaries and rollback plan.

</details>

Save editable documents, diagrams, the log and commands in your portfolio. Before the defense, ask someone to verify one claim from its revision, command and observation. State where the result comes from a model and where a check is still planned. Name the condition that would stop the trial and how you would verify readback after a rollback.

[Back to the course outline](../README.md)
