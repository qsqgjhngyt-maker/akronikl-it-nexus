# Write a technical assignment

**Outcome.** Build a draft technical assignment from interviews, a process view and scenarios. Tell the customer which outcome is in scope, who accepts it and how acceptance can be demonstrated. Use the [Module 2 cases](../workshop-process-case.en.md) and [Module 3 inputs](../workshop-specification-case.en.md).

## Work out what needs agreement

The workshop coordinator wants to find requests even when notifications are delayed. A developer suggests a new dashboard and the dispatcher wants to see the delivery outcome. They are talking about the same system from different roles. Before selecting a user interface, agree on the outcome the workshop needs and how the customer will see that it has been delivered.

A **technical assignment**, called TZ here, records the agreed outcome of the work. Describe purpose, goals, scope, stakeholders, main obligations, constraints, deliverables and acceptance. It gives the customer, implementer and reviewer a shared reference. In the following lesson, the software behaviour is specified in more detail in an SRS. Both documents point to the same requirements.

| Reader | Question they ask | Draft section that helps |
| --- | --- | --- |
| Customer | What will change in the way we work? | Goal, project scope and the outcome for each stakeholder. |
| Implementer | What work is agreed and which external services does it depend on? | Obligations, constraints, inputs and deliverables. |
| Reviewer | How do I distinguish a fulfilled obligation from an assumption? | Scenario, criterion, evidence and decision on agreement. |

Consider a similar library request. “We need a large renew button” may mean that a reader cannot find the new due date after renewing a book. Check the goal with the reader, then record the expected outcome. Discuss button placement when designing the interface. If the customer gives a reason for the button size, such as using a touchscreen while wearing gloves, clarify it as a separate constraint and agree on how it will be checked.

## Assemble the document through four decisions

1. **Identify the goal and stakeholders.** Clarify the working situation that calls for the system. Use U1–U4 from the [interview case](../workshop-case.en.md). Separate the employee who registers a request, the coordinator who retrieves it and the dispatcher who checks delivery. One person may play the customer and reviewer in the exercise. Keep responsibilities for agreement explicit.
2. **Set the boundary.** Use the as-is and to-be views to distinguish the workshop's work from the duties of the external participant. In the first version the workshop registers and keeps requests, issues a number, supports lookup and sends only the number to the provider. The provider acknowledges acceptance. Verifying that a person read the message is possible additional work and needs its own decision.
3. **Record obligations and deliverables.** Retain R1–R4 and link them to the agreed models and scenarios. The acceptance material in this exercise includes the technical assignment, SRS, Module 2 models and verification log. Record what happens if information is still incomplete. Q1 on number issuance time and Q2 on waiting and retry conditions remain open.
4. **Define acceptance and review.** Link each obligation to an observable result. In S1, for example, the reviewer records the saved number, refreshes, looks up that number and checks the equipment. Ask the customer to review purpose and scope, the implementer to review feasibility, and the reviewer to reproduce the scenario. Record the version and decision on every open comment.

```mermaid
flowchart TD
    accTitle: How to assemble a technical assignment for agreement
    accDescr: The team clarifies the request through interviews and a model of the work. After deciding purpose and scope, it records obligations, questions and acceptance. Stakeholders agree on a version or return it for clarification.
    A[Customer request] --> B[Interviews and work model]
    B --> C[Purpose and project scope]
    C --> D[Obligations, questions and acceptance]
    D --> E{Comments to resolve?}
    E -->|Clarify| B
    E -->|Agreed| F[TZ version]
```

## Check the draft against one working case

Start with a case. During the provider outage the coordinator still needs to handle saved requests. Set the starting conditions and ask two stakeholders to explain what they will see. In S4 the coordinator finds `R-101`, and the dispatcher sees `PENDING`. On the specified recovery step, reliable acknowledgement for the same dispatch supports recording `ACCEPTED`. The request number remains unchanged. In the technical assignment, record the obligation and how it will be accepted. The SRS will give more detail about the inputs and outputs.

