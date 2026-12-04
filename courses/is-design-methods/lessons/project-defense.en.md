# Prepare and defend the project

**Outcome.** Defend a package of design materials, reproduce one check, and explain what remains to be established before implementation. Then apply the method to an independent domain.

## Build your presentation around a decision and its evidence

A reviewer asks why the saved request is visible when the provider has yet to respond. Start with what that behavior means to the employee. Show R3, the record state, the prototype action, and the result in the log. Explain what an automatic retry or a rollback of the saved record could disrupt. Finish with the checks a live system would need.

A defense answers engineering questions. The cover page and index help you find the right document quickly. Present one clear chain from the problem to a result and another from a proposed change to a decision about scope. Store other details in an appendix. Set aside time for a reviewer to ask about an unexpected point.

```mermaid
flowchart TD
    accTitle: Structure of a project defense
    accDescr: The problem leads to a design decision and demonstration before discussing limitations and the next step.
    N["Problem and scope"] --> D["Decision and alternative"]
    D --> S["Scenario and demonstration"]
    S --> E["Observation and limits"]
    E --> Q["Questions and next step"]
```

## Choose a demonstration and collect its evidence

| Part of the presentation | What to show | What to explain |
| --- | --- | --- |
| Introduction, 1 minute | Goal, scope, and stakeholders | What the employee and coordinator needed |
| Decision, 2 minutes | Two linked artifacts and a trace row | Why these data or states were chosen, and which options you considered |
| Check, 2 minutes | A reproducible local action, the expectation, and the observation | Version, input, environment, and scope of the result |
| Change and limits, 1 minute | CR-02, Q1/Q2, and remaining checks | Who owns each decision and what keeps it open |
| Questions | Locations in the documents and a backup test record | What a user or reviewer would see as a consequence |

Capture the result in advance and identify it as a record of the earlier run. Take a local copy of the package in case the network is unavailable. If the demonstration fails, record the failure. The screenshot only supports the run it came from.

## Prepare for objections

“Why separate saving from notification?” Show the two R3 outcomes and how a stable number helps the employee. “Why not add the equipment code to the message?” Find R4 and S5. Explain the external boundary and the status of CR-01. “Is this ready to operate?” State the scope of the educational SQLite model and prototype, the checks you performed, and the facts you still need. “Why wait on the export?” Distinguish the internal purpose of CR-02 from the decisions about recipients, retention, and access.

## Self-check

1. What would you open first if asked why a design constraint matters?
2. Which step demonstrates that saving and notifying have separate states?
3. What can you show if an earlier local check ran but the demonstration fails today?
4. How would you justify keeping CR-02 under review?
5. How do you assess presentation quality separately from readiness to start implementation?

<details>
<summary>Recall the theory</summary>

A rationale links the problem, alternatives, decision, and observable consequence. A result names the version, environment, input, and observation. Readiness depends on approved scope and any remaining conditions.

</details>

<details>
<summary>Start from one piece of evidence</summary>

Choose R3 and write four cards for the commitment, user action, expected state, and actual observation.

</details>

<details>
<summary>Compare your reasoning after trying</summary>

State the purpose of the decision, then open the requirement and its check. For R3, record the saved request and the unknown dispatch outcome. Explain the failed demonstration and label the saved evidence with its date and conditions. CR-02 needs decisions about its purpose and the copy. List open questions, risks, and checks before recommending implementation.

</details>

## Lab

### Task and inputs

Work through D6-01–D6-06 in the [Nexus Service Desk case](../workshop-capstone-case.en.md) using the [editable template](../artifacts/capstone-lab-template.en.md). Then choose one of the [three independent project variants](../artifacts/capstone-variants.en.md). Build a package for that domain with its own identifiers, commitments, expectations, and observations. Use the workshop's scenarios to learn the method. Define at least one successful scenario, one constraint check, and one change request for your own project.

### What to produce

Present the table of contents, matrix, check results, change record, and short talk. Add the design models, interface, and project documents at the paths listed in the contents. In the Academy, use the available draft export or lesson downloads to take the work with you. When working locally, save your package beside your editable copy. Connect each piece of evidence to its version and scenario.

<details>
<summary>Hint 1. Start with a reproducible check</summary>

Reduce the scenario to three steps. Prepare the input, perform the action, and inspect the output and state.

</details>

<details>
<summary>Hint 2. Prepare for a reviewer's question</summary>

Suppose you need to defend the project without the prototype. Take one trace row and name the model, version, and observation it leads to. Choose an alternative with a concrete cost.

</details>

<details>
<summary>Compare with the worked material after your attempt</summary>

Compare the way you present evidence with the [Nexus Service Desk example](../artifacts/capstone-lab-example.en.md). Consult the [review material](../artifacts/capstone-variants-review.en.md) for your chosen variant. Note how the constraints differ. In the defense, present your own decision and results.

</details>

### Assessment criteria

Score each area from 0 to 2: package completeness and traceability, consistency and defect finding, reproducible checks, change analysis, and clarity of the defense. Two points mean the result is present and traceable or reproducible. One means you can point to a specific gap. Zero means the result is absent or the check fails to support the claim. The maximum is ten. An unresolved contradiction or unsupported boundary needs an explicit condition before readiness can be reconsidered.

### Transfer

Run a shorter second defense. Ask a listener to choose an artifact and introduce a constraint you did not cover. Show which check you would add and which readiness claim you could revisit after running it.
