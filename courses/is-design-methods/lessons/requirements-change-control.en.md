# Assess and agree on requirement changes

**Outcome.** Trace a change request from its goal to documents, models and checks. Determine what a change would affect and record a reasoned decision. Preserve agreed requirements while a request is unresolved. Start with the [acceptance criteria and open questions](quality-acceptance.en.md).

## Separate the request, the decision and the current documents

After agreeing the technical assignment and SRS, a stakeholder may send a new request. For example, “If the provider does not reply within two minutes, always send again.” First identify the outcome they need at work. A dispatcher may want to know whether the provider accepted a notification. The proposed timer already suggests an action, while allowable waiting and the rule for an unknown outcome still need agreement.

An agreed baseline names the version of documents and identifiers used for analysis. The change log shows who proposed a different behaviour, when, for what purpose, what was checked and which decision followed. While the decision is open, the current requirements and criteria guide development and checking.

A compact request record captures its source, goal, proposed change, baseline revision, current status, decision owner and an analysis reference. “Discussed in a conversation” does not identify who agreed or which wording they chose. Record support for the underlying need separately from approval of a specific revision.

```mermaid
flowchart TD
    accTitle: Reviewing a requirement change request
    accDescr: The reviewer clarifies the desired outcome and follows trace links to affected documents, models and checks. They either approve a new revision with verification or return the request for clarification and preserve the current baseline.
    A[Request and source] --> B[Clarify goal and conditions]
    B --> C[Trace impact and risk]
    C --> D{Change agreed?}
    D -->|Yes| E[New revision and checks]
    D -->|No| F[Keep baseline and clarify]
```

## Trace the request to an observation

Start with “source → requirement → scenario → criterion → evidence”. In M2, U4 → R4 → F7 → AC-04 → S5 links the provider statement to a payload field check. For a different request, find the chain that defines the affected boundary and follow its links. Other parts of the model may still be valid.

| What to trace | What it helps decide |
| --- | --- |
| Source and work goal | Who observes the problem and which fact would show it is solved. |
| Technical assignment and SRS | Whether scope, required behaviour, a field, a boundary interface, or just a proposed implementation changes. |
| BPMN, DFD and scenarios | Whether a new event, actor, state transition or external flow appears. |
| Criteria and evidence | How a current check would expose a violation and which new case would be needed after agreement. |
| Responsible parties and compatibility | Who can approve the change and how it affects saved data and the receiving side. |

The timer proposal would affect R3, the `PENDING` state, message F7, acknowledgement F8, branches S4 and S6, and Q2. S4 starts with known unavailability before acceptance. S6 starts with an unknown outcome after a lost reply. A universal timer retry erases that distinction. Sending again after possible acceptance could produce another notification. The teaching branch keeps unknown dispatch `PENDING` and suspends automatic retries until verified reconciliation.

Record alternatives in the impact analysis. First clarify which evidence the provider can supply and who checks it. Consider a dispatcher reminder to reconcile the outcome without sending a new message. A retry policy needs a separate agreement after Q2, compatibility analysis and a test for a lost acknowledgement. Keep the agreed baseline in use while these questions remain open.

## Record the decision and its verification conditions

Another reviewer should be able to reproduce the decision. Record the status, reason, responsible person and next verification. “Returned for clarification” means the idea was logged with specific questions while the current documents remain in effect. An approved change calls for a coordinated revision of the affected artefacts, its trace and its checks.

Review the minutes with a question: can someone who missed the discussion identify the proposal, the approved wording and its consequences? They should be able to find the previous rule, the proposed revision, its criterion, the basis for the decision and its owner. A paper model can check rules. It cannot observe a running integration.

## Self-check

1. For “send again after two minutes” name the work goal, the proposed solution and one unresolved question that needs agreement.
2. Explain why the available observations in S4 and S6 differ. Identify the documents, models and criteria that an automatic retry would affect.
3. A customer says “I support the idea”, while the decision owner has not approved new wording. State the request status, what happens to the current documents and which decision record is needed.
4. One person adds a field only in the SRS and keeps the minutes and test unchanged. Use the trace chain to show where the inconsistency becomes visible.

<details>
<summary>Recall the theory</summary>

Find the work goal and the current constraint. Follow the requirement to one scenario and its evidence.

</details>

<details>
<summary>Hint for impact analysis</summary>

For each artefact ask whether its current statement would still hold if the change were adopted. Record unresolved decisions separately so a reviewer can see why agreement is pending.

</details>

<details>
<summary>Compare after your attempt</summary>

In the example, the goal may be to learn the dispatch outcome. The timer is one implementation proposal. S4 has evidence of unavailability before acceptance, while acceptance is unknown in S6. R3, Q2, states, F7/F8 and their checks are affected. “I support the idea” is an input to discussion. The documents and tests remain the baseline until the decision owner accepts a revision.

</details>

## Lab

### Assignment and inputs

Develop and agree the technical assignment and requirements specification for Nexus Service Desk. Start with the [M3 case materials](../workshop-specification-case.en.md) and [M2 process models](../workshop-process-case.en.md). The document catalogue offers separate blank Word forms for the technical assignment and SRS. Use the [editable M3 worksheet](../artifacts/specification-lab-template.en.md) for the log and traceability. After capturing the baseline, examine new change request CR-01 from the brief.

### What to prepare

Document the problem, goal, stakeholders, scope, deliverables and acceptance approach in the technical assignment. Specify R1–R4, data, roles and interfaces in the SRS, link them to the agreed processes and keep Q1–Q2 in the question register. Add a glossary, label NFR-D1 as a teaching draft, and link AC-01–AC-04 with the M2 scenarios. Run a paper check of the existing criterion and predict how the proposed change would affect it. Complete the CR-01 request form, impact matrix, decision and teaching sign-off minutes.

### How to verify

Give the documents to another student. They can trace the source statement to the observation for each of R1–R4. They can explain how the new request would affect the boundary, model and check. The log shows which version is agreed, what is under discussion, who owns the next step and which revision remains in force.

<details>
<summary>Hint 1</summary>

Find the field in the proposed change. Separately record the work task that people expect the field to support.

</details>

<details>
<summary>Hint 2</summary>

Compare the proposed payload with the existing external flow and recover its verification case. In that case, try both message variants.

</details>

<details>
<summary>Worked example after your own attempt</summary>

[Completed log, traceability matrix and sign-off minutes](../artifacts/specification-lab-example.en.md). Compare its trace with the filled technical assignment and SRS from the document catalogue.

</details>

Transfer the method to ordering a library book. The agreed notification service receives only an order number, and an employee proposes adding the book title to support sorting. Record the existing payload limit, the affected flow, a negative test and a question for the process owner.

<details>
<summary>Compare the transfer exercise after your attempt</summary>

The constraint applies to the field set at the notification service boundary. A separate test includes the book title and detects the extra field. Ask where sorting is actually needed and who uses its result. During review, the outgoing message keeps its current field set.

</details>
