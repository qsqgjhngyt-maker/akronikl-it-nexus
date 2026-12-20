# Build a conceptual data model

**Outcome.** Identify objects, events and relationships in a workshop interview and scenarios. Describe how many objects each relationship permits and which links are mandatory. Find an example that breaks a plausible but incorrect model. Start with the [module 4 inputs](../workshop-data-model-case.en.md) and the [agreed requirements](../workshop-specification-case.en.md).

## Start with an observation

An employee fills in the form again with the same key. The coordinator uses the issued number to open the request while the notification provider is unavailable. The dispatcher later receives evidence of acceptance. A single “Request and dispatch” box makes it hard to explain why the card stays available during an outage and why late acknowledgement belongs to the original request.

A conceptual model shows **which objects and events the system needs to remember and how they are related**. Use it to discuss the work with the customer and check business rules. It can express a stable number or a mandatory link to the employee. Decisions about SQL types, storage and indexes come later.

Collect important terms from the request and test the candidates. Give two examples of an object, name its properties and identify what tells one instance from another. For an event, ask who acted, which object it concerns and what became known. For any changed term, ask whether the object itself changed.

| Observation | Candidate | Decision and reason |
| --- | --- | --- |
| `staff-a` fills in the form and `staff-b` later submits it. | Employee account | Different employees get independent outcomes even if they use equal keys. Link the request to a stable employee account. |
| The request identifies machine `A-17`. Separate reports can mention it. | Equipment | One item exists independently of the requests about it. Its code identifies the instance. |
| The coordinator finds `R-101` after refreshing. | Request | The number links registration and lookup. The description belongs to the request because reports about one machine may describe different symptoms. |
| The request is visible while provider acknowledgement is pending. | Dispatch job | Dispatch has its own state and acknowledgement. Both can change independently of whether the request is retrievable. |
| One check establishes rejection. In another case the reply was lost. | Dispatch observation | Record each fact with its evidence for one dispatch job. A later acknowledgement leaves the earlier observation available. |

The Refresh button starts a lookup and remains a step in a user scenario. An operation key associates the incoming request with one account's prior request. “Unusual noise” is a request property. The provider remains an external participant in the process and at the data boundary. This teaching projection needs no separate provider directory.

## Check both directions of each relationship

**Cardinality** limits the number of related instances. Read a relationship in both directions, giving a minimum and a maximum. “An employee has many requests” leaves it unclear whether an employee can have zero requests or a request can lack an employee. Zero, one and many lead to different rules.

```mermaid
flowchart TB
    accTitle: Conceptual model of the workshop
    accDescr: A request has one employee account and one equipment item. It has at most one dispatch job. A job can have several observations.
    A["Employee account"] ---|"1 to 0..N"| R["Request"]
    E["Equipment"] ---|"1 to 0..N"| R
    R ---|"1 to 0..1"| J["Dispatch job"]
    J ---|"1 to 0..N"| O["Dispatch observation"]
```

Check the model using short sentences.

- Each request has one employee account. An account can start with zero requests and accumulate several over time.
- Each request references one existing equipment item. That item can have zero requests before anyone reports a fault.
- Each dispatch job belongs to one request. The teaching structure permits a request without a job and prevents two jobs for the same request. Normal registration creates the request and a job in one operation. Exactly one related job is expected after that operation succeeds. Distinguish a structural limit from a scenario obligation.
- Each observation belongs to one dispatch job. A new job can have zero observations. Rejection, a lost reply and later acknowledgement can yield separate records when each has evidence.

State each rule in the forward and reverse directions. Request `R-101` cannot refer to both `A-17` and `A-18` in the agreed version. Several requests can refer to `A-17`. That pair of examples exposes an incorrect mandatory one-to-one relationship.

## Test a counterexample before choosing tables

| Proposed design | Input | What breaks |
| --- | --- | --- |
| Make the operation key unique across all employees. | `staff-a` and `staff-b` each use `K-7`. | The second employee cannot create an independent request. This contradicts R2 and S2b. |
| Use dispatch state as the indicator of request availability. | The request is saved and the provider rejects it before acceptance. | An external failure blocks request lookup. This contradicts R1, R3 and S4. |
| Overwrite the job's only piece of evidence. | The first reply is lost and the outcome of that dispatch is later established. | The observation that prompted reconciliation is no longer available. |
| Send the entire card across the external boundary. | The card has an equipment code and description. | The message includes fields outside R4. Compare flow F7 and S5. |

