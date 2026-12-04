# Choose a development approach

**Outcome.** You will propose a way to organize a specific project, identify the first risk to test, and state when you would reconsider your proposal. In the lab, you will apply that plan to a working Nexus Service Desk slice and collect your own run results.

## Start with a risk that could change the plan

The workshop faces two questions. Will a clear rejection help a novice fill in the request? Which fields can other parts of the system treat as required? A short demonstration with several synthetic examples helps answer the first question. Agree on the second before other components and checks depend on it. When you change your approach, preserve agreed boundaries and name the requirement that still needs clarification.

Start with the facts. Record what changes, who can provide feedback, how soon they can give it, and how much work a late change could affect. Identify a small working result you can show on its own. If time or cost is unknown, describe the dependency and plan how to gather the information.

## Turn conditions into an engineering decision

| Project condition | Possible approach | Benefit | Cost or risk |
| --- | --- | --- | --- |
| A mandatory boundary is stable and other parts depend on it | Agree on the contract and control cases in advance | Teams rely on the same inputs and outputs | A faulty assumption may surface late |
| A reviewer is available while message wording remains uncertain | Run a short iteration with a demonstration and the same case repeated | Check quickly whether someone can correct their input | Requires reviewer time and a record of observations |
| Capabilities are independent and checkable | Deliver small increments in dependency order | Each step has a visible working result | A fragment is useful only if there is an observable outcome |
| Access to the environment is rare and integration is costly | Agree on checks early and prepare a local run | Use the short window for the riskiest integration | Local checks cover only part of integration |

Consider at least two combinations. For each, record which risk it reduces, what work it adds, and which observation would make you reconsider. A possible reconsideration rule is “If two reviewers interpret the message consistently in a repeat run, keep the weekly contract check and gather feedback on the next slice.” This is a planning rule until the class runs the check.

```mermaid
flowchart TD
    accTitle: Choose an approach around an observable risk
    accDescr: Facts identify the risk and help the team choose an early check and a condition for reconsidering the approach.
    A["Facts and constraints"] --> B["Risk that could change the plan"]
    B --> C["Two ways to organize the work"]
    C --> D["First checkable outcome"]
    D --> E{"Has the review trigger been met?"}
    E -->|"No"| F["Continue with the chosen approach"]
    E -->|"Yes"| C
```

## Carry the plan from requirements through maintenance

Record five handoffs in your plan. First, the requirement determines what the slice verifies. The design records its boundary and expected outcomes. Implementation provides runnable code. Checks link inputs, actual JSON, and exit codes. Approval for the teaching release requires an explanation of results and known limits. For maintenance, decide how to log an observation, who reviews it, and which check they would repeat.

This module’s slice reports whether input is valid. **Saving and issuing a number come later.** Successful registration under R1 requires saving before issuing a number. The following modules retain safe repeat handling under R2, separate dispatch outcomes under R3, and requestNumber as the only external field under R4. This run verifies none of those future actions. Q1 and Q2 remain open. CR-01 is back for clarification, and CR-02 is a separate proposal under review. No implementation has been agreed for those entries.

## Self-check

1. Reviewers agreed on the data boundary but have not settled the wording of the rejection message. Why might the two decisions need different working rhythms?
2. How does “run the check on Friday” differ from a criterion for approving the teaching release? Write one observable criterion.
3. The reviewer missed the demonstration. Which results can you gather now, and which claim must remain open?
4. Another department asks for an export of all requests. How would you decide whether to revisit the approach? Why is the request outside this slice’s criteria?
5. The slice returned ready_to_save. How would you describe that observation during a demonstration, and what would you plan to verify R1?

<details>
<summary>Recall the theory</summary>

A model organizes the order of work and its feedback. The cost of a late change depends on the number of dependent decisions and repeated checks. Approval depends on an observation another person can verify.

</details>

<details>
<summary>Hint. State the condition for your choice</summary>

Complete “We chose this order because…, and we will reconsider if we see…”. Identify the source, who observes it, and the experiment or run needed to verify it.

