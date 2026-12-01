# Defend a decision under change

**Outcome.** Present an architecture decision, demonstrate a failure and respond to a change in the brief. Prepare [the evidence map](traceability-review.en.md) and choose a [capstone option](../workshop-defense-case.en.md).

## Build the presentation around a decision

Start with the problem and the people who need the outcome. Show one complete journey and identify where the system can confirm success. Name two design options and one selection criterion. In the workshop, compare confirming after a joint commit with waiting for the provider. The workshop prioritizes readback of the issued request number during a notification outage.

Show two checks in the same environment, one allowed path and one failure. On failure, state the starting condition, action, observed result and evidence. One well-explained chain is enough for the presentation. Keep the complete registry and replay commands in the appendix.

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
<summary>Compare after your attempt</summary>

Record the revision, conditions, command and observation. Ninety percent is the exercise goal. Report the observed share from the chosen window when measurement exists. Data compatibility and recovery need their own checks before reverting the build.

</details>

## Capstone

Open the [defense template](../artifacts/defense-lab-template.en.md). Choose an option, run the checks and prepare your response to the change. In the workshop, audit the package from the repository root with `node --test courses/is-architecture/artifacts/workshop-m6-review.mjs`.

<details>
<summary>First-step hint</summary>

Write down one requirement, one starting state and one observable outcome. Find the artifact that explains the transition. Build the defense around that chain.

</details>

<details>
<summary>Worked example after your attempt</summary>

Compare your work with the [worked Nexus Service Desk defense](../artifacts/defense-lab-example.en.md). Review the selected alternative, evidence boundaries and rollback plan.

</details>

Save editable documents, diagrams, the log and commands in your portfolio. [Back to the course outline](../README.md)
