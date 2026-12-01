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

## Follow both changes through all three structures

**S1 · Second client.** The coordinator enters a number and needs the saved record. Compare the same request `R-101` through two clients with identical read permissions. Then remove read permission for the actor using the second client. That exposes a difference which a pair of successful lookups might hide.

| Alternative | Path from the new client | What to check when the provider is unavailable in S2 |
| --- | --- | --- |
| A | The second handler calls the shared lookup function in the operations layer. If it copied the rules locally, a denial test reveals a discrepancy after the shared rules change. | The write handler saves the request and job together. The background worker preserves pending state on failure. Check that the provider call is outside the path that returns the number. |
| B | Both clients call the same API. The call crosses the Requests module boundary through one operation that applies the shared rule. | The client gets the number after commitment and the job stays pending. The other process in the same release handles that job independently of the incoming HTTP call. |
| C | Both clients call the shared request service. The notification service does not participate in lookup. | The request and intent to publish an event commit in the request service. Before the notification service receives the event, it may have no job yet. After receipt and a provider failure, it has a job waiting for processing. |

In B, the two processes can run separately while the team releases them together. In C, the team can install a new dispatcher version without installing a new API version. The notification service must still understand events from both old and new API versions. Test that by processing a saved event again and delaying event delivery during a release. One successful release does not provide that evidence by itself.

```mermaid
flowchart TB
    accTitle: Moving from a shared release to a separate service
    accDescr: In C, the request service commits the request and event intent. The event crosses a release boundary into the notification service. That service records its own job and contacts the provider.
    A["Request service<br/>Request and event"]
    E["Event transfer"]
    B["Notification service<br/>Pending job"]
    P["Provider"]
    A --> E
    E --> B
    B --> P
```

**Dispatch in C.** While the event is delayed between services, the number is already valid and the notification service may have started no work. In B, the shared store exposes pending work as soon as the save commits. In C, observe event transfer and receipt separately.

**Choice today.** One team can verify the boundaries and release B together. The cost of C may be justified if a separate owner regularly cannot update dispatch because the shared release blocks it. First document a delayed release and establish how long a notification may wait. Then try releasing dispatch independently and verify event delivery, recovery from a delay and safe repeated processing. Until there is evidence, the release conflict is a trigger for revisiting the ADR.

## Compare a change and a failure

For S1, add a second lookup client to each option. Where is permission checked? What does the coordinator observe when the request exists? For S2, record the employee's response separately from dispatch state. Name a fact that could change your decision, such as two teams with different release windows. State which outcome would improve and how you would verify it.

## Self-check

1. Can a system use layers and modules at the same time? Give a requests example.
2. What new work appears when two independently released services have their own stores?
3. One team owns persistence and delivery. The provider is sometimes unavailable, and independent deployments are not currently required. What observation would justify revisiting the chosen option?

<details>
<summary>Recall the model</summary>

Separate three questions: who calls the operation, where the code boundary lies and who can change or deploy a part independently.

</details>

<details>
<summary>Hint 2 · Separate two outcomes</summary>

Write down what the employee sees after commitment. Then locate the pending dispatch work. For C, consider two moments: before event transfer and after event receipt.

</details>

<details>
<summary>Compare after your attempt</summary>

The requests module can use an HTTP adapter, a request operation and a persistence adapter. These roles form layers within the module. With separate stores, one local transaction cannot span the two databases. Save event intent at the source, deliver it and make repeated consumption safe.

An observed delay caused by a shared release schedule for genuinely independent teams justifies a review. Provider failure alone calls for isolating delivery, which is possible without splitting the database or release.

</details>

## Practice

### Assignment and inputs

Fill out the comparison for S1 and S2. Explain how your option preserves R1–R4. Add a review trigger and a corresponding verification case.

### What to prepare

An A/B/C comparison matrix and a short recommendation. For S1 and S2, record who owns the result, where pending work sits, how the request is read, and what observation would trigger a review.

### How to verify

Each option identifies its deployment and commit boundary. The chosen option checks R1–R4 even when the provider fails. The review trigger can be observed in practice.

<details>
<summary>Hint 1</summary>

First compare the options with no failure. Separate when the staff member sees a number from when delivery begins.

</details>

<details>
<summary>Hint 2</summary>

In the failure row, check the point after saving the request and the point after attempting delivery. Note which part can reliably observe state at each point.

</details>

<details>
<summary>Worked main task after your attempt</summary>

In B, the request, retry key, and dispatch job commit together. Staff can read the number while the provider is down and receive the original request on replay. C retains an intent in the source but adds event delivery, repeated consumption, and delay monitoring. The extra cost is justified only if independent deployment addresses an observed problem.

</details>

### Transfer · Library reminders

One team maintains book checkout and a background reminder process. Another team will take over reminders next month, and a messaging outage must not hold up a checkout. Choose a starting structure and identify one observation that would make you revisit it. Trace two paths: a successful checkout and a delayed reminder transfer.

<details>
<summary>Transfer hint</summary>

Decide where to verify the saved checkout and where to verify reminder transfer. Then decide whether those parts need different release schedules today.

</details>

<details>
<summary>Compare after your attempt</summary>

With one team, B commits checkout and a job together. Revisit independent releases if the shared schedule demonstrably delays needed changes. C then requires an event committed with the checkout, a measurement of event lag and a test of repeated consumption. The checkout remains valid while the reminder is delayed.

</details>

[Next lesson · Map components and dependency directions](component-boundaries.en.md)
