# Assemble a complete project

**Outcome.** Assemble a versioned set of documents and models, explain what each item is for, and follow one requirement from the interview to its evidence.

## A question for the next team

A dispatcher sees two identical rows in a list. A developer checks the data model, a tester checks a scenario, and a manager checks an acceptance criterion. To reach the same answer, they need a shared source and stable locations in the documents. If each starts from a separate copy of the requirement, their versions will soon drift. A project package ties these materials to a version and provides an index for finding them.

In Nexus Service Desk, M1 established goals, roles, scope, and sources. M2 connected user actions to the AS-IS and TO-BE processes. M3 recorded requirements and acceptance criteria in the project specification and SRS. M4 expressed data constraints in an information model and checked some of them in an educational SQLite database. M5 linked the interface design and interactive prototype to scenarios. M6 brings these results together for independent review.

## Assemble the package around decisions

| What you need to find | Where to look | What to confirm before handing it over |
| --- | --- | --- |
| Purpose, stakeholders, scope, and requirement source | Cover, contents, domain analysis, and M1 interviews | There is a version, a decision owner, and a list of open questions |
| What changes in the workflow and who acts | M2 BPMN/DFD, scenarios, and boundaries | Actor, action, object, and recipient agree |
| What the project promises and how it is accepted | M3 project specification, SRS, AC criteria, and change log | Each decision has one authoritative location |
| What is stored and what is sent | M4 data model, dictionary, relationships, and constraints | The stored record has a separate outbound projection |
| What the user will see | M5 interface design, prototype, and results | States trace to scenarios and requirements |
| What was checked and what remains | M6 trace matrix, acceptance checks, results, risks, conclusion, and appendices | Versions, observations, and limits are easy to find |

```mermaid
flowchart TD
    accTitle: Project package from interview to checks
    accDescr: Interviews lead through processes and requirements to the design, scenarios, and evidence.
    I["M1: interviews"] --> P["M2: processes and scenarios"]
    P --> R["M3: requirements and criteria"]
    R --> D["M4: data"]
    R --> U["M5: interface"]
    D --> E["M6: scenarios and results"]
    U --> E
```

## Follow one complete trace

A staff member needs the number of a saved service request. Follow U1 and U2 to UC-01 and UC-02, then to R1 and AC-01. Find the saved record in the model by `request_id`. In UX-01 and UX-07, verify how the interface displays the number. For S1, prepare valid input, save the request, open the record, and compare the number. Point the matrix to the actual observation and name the environment. If the check has yet to run, mark it as planned and state the expected result.

You can follow this path in reverse. If UX-07 shows a number, confirm the state it represents and the requirement that calls for it. If two documents both appear to own the decision, point to the approved source and record which copy needs repair.

## Make the status of every claim clear

“Specified in the project specification” records an agreement. “Expect R-101” defines a check. “The local prototype showed R-101” records an observation. M4 verified constraints in an educational SQLite model. M5 simulates roles and notification outcomes with synthetic data. F5 resets the prototype session and the lab draft is saved separately. Real authorization, delivery, and behavior under load each need their own evidence. Q1 and Q2 remain open. CR-01 awaits clarification.

## Self-check

1. Where would you look for the rationale behind the scope of a role in a scenario?
2. Where can you find the obligation that limits the outbound data?
3. The matrix contains AC-01 and S1, but the evidence cell is empty. What can you claim in the defense?
4. Why should you compare a prototype state with both the model and the user scenario?
5. How would you propagate a correction when the same text is in the specification and an appendix?

<details>
<summary>Recall the theory</summary>

The project specification and SRS record what was agreed. The model and interface express it. The scenario defines a check, and the results say what happened in a particular run.

</details>

<details>
<summary>Start with one requirement</summary>

Take R1 and answer three questions. Where does it come from? Where is it expressed in the design? How will I tell whether it is met?

</details>

<details>
<summary>Compare your reasoning after trying</summary>

Trace the role boundary to the source analysis and scenario. Check the external projection against R4, the dictionary, and AC-04. An empty evidence cell for AC-01 means that the criterion and plan are available. For duplicated text, identify the approved source, correct the downstream reference or copy, and document the discrepancy.

</details>

## Practice

### Task and inputs

Open the [Nexus Service Desk case](../workshop-capstone-case.en.md). Assemble a package index and fill two trace rows for R1 and R4. For D6-01, find an artifact at each link in the chain and record any gaps. When a document refers to an approved decision, include its version. Keep the statuses of Q1, Q2, and CR-01 separate.

### What to produce

Prepare a one-page index with version, purpose, package location, and status. Add two trace rows and one evidence entry. For R4, name the single outbound field and point to the restriction. Link the check to its expected result and identify which part has actually run.

<details>
<summary>Hint 1. Find the commitment</summary>

Circle the verb and object in each requirement. Look for documents that can affect the meaning of that action and object.

</details>

<details>
<summary>Hint 2. Build a minimal trace row</summary>

Record the source, requirement, scenario, model or UI, criterion, check, and evidence location in order. Name any missing link explicitly.

</details>

<details>
<summary>Compare after your attempt</summary>

The R4 path is U4 → R4 → F7 → `ProviderPayload` → AC-04/S5 → UX-11. Equipment code and description remain in the record. The acceptance package shows only `requestNumber` crossing the boundary. If you run S5 in the educational prototype, name that environment and record the observation.

</details>

### Transfer

Choose a requirement from the [independent project variants](../artifacts/capstone-variants.en.md). Create an index entry before choosing the implementation. State what a teammate could check and which document you would add if a link were missing.
