# Manage project changes

**Outcome.** Analyze a change request, identify affected decisions and checks, and make a recommendation with conditions that a project owner can act on.

## Turn a request into a decision you can verify

A coordinator asks: “Can I export saved requests with their equipment codes and descriptions for internal reconciliation?” Record this as CR-02. Before promising a button, ask what discrepancies the coordinator looks for, how often the work occurs, how many records are involved, and who needs to see the output. A filter within the existing system might meet the need.

The change log records the date, requester, problem, proposed scope, affected documents and checks, options, open questions, and decision owner. CR-02 is under review. The current workflow, roles, access, and outbound projection remain in effect. A project document can describe an option before approval if the proposal is clearly labeled and kept separate from approved commitments.

## Compare the request, a defect, and the current agreement

| Record | What happened | Boundary | Current decision |
| --- | --- | --- | --- |
| D6-02 | The practice copy contains an extra outbound field | The copy conflicts with F7 and the external interface in the SRS | Correct the copy and verify R4 |
| CR-01 | The proposal would give the equipment code to the provider | The provider would receive a different message | Awaiting clarification, only requestNumber is currently sent |
| CR-02 | The coordinator requests a separate internal export of saved requests | A new scenario, output, and access conditions may be needed | Under review, no export exists in the current version |

D6-02 restores an approved commitment. CR-01 would change the outbound data boundary. CR-02 proposes a separate internal output. “For internal use” describes the purpose. Choosing a solution still requires an agreed recipient, a place to keep copies, and someone responsible for access.

```mermaid
flowchart TD
    accTitle: A change request and the approved version
    accDescr: Log the request, assess its impact, and wait for a decision. Approved changes ship with updated checks.
    A["Request and reason"] --> B["Scope and impact"]
    B --> C{"Owner decision"}
    C -->|"Open"| W["Current version remains in effect"]
    C -->|"Approved"| D["New version of documents and checks"]
```

## Map the impact in small steps

1. Clarify the reconciliation task. Which discrepancy matters? Is a date range sufficient? Who gets a copy and where should it be kept?
2. State the boundary. The proposal covers a separate internal list of saved requests. R1–R4, retry behavior, and notification states remain in effect. Q1/Q2 and CR-01 have their own entries.
3. Link possible changes to artifacts. Potential impacts include a coordinator scenario, an access rule, a view built from existing fields, a clear empty state, the specification and SRS, the interface design, and new checks. Explain whether the data model would need new stored information.
4. Compare the options. An on-screen query limits copies and may not support work outside the system. A file makes reconciliation easier and needs a recipient and handling rules. Keeping the current process avoids delivery effort and leaves the manual work in place. State when each option makes sense.
5. Plan checks. Include only saved records, show output to the agreed recipient, and make an empty result clear. S5 still expects one outbound field. The new feature's checks stay planned while review is open.

## Self-check

1. Why does the same field name have different implications in CR-01 and CR-02?
2. What should the change log show if the recipient's role has yet to be agreed?
3. Which documents would a new user scenario affect? What might stay the same in the data model?
4. How would you confirm that the internal export leaves the provider message intact?
5. When would you update the approved trace matrix and rerun affected checks?

<details>
<summary>Recall the theory</summary>

A change request records a need and a proposal. The current version reflects approved requirements. A new set of commitments follows the owner's decision and a coordinated update to artifacts.

</details>

<details>
<summary>Hint for building an impact map</summary>

For every new action, name the role, input, output, recipient, and constraint. Compare each with the current documents.

</details>

<details>
<summary>Compare your reasoning after trying</summary>

CR-01 concerns the provider, and CR-02 concerns internal reconciliation. A recipient decision still pending is an open question. Review the workflow and scenario, and justify any new stored data. Preserve AC-04/S5 for the external projection. Update the approved matrix after the owner approves a new version.

</details>

## Practice

### Task and inputs

Use the [case](../workshop-capstone-case.en.md) to prepare D6-05 for CR-02. Present two feasible alternatives and a deferral option that lets the owner clarify the need. Compare this request with CR-01 and the D6-02 defect. State which boundary each decision preserves.

### What to produce

Prepare a CR-02 entry, an impact table pointing to documents, and at least three planned checks. Add a decision criterion and questions about the recipient, record selection, and handling of copies. Preserve the current status of R1–R4.

<details>
<summary>Hint 1. Identify the recipient</summary>

Start with two roles. Who can see the saved record now? Who would receive the proposed output? Keep these decisions separate until they are agreed.

</details>

<details>
<summary>Hint 2. Test the boundary and the empty case</summary>

Describe the selection rule and the empty result. Review the proposed output separately from the provider message checked by S5.

</details>

<details>
<summary>Compare after your attempt</summary>

Keep CR-02 under review until the owner confirms the recipient, selection, and handling of copies. Both an on-screen query and a file are options to consider. The approved external projection has one field, `requestNumber`. Correct the defective copy using R4. Record any changed commitment as a separate decision.

</details>

### Transfer

Choose an [independent variant](../artifacts/capstone-variants.en.md). Select its change request, write one impact row for a testable constraint, and identify a question whose answer would change your recommendation.