Keep a source for each decision. U1 and R2 connect the employee and key. U2 and R1 explain why the number must remain stable. U3 and R3 separate registration from dispatch and justify keeping observations. U4 and R4 define the data crossing the external boundary. Fields held inside the workshop do not automatically cross it. Q1 on response time and Q2 on waiting and retry policy remain open. Proposal CR-01 about the message was returned for clarification.

## Model a proposed many-to-many relationship

For an exercise, a workshop manager proposes assigning several tools to a training order. Each tool can be used for different orders at different times. A particular use of a tool in a particular order has its own issue and return dates. This separate draft leaves the workshop's agreed “one item per request” rule in place.

```mermaid
flowchart LR
    accTitle: Many-to-many relationship in a draft exercise
    accDescr: An order and a tool can both have many issue records. The dates belong to a specific issue.
    Z["Training order"] ---|"1 to 0..N"| I["Tool issue"]
    I ---|"0..N to 1"| T["Tool"]
```

The **associative entity** Tool issue represents the many-to-many relationship. The return date belongs to the issue because different orders can return the same tool on different days. The order–tool pair cannot identify an issue if the same order can borrow and return the same tool twice. Clarify this rule before choosing a key.

## Self-check

1. The same employee repeats a request under `K-7` with identical fields. What object or event does the system show, and why is there no second request?
2. A colleague has drawn “Equipment 1:1 Request”. Give two valid workshop examples this relationship would reject.
3. The coordinator says the request is available. The dispatcher says the provider has yet to acknowledge it. Which objects and counts describe these statements?
4. The draft about tools stores the return date on the tool record. Give a counterexample involving two orders.

<details>
<summary>Recall the theory</summary>

Start by naming the fact the system must remember. For a relationship, ask how many on the right can refer to one on the left, then reverse the question. Try zero, one and two instances.

</details>

<details>
<summary>Hint for working through the cases</summary>

Take an item before its first report, an item with two requests and a dispatch job at different points in time. In the tool draft, identify which pair of objects the date describes.

</details>

<details>
<summary>Compare after attempting the questions</summary>

R2 returns `R-101` on an exact replay. One request remains, and submitting again can be a scenario step. Equipment can have zero or two requests. A saved request has one job after a completed registration. That job can stay `PENDING` without acceptance evidence. If different orders return the tool on Monday and Thursday, one date on the tool cannot preserve both contexts. Put it in the issue record.

</details>

## Portfolio practice

### Assignment and inputs

Read the [M4 inputs](../workshop-data-model-case.en.md) and the [process scenarios](../workshop-process-case.en.md). A colleague's draft has one card with the request number, employee, equipment code, description, acknowledgement and latest evidence. The equipment relationship is marked 1:1.

### What to produce

Assign properties to the objects they describe. Define each entity and give one example of an instance. Draw relationships and label the cardinalities in both directions. Describe what gets created when registration succeeds and what can appear later. Trace two decisions to R1–R4 and give counterexamples for two designs you reject.

### How to verify it

Walk a partner through S1, S2a, S2b and S4. The model should help them explain the absence of a second request after exact replay, an independent result for another employee and continued lookup during a provider outage. Then ask them which relationship rules out a second dispatch job for the same request, and where several separate observations could be recorded.

<details>
<summary>Hint 1</summary>

Use cards in five colours. Put a request and its dispatch job side by side. When a new event occurs, change information only on the card it concerns.

</details>

<details>
<summary>Hint 2</summary>

Act out a second submission by the original employee and then one by a different employee. Add a late acknowledgement to the model. Look for a relationship that would force you to erase an earlier fact.

</details>

<details>
<summary>Compare after your attempt</summary>

The stable number stays on the request. Each request links to one employee and one equipment item. The job's state changes separately, and distinct observations can refer to one job. Two employees can use equal keys. S4 checks request availability during a provider failure and S5 checks the outgoing fields. The model introduces no agreed new provider fields or deadlines for Q1 and Q2.

</details>

Apply the method to library reservations. Allow for a copy with no bookings, several bookings for the same copy on different dates and evidence of one notification to a reader. For one rejected constraint, give an input that exposes the mistake. [Next lesson](logical-data-model.en.md)
