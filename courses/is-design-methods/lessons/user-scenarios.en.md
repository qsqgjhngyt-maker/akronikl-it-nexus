# User scenarios: main flow, alternatives and exceptions

**Outcome.** Write a Use Case and a User Story for workshop roles. Separate a main flow, a successful alternative and an exception. Trace acceptance criteria to observable outcomes and assemble a project portfolio. Start with the [two data-flow views](data-flow-models.en.md).

## Pick a form that answers your question

An employee loses the reply after registration. They need to know which number identifies their request. The coordinator has another job. They look for the saved request while the provider has still not accepted the notification.

A **Use Case** describes interaction with the software to achieve a goal. Record the actor, preconditions, trigger, main flow, branches and observable end state. One use case usually contains several scenarios. A scenario selects one path with specific inputs and a known state.

A **User Story** briefly links an actor, a need and its value. It helps agree why the work matters. To verify it, add criteria with starting conditions and observable results. A story alone establishes no algorithm, API fields or dispatch retry decision.

| ID | Statement | Purpose |
| --- | --- | --- |
| US-01 | As an employee, I want a stable request number so that resubmitting the form can refer to the same record. | Clarify the value of a stable number and verify R1 and R2. |
| US-02 | As a coordinator, I want to find saved requests during a dispatch outage so that I can continue handling repairs. | Verify lookup under R1 and the availability of a saved record under R3. |
| UC-01 | An employee saves a request and receives the registration outcome. | Walk through first submission, exact replay and a conflict. |
| UC-02 | A coordinator looks up a saved request by number after refreshing. | Verify the same number and equipment independently of delivery acknowledgement. |

## Walk through the main flow and two branches

For UC-01, assume the employee is known to the software, the equipment exists, the form contains its code and a description, and the client provides an operation key. The employee submits the form. The software validates it and looks up the employee and key pair. If the pair is new, the software saves one request and issues its number. Success means the record is saved. Provider acknowledgement belongs to dispatch and is established separately.

```mermaid
flowchart TD
    accTitle: Three outcomes of UC-01 after input validation
    accDescr: For a new employee and key pair, a request is saved and numbered. For a known pair, the same fields return the same number. Changed fields yield a conflict and preserve the original record.
    A[Valid form and key] --> B{Pair already exists?}
    B -->|No| C[Save and issue number]
    B -->|Yes| D{Do fields match?}
    D -->|Yes| E[Return the same number]
    D -->|No| F[Explicit conflict]
    F --> G[Original record unchanged]
```

An exact replay is a successful alternative. In S2a, `staff-a` uses the same `K-7` with the same code and description. The earlier number returns and the registry does not grow. In S2b the key matches but the employee is `staff-b`. That operation is independent. Their first submission follows the main flow.

Changed input under the existing pair is an exception. In S3, `staff-a` submits `A-18` using the key already recorded for their original request. The program reports a conflict, and the saved card still refers to `A-17`. Changing the description has the same effect. “Replay the request” is ambiguous. Put the starting fields, employee and key in the evidence row.

UC-02 starts in another state. The coordinator has `R-101` and the record already exists. They refresh, enter its number, open the saved card and check the equipment. The observation survives a provider outage. Notification acceptance is recorded separately in the dispatch log. This is why provider rejection does not make a successful registration fail.

## Record criteria before running a scenario

“Given → when → then” makes a criterion testable. “Given” records actors and existing records, “when” specifies an action, and “then” tells the reviewer what to observe and where. First capture the criterion and prediction. Fill a separate observation field after the run. If the model differs from your prediction, keep both.

| ID | Requirement and scenario | Observable outcome |
| --- | --- | --- |
| AC-01 | R1 · S1 · UC-01 and UC-02 | The program saves the request and issues a number. After refreshing, the coordinator reads the same record by that number. |
| AC-02 | R2 · S2a, S2b, S3 · UC-01 | Exact replay returns the earlier number. The second employee's first use of the same key gets a distinct record. Changed input under the same employee and key conflicts. |
| AC-03 | R3 · S4 · UC-02 and dispatch log | The request stays available during provider unavailability. Dispatch remains pending and changes only after acceptance is acknowledged. |
| AC-04 | R4 · S5 · provider payload | The observed request field list sent to the provider contains only `requestNumber`. |

