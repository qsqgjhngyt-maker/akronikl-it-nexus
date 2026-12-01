# Compare structures for the same system

**Outcome.** Compare three structures against the same requirements and identify evidence that would change your choice. Open the [workshop brief](../workshop-structure-case.en.md) and the [first module ADR](adr-evidence.en.md).

## Know what you are comparing

The coordinator wants a second lookup interface. At the same time, the email provider goes offline. A good structure explains where shared rules belong and why the employee still gets a number during the outage.

Client–server separation identifies the requester and the party carrying out an operation. **Layers** group roles such as HTTP handling, operations and persistence inside a server. **Modules** establish responsibilities such as requests and notifications. These approaches can be combined. The requests module can have its own layers. Independently released services introduce a different boundary: network interaction and separate releases.

## Three alternatives for the workshop

| Alternative | What becomes simpler | What it costs |
| --- | --- | --- |
| A · Shared layers, adjacent rules in one server application | A small codebase is easy to start. Saving and queuing use one transaction. | Different handlers can accidentally enforce different rules. The provider can become a dependency of shared code. |
| B · Separate request and notification boundaries, one API and dispatcher release | A second client uses the same operation. Request and job still commit together, with asynchronous dispatch. | The team must maintain and enforce explicit contracts. Dispatch still shares the release. |
| C · Independently released services with separate stores | Dispatch can have its own owner and release schedule. | Reliable event transfer, handling repeated processing and measuring delay between save and receipt become necessary. |

A and B can keep the provider behind the background process. In B the operation boundary makes that separation easier to preserve during changes. For C, retain a transaction for the request and the intent to publish an event in the request service. The notification service receives that event later. Before adopting C, confirm whether that lag is acceptable and how a missing or duplicate event is detected. This module models the design trade-offs.

## Compare a change and a failure

For S1, add a second lookup client to each option. Where is permission checked? What does the coordinator observe when the request exists? For S2, record the employee's response separately from dispatch state. Name a fact that could change your decision, such as two teams with different release windows. State which outcome would improve and how you would verify it.

## Self-check

1. Can a system use layers and modules at the same time? Give a requests example.
2. What new work appears when two independently released services have their own stores?

<details>
<summary>Recall the model</summary>

Separate three questions: who calls the operation, where the code boundary lies and who can change or deploy a part independently.

</details>

<details>
<summary>Compare after your attempt</summary>

The requests module can use an HTTP adapter, a request operation and a persistence adapter. These roles form layers within the module. With separate stores, one local transaction cannot span the two databases. Save event intent at the source, deliver it and make repeated consumption safe.

</details>

## Practice

Fill out the comparison for S1 and S2. Explain how your option preserves R1–R4. Add a review trigger and a corresponding verification case. [Next lesson · Map components and dependency directions](component-boundaries.en.md)
