# Engineering portfolio and project defense

**Outcome.** You will assemble evidence of a working project, demonstrate it from a clean start, and respond to engineering objections.

During the defense, a reviewer may ask whether the earlier version can read a record created after an update. Show the active version, the database path, and readback of the exact record in a fresh process. Open the older snapshot separately so the reviewer can check the conclusion in a few steps.

## Connect the demonstration to a requirement

Start with a user need and one testable rule. Show a normal scenario and a boundary case, then restart and read the stored result. For booking, choose both adjoining and overlapping intervals. For enrollment, choose capacity and a seat released by cancellation. For Service Desk, show your scenario with records on two pieces of equipment.

The dossier links the requirement identifier, decision, package version and observation. Support critical claims with an exact command, input, log, or verification entry. Use the [editable dossier](../artifacts/capstone-lab-template.en.md) to separate the corrected result, regression, rollback, and snapshot evidence.

## Present in four steps

```mermaid
flowchart TD
    accTitle: Capstone defense sequence
    accDescr: Move from the user's need through the demonstration and evidence to the limits of the conclusion
    A["User need and criterion"] --> B["Working command and boundary input"]
    B --> C["Release, rollback and data evidence"]
    C --> D["Decision, limitation and answer"]
```

1. In one minute, explain the problem and identify the rule the audience will see.
2. In two minutes, run the program. Show a normal input, a boundary case, and readback of the persisted result.
3. In two minutes, identify the version and SHA-256, show the defect boundary, and demonstrate one piece of rollback or recovery evidence. Put the remaining records in your dossier.
4. Finish with a readiness decision and a significant limitation. Answer a question about your checks. Keep a local backup protocol in case the live demonstration is interrupted.

## Prepare answers to objections

| Reviewer question | Evidence to show |
| --- | --- |
| Can somebody repeat the result? | Command, clean directory, environment versions and actual output |
| What shows the intended defect was fixed? | Same input and assertion before and after the fix, followed by regression |
| What happened to the data after rollback? | Old and new records in the active database, and a snapshot at a separate path |
| What risks remain? | Specific limitations and checks needed before extending the release decision |

If you see a different result during the defense, check the version, database file and input. Record the open verification item in your dossier. The local program uses synthetic data. Server authorization, real notification delivery and PostgreSQL behavior require separate evidence.

## Self-check

1. What should you show a reviewer to connect an executed scenario to its requirement and version?
2. Which pair of runs demonstrates that a result survives a restart?
3. The snapshot holds one record and the active database holds two after rollback. How would you explain the difference?
4. Two builds have the same hash. What does this establish, and how would you prove the program works separately?
5. What should you do when a control result during the defense differs from your prepared protocol?

<details>
<summary>Recall the theory</summary>

A traceability matrix connects the requirement, decision, verification and actual observation. The evidence can be repeated with the identified package, input and environment.
</details>

<details>
<summary>Hint. Follow one matrix row</summary>

Take the audience from the original rule to the visible result. Identify the specific input that would produce a different outcome if the rule were violated.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Identify the requirement, package and input, then show an observed field or status.
2. Create the record in one process and read its identifier from the same file in a new process.
3. Rollback changes the program and preserves the active database. The separate snapshot reflects an earlier point in time.
4. The artifact is reproduced byte for byte under tested conditions. Installation and execution of the built package with tests establish behavior.
5. Preserve the actual output, verify the version and input, record the discrepancy, and withhold the unconfirmed readiness claim.
</details>

## Lab

Build a working product for one of the three variants. Submit source code, a release, a repeatable demonstration, and evidence for each required criterion. Defend one key decision with synthetic data.

### Start in a separate project

Open the [workshop case](../workshop-capstone-case.en.md), choose a [variant](../artifacts/capstone-variants.en.md) and download the starter. Write your goal, scope, tasks and testable criteria in a separate folder. Implement the central rule and demonstrate a working launch and file readback.

### Assemble the evidence

Run the targeted RED and GREEN, perform regression, and prepare a reproducible archive with SHA-256. Install the base and compatible new editions. Show old and new data after rollback and restore the snapshot separately. Preserve commands and output in the [dossier](../artifacts/capstone-lab-template.en.md).

### Defend the project

Open the editable presentation template from the documents panel. Include the goal, a key decision, a control run, the release, and a limitation. Rehearse an essential demonstration and a backup. Answer the questions in this lesson and check that the dossier links to each observable result.

<details>
<summary>Hint 1. Start with an observable operation</summary>

Pick a command that can be repeated without hidden steps. Record its requirement, data path, and the field the reviewer will see after the second run.
</details>

<details>
<summary>Hint 2. Confirm the limits of a claim</summary>

State the conditions for each claim. If you demonstrate rejection of an incompatible local schema, give the relevant versions, original input and the limits of that experiment.
</details>

<details>
<summary>Compare with the reference after trying</summary>

Open the [Service Desk reference dossier](../artifacts/capstone-lab-example.en.md) and the finished presentation. Compare the structure of the evidence and the defense with your own project. Use the requirements and data of your selected variant.
</details>

### Transfer

Imagine handing your project to a maintenance engineer. Write a short assignment to change one rule and propose a new boundary check. Ask a colleague to repeat a baseline scenario from your archive and identify the evidence of readiness. Record any clarification the handover required.
