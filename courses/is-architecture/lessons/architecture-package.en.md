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

## Self-check

1. How would you explain to the requester that the record remains readable during an outage?
2. Which documents identify the version check during closure?
3. One diagram shows sending in the API and another in the worker. What should you check first?

<details>
<summary>Recall the model</summary>

Start from the question and select a view. Then find the document that identifies the owner of the action.

</details>

<details>
<summary>Compare after your attempt</summary>

Show the boundary and the readable record under R3. Look at the state diagram, SQL and D4 for the version check. For the discrepancy, check the view scopes first. The API may record a job while the worker handles delivery. If both captions promise delivery, fix the responsibilities in the editable diagrams and decision.

</details>

## Portfolio practice

Fill in the first part of the [template](../artifacts/defense-lab-template.en.md). Check context, components, data and failure along one journey. Record one discrepancy and which document helped resolve it. [Next lesson · Review traceability before the defense](traceability-review.en.md)