For AC-03, given a readable `R-101` card, pending dispatch and an explicit report of provider unavailability, when the coordinator refreshes and looks up the card and the dispatcher checks status, then the same card appears while dispatch is `PENDING`. In the paper model the reviewer separately supplies evidence of acceptance after recovery and checks for `ACCEPTED`. Original recording and later confirmation now have distinct events and evidence.

When a reply is lost, leave the acceptance outcome unknown and record what else you need to see. The teaching model pauses automatic retries until reconciliation. This differs from an explicit rejection. Keep Q2 open for allowable waiting and the full rule for next actions. “Instantly” and “quickly” still need Q1. The paper run helps prepare a later measurement in an implemented program.

## Self-check

1. For UC-01 distinguish first submission, replay of the original fields and a changed description under the same key. For each branch state the visible outcome and record state.
2. A reviewer says “R3 passes because someone read the message”. Formulate the observation that AC-03 and S4 actually require.
3. For US-02 write a “given → when → then” criterion with a request number, provider status and observer. Name one claim that the run cannot support.
4. Trace AC-04. Which model shows the boundary rule and where should the scenario inspect the received fields?

<details>
<summary>Recall the theory</summary>

State the actor's goal. For each possible outcome record an input, an action and an observation.

</details>

<details>
<summary>Hint for the comparison</summary>

Check the employee and key pair before comparing fields. When inspecting dispatch, look separately at the request card and the dispatch log.

</details>

<details>
<summary>Compare after your attempt</summary>

A new pair saves a request. Exact replay returns the old number without a new record. A changed description for the same pair yields a conflict and leaves the original intact. AC-03 proves that the card stays available and ties status to provider evidence. It does not test a human reading the message. F7 shows the AC-04 boundary rule, while S5 observes the field list in the teaching run.

</details>

## Lab

### Assignment and inputs

Open the [process design brief](../workshop-process-case.en.md) and the [editable M2 worksheet](../artifacts/process-lab-template.en.md). In the current workflow an employee requests a repair, the coordinator assigns its number manually, and the dispatcher sends only that number to the provider. For the target workflow use agreed R1–R4, teaching inputs `staff-a`, `staff-b`, `K-7`, `A-17`, `A-18` and six verification rows S1, S2a, S2b, S3, S4, S5.

### What to prepare

Model the current and target workflows with actor labels and acknowledgement events. Add DFD context and detail with the F1–F8 balance table. Record UC-01 with its main flow, successful alternative and conflict, UC-02 with lookup during provider unavailability, and two stories. Link every scenario to R1–R4 and AC-01–AC-04. Run the paper or spreadsheet model and record predictions separately from observations.

### How to verify

Ask a classmate to reproduce the branches from your document. The first submission and the second employee's operation have distinct numbers. Exact replay keeps the earlier number, and conflict keeps the original fields. During an outage the card stays readable while dispatch awaits evidence of acceptance. The provider message contains only the request number. The report lists Q1, Q2, the bounds of the paper run and where a later instrumented check would belong.

<details>
<summary>Hint 1</summary>

Begin with the employee action and the state before it. Match the result to one case and find its requirement.

</details>

<details>
<summary>Hint 2</summary>

Compare the F7 field set with S5. For S4 compare the registry and dispatch log before and after acknowledgement is observed.

</details>

<details>
<summary>Worked example after your own attempt</summary>

[Completed models, scenarios and observations](../artifacts/process-lab-example.en.md).

</details>

In exploratory S6, a reply is lost after possible provider acceptance. Explain which evidence would establish the outcome and which decision about the next action remains open. Transfer the method to a rental service that sends receipts through an outside provider.

<details>
<summary>Compare the transfer exercise after your attempt</summary>

With a lost reply, the workshop observes only that acknowledgement has not arrived. A reliable provider receipt or another agreed source is needed to resolve the outcome. Record uncertainty and keep automatic retries paused until that evidence exists. Verify the rental order and receipt status separately. Agree who can decide to retry delivery.

</details>