</details>

<details>
<summary>Compare your answers after trying</summary>

The team can agree on the mandatory boundary first and refine wording in a short cycle. An approval criterion includes input and output, such as valid synthetic input returning ready_to_save and code 0. Without a reviewer, the local technical checks can proceed while ease of use remains an open question. Record the export as a separate proposal with a purpose, recipient, and scope. The ready_to_save status confirms validation. To verify R1, observe the saved record and its corresponding number after the save completes.

</details>

## Lab

### Task and inputs

Read the [course case](../workshop-lifecycle-case.en.md). Choose one variant below. All variants use the same teaching intake program with the synthetic fields reporter, equipment_code, and description. Explain how the circumstances of your variant affect the order of work and checks.

| Variant | What you know | Question to resolve |
| --- | --- | --- |
| A. Dependent release | In three days another component will start reading the validation result. The field contract is agreed. One reviewer is available tomorrow | What needs agreement before integration, and what can you show tomorrow? How will you verify that a refinement preserves the result? |
| B. Unclear message | The operator can take part in two 15-minute sessions. The result format is known. It is unclear whether a novice can use the message to correct invalid input | What do you need to observe in each session? Which outcome would change the order of subsequent work? |
| C. Limited environment access | The reviewer’s teaching environment is available once a week. A local interpreter is available today. The project parts can be checked independently | What can you check today, and what waits until the shared environment opens? How will you record the status of each result? |

### What to produce

Fill in the [editable template](../artifacts/lifecycle-lab-template.en.md). Specify the constraints and one primary risk. Compare two possible approaches with different costs and choose one. From requirements through maintenance, show which artifact each step hands over and what would trigger a review of the plan. Name the person responsible for observing the outcome. Mark planned checks separately.

Unpack the lab files from “Documents and templates” or open the artifacts/intake directory in the course package. In Windows PowerShell, run the following from the intake directory:

```text
Get-Content -Raw fixtures/valid.json | python main.py
$LASTEXITCODE
```

In cmd and Bash, run `python main.py < fixtures/valid.json` and check the exit code immediately. If your installation uses python3, use that command name.

Copy the valid sample into your working directory. For the first negative case, set description to an empty string. For the second negative case, change exactly one other field, such as setting equipment_code to a number instead of text. For each of the three inputs, predict the expected status before running. Then record the actual JSON and exit code. Each negative result must differ from the successful result. Sample values and names are synthetic. The lab requires no network calls.

<details>
<summary>Hint 1. Identify the dependency first</summary>

In A, another component starts reading the result. In B, operator time is limited. In C, distinguish a local technical run from a demonstration in the shared environment. For each variant, start with a risk that has a checkable signal.

</details>

<details>
<summary>Hint 2. Change one field at a time</summary>

Use an input that has already produced a successful status. Change only description and repeat the command against the copy. If the output changes, you can connect the difference to the field more easily. Read the exit code immediately after each run.

</details>

<details>
<summary>Compare with the worked material after your attempt</summary>

Open the [worked example](../artifacts/lifecycle-lab-example.en.md). For the valid file, check for ready_to_save and exit code 0. A blank description returns invalid, with field description and reason required_text in errors, and exit code 2. The other negative case checks a different field. Use your run to read the error. Neither number issuance nor record creation is part of this run. Compare the approach in the example with your own. In A, prioritize a shared contract and a compatibility check before integration. B calls for observations of input correction in both sessions. In C, separate the local run result from the status of checks in the shared environment.

</details>

### Assessment criteria

Award 0–2 points each for facts and risk, comparison of two approaches, linked handoffs, observed runs, and a justified approval decision with a review trigger. Two points mean the result is explained and verifiable. One point means part of the evidence or connection needs clarification. Zero points mean there is no result or evidence. For approval, compare at least three actual runs with predictions and record the remaining limits.

### Transfer

The reviewer for your chosen variant suddenly cancels the next demonstration. Change only one plan entry and one approval criterion. Name the result you can still check locally and the conclusion that remains open.
