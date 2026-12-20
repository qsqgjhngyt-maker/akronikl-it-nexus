# Assemble an architecture package

**Outcome.** Assemble documents for three readers and explain why one diagram needs another view. Start with [module 5 results](../artifacts/quality-lab-example.en.md) and [the capstone brief](../workshop-defense-case.en.md).

## One service, different questions

The requester wants to know whether the coordinator can continue during a notification outage. The developer needs to know where registration ends and who retries dispatch. The reviewer wants the failure, the data before and after it, and the limits of the result. All three are concerned with the same request. Each opens a different set of documents.

An **architecture view** answers a set of questions about the system. Context shows people and external systems. Containers explain which parts perform the work. Components expand one part. A sequence gives the order of actions. ER and state diagrams show what persists between them.

| Reader | Documents to open | How to check that they answer the question |
| --- | --- | --- |
| Requester | [C4 context](system-context.en.md) and R3 | Identify the service boundary and the outcome preserved during provider failure |
| Developer | [Containers](container-responsibilities.en.md), [components](component-boundaries.en.md) and [states](request-lifecycle.en.md) | Each operation and record has an owner |
| Reviewer | [OpenAPI](../artifacts/workshop-interface.openapi.json), [ER and constraints](data-relationships.en.md), [Q log](../artifacts/quality-lab-example.en.md) | A scenario ties an expected outcome to an observation |

## Check one journey

Follow the request number from creation to readback. One transaction commits the request and the dispatch job. The API then returns the number. The worker uses it in a separate message. If the provider acknowledgement is lost after commit, the repair and its dispatch still occupy separate states. The resulting description should give the same responsibilities to the same participants across views.

Record the version, author, scope, editable sources and review criteria. Title each diagram, explain its boundary and label relationship directions. [ADR-003](../artifacts/data-lab-example.en.md) records the rationale for separate states. State what event would lead to revisiting it.

## Build a small package for R3

The provider does not answer and the coordinator needs saved request R-101. Start with one statement on the requirements map: “Request readback remains available during a dispatch failure.” Identify two outcomes, a readable record and a pending dispatch. If one status represents both outcomes, a reviewer cannot tell what completed.

```mermaid
flowchart TB
    accTitle: One R3 case across three views
    accDescr: Context locates the external provider. The operation view separates registration and dispatch. The I6 and Q6 logs show observations from two model runs.
    R["R3 · Readback survives a dispatch failure"]
    C["Context · Provider outside the service"]
    D["Operations · Registration and dispatch are separate"]
    Q["Check · Record readable, dispatch PENDING"]
    R --> C
    R --> D
    C --> Q
    D --> Q
```

| Package part | What to record for R-101 | How to cross-check |
| --- | --- | --- |
| Context | The coordinator contacts the service. The provider receives data from the service through a separate relationship | The coordinator looks up the record where it is managed |
| Sequence and data | The API returns the number after commit. The worker handles the saved job | The ER source shows two related records, and the sequence separates commit from acceptance |
| Log | The record is readable after a known rejection. Automatic retry stops after an unknown outcome | I6 observes readback in the failure model. Q6 observes reconciliation and the unchanged request. Neither result is a live run |

### Fix a contradiction in the package

A draft says the API “sends the notification” while a separate diagram gives sending to the queue worker. Check what “sends” means in each view. If one view means job creation, label it accordingly. If both promise an external call, check the ADR and the runnable model, fix the editable source and rebuild the diagram. To verify the coordinator's access, add an observation of readback while the provider is unavailable.

## Self-check

1. How would you explain to the requester that the record remains readable during an outage?
2. Which documents identify the version check during closure?
3. One diagram shows sending in the API and another in the worker. What should you check first?

<details>
<summary>Recall the model</summary>

Start from the question and select a view. Then find the document that identifies the owner of the action.

</details>

<details>
<summary>Hint 2 · Compare the verbs</summary>

Write down the action labels. Recording a job and calling the provider leave different observations.

</details>

<details>
<summary>Compare after your attempt</summary>

Show the boundary and the readable record under R3. Look at the state diagram, SQL and D4 for the version check. For the discrepancy, check the view scopes first. The API may record a job while the worker handles delivery. If both captions promise delivery, fix the responsibilities in the editable diagrams and decision.

</details>

## Portfolio practice

### Assignment and inputs

Fill in the first part of the [template](../artifacts/defense-lab-template.en.md). Check context, components, data and failure along one journey. Record one discrepancy and which document helped resolve it.

Try a small package for a library. The checkout service saves a loan and gives the reader a number. One draft waits for an external email provider. Another returns the number immediately after saving. Name the rule that decides the outcome, the source file you would check first, and the observation you would present after simulating an email failure. A complete package answers the three readers' questions about the same loan number.

### What to prepare

A small package with four views of one path: context, component responsibilities, data, and a failure sequence. Add a discrepancy row with a decision source and a verification source.

### How to verify

The four views refer to the same operation and agree on the commit point. The log states who verified the outcome, what was read, and whether delivery was confirmed.

<details>
<summary>Hint 1</summary>

Choose one checkout number. Mark on each view the point after which the number can be given to the reader.

</details>

<details>
<summary>Hint 2</summary>

Give an imagined customer, developer, and reviewer different questions. If they identify different boundaries for the same operation, record the discrepancy.

</details>

<details>
<summary>Compare the small package after your attempt</summary>

The library requirement and the decision on the transaction boundary determine when to issue the number. Context needs only the independent email provider and its service relationship. The sequence must distinguish the save from the email call. The log should show readback by loan number and unconfirmed delivery. Reconcile discrepancies by comparing the editable sequence with the accepted decision and the model observation.

</details>

[Next lesson · Review traceability before the defense](traceability-review.en.md)