| Draft wording | What to clarify | How to record the outcome |
| --- | --- | --- |
| “The system must work quickly.” | Whose time, start and end events, test conditions and acceptable limit. | Record Q1, name its owner and leave the limit for agreement. |
| “Every form submission creates a new request.” | What about an exact replay by the same employee under the same key? | Identify the contradiction with R2 and use the agreed cases S2a, S2b and S3 to correct the wording. |
| “There is a provider integration.” | Who sends the message, which fields cross the boundary and how is acceptance observed? | Link the obligations to R3 and R4 and name evidence S4 and S5. |
| “Build the form with the chosen framework.” | Which mandatory constraint justifies this technology? | Record the rationale if the constraint was agreed. Technical options can be compared and justified separately. |

A common mistake is agreeing to the single line “Works during failures”. Registration, lookup, provider rejection and a missing response call for different observations. Ask the reviewer to show which one they can reproduce. If the text fails to identify an initial state and a criterion, send it for clarification.

Check the scope of a reference standard against the work. GOST 34.602-2020 applies to a technical assignment for the creation, development or modernisation of an automated system. GOST 19.201-78 covers the structure and format of a technical assignment for a program or software product. ISO/IEC/IEEE 29148:2018 is an international reference for requirements engineering in systems and software. Check the relevant edition and the rules for your document. The course sample is for practice, and conformity requires a separate assessment.

## Self-check

1. The provider acknowledges acceptance of `R-101`. Which evidence comes from the workshop, which comes from the provider, and what additional evidence would establish that someone read the message?
2. A draft promises both the old number and a new saved record on an exact replay. Find the contradiction and name the scenario that exposes it.
3. What can the customer agree on now and what stays in Q1? Compare finding a saved request and asking for its number “quickly”.

<details>
<summary>Review the concept</summary>

Choose one situation and record the goal, scope and observable result. Then separate the items that can be agreed now from the conditions that need clarification.

</details>

<details>
<summary>Hint for the exercise</summary>

Put yourself in the reviewer's role. What do you see after refresh? Which external event does the dispatcher record? What information would make a separate timing measurement possible?

</details>

<details>
<summary>Compare after your attempt</summary>

The workshop retains the request and dispatch state. The provider acknowledges acceptance, and reading needs its own evidence. An exact replay in S2a preserves one record and returns the previous number. A new record would contradict R2. S1 already checks lookup after refresh. Q1 still needs a start event, end event, conditions and a limit.

</details>

## Portfolio practice

### Assignment and inputs

Read the [Module 3 inputs](../workshop-specification-case.en.md). Use two draft statements as a short exercise. The first asks to “always finish a request when the notification is sent”. The second asks to “find it by number even when the provider is down”. Trace S4 and note where the statements permit different interpretations.

### What to prepare

Draft a technical assignment section in four short parts. Record the goal and stakeholders, the functions and external exchange in scope, the retained obligations and open quality question, and the starting state, action and observation for acceptance. Keep this work to compare with your SRS in the following lesson.

### How to verify

A reader can reconstruct what the workshop checks and what evidence the provider supplies. “Finish” is tied to a specific state, and number issuance and lookup can be observed independently of dispatch. R1–R4 and the open timing question remain visible. The draft makes no commitment about an individual reading the message.

<details>
<summary>Hint 1</summary>

Ask two stakeholders what “finish” means. Record each source of evidence and where it can be seen when the provider is unavailable.

</details>

<details>
<summary>Hint 2</summary>

Give the reviewer starting records. Write separate checks for retrieving a saved record and checking dispatch. Leave the acceptable wait open for agreement.

</details>

<details>
<summary>Compare after your attempt</summary>

An acceptable draft states that the employee receives a number after saving and the coordinator finds `R-101` after refreshing. The record and dispatch have their own acceptance checks during an outage. Dispatch stays pending until acknowledgement and only the number from the request fields goes to the provider. Clarify “finish” if a reader treats it as the end of a repair or proof that someone read the message. The reviewer uses S4 to observe dispatch apart from the saved record. Q2 covers the waiting time.

</details>

Transfer the method to an electronic library application. A librarian accepts the application, the reader sees a number and an external service performs printing. Record the work boundary, two acceptable pieces of evidence and one condition to clarify. [Next lesson](requirements-specification.en.md)
