# Justify the structure and verify boundaries

**Outcome.** Write a structure ADR and test it against a client change, provider failure and two boundary violations. Bring your [comparison](architectural-styles.en.md), [component map](component-boundaries.en.md) and the [requirements](../workshop-case.en.md).

## A decision has an observable effect

The first ADR chose to reply after commitment and dispatch in the background. The second assigns responsibility and identifies the contract that clients use. Shared ownership of rules gives a new client access to checked behavior. The team must verify that the module boundaries are respected.

In example B, the API and dispatcher share a release. The API checks the operation and gets a number only after the request and job are committed. Dispatch proceeds outside the HTTP request. The SQL adapter confirms joint commitment. A provider outage changes availability while R3 remains observable.

```mermaid
sequenceDiagram
    accTitle: What happens after a registration request
    accDescr: The adapter passes on the request. Joint commitment returns a number and saves a job for later dispatch. Rollback leaves no new records or number.
    participant H as HTTP
    participant A as Operation
    participant D as Store
    H->>A: Register with K-7
    A->>D: Save under contract
    alt Commit
        D-->>A: R-101 and a job
        A-->>H: Number R-101
    else Rollback
        D-->>A: No records
        A-->>H: Failure
    end
```

**Save first, dispatch separately.** The diagram follows registration. After commitment, the dispatcher separately reads the pending job, passes only the number to the provider and records acceptance on acknowledgement. If the provider is unavailable, the job remains pending. A rollback issues no number and leaves nothing to dispatch.

These are runtime interactions. Request operations go through the contract to reach the SQL adapter. The dispatcher reads and updates its part of the store. The component map shows those interactions as arrows to the store container.

## Take A1–A4 from the condition to the evidence

Good evidence answers “what changed here?” In A1 change the client and permission, in A2 change provider availability, and in A3 and A4 change an edge. Keep the other conditions steady so you can explain a pair of identical results.

| Case | Starting condition and action | Observation and conclusion |
| --- | --- | --- |
| A1 · Shared operation | The coordinator reads `R-101` in both clients. Repeat without the required permission. | Record one path through HTTP, operations and rules. Both clients see the same record when allowed and apply the same rule when denied. Identical successful responses could have come from different paths. |
| A2 · Provider outage | Register with `K-7`, make the provider unavailable and repeat the same request as the same employee with the same field values. | The number follows joint commitment and the repeat returns that number. There is one request and one job. After recovery, only the number crosses the boundary. Dispatch changed and the saved request remained. |
| A3 · Bypassed operation | On a copy of the diagram, let the new client read the table directly. Try the actor without permission again. | Mark which nodes the shortcut skips. Matching records for a coordinator do not prove the short path applies the common rule. Restore the route through the operation. |
| A4 · Cycle | Add a source dependency from rules to the HTTP adapter to prepare a response. | Trace the closed path. Move response conversion back to the adapter and check that the rule produces an outcome without referring to the transport. |

```mermaid
flowchart TB
    accTitle: A4, a reverse dependency creates a cycle
    accDescr: HTTP depends on operations, and operations depend on rules. Making rules depend on HTTP creates a three-part cycle. Removing the reverse edge restores one direction.
    H["HTTP adapter"]
    O["Request operations"]
    P["Rules"]
    H --> O
    O --> P
    P -.->|Extra edge| H
```

**Diagnosing A4.** Ask whether the rule can return “access denied” without HTTP. It can, because it decides the outcome. Mapping that outcome to a `403` response belongs to the HTTP adapter in the M3 teaching contract. Move that conversion and check the source direction again.

**Revisiting the release boundary.** If the new notification team needs to update between API releases, record a concrete delayed update in the ADR. Propose a check for C: update notifications alone, receive a waiting event from the previous API, process the same event again and measure time from request commitment to the appearance of work. For repeat processing, specify an observable criterion such as one pending job per event. Until verified, this test remains a plan and B remains the current model's decision.

## Test proposed changes

Compare observable facts. If both clients have the same access, looking up a request produces the same result. Under a provider outage, the employee keeps the number and the dispatcher keeps a pending job. Inspect the dependency path. A direct browser query would skip the common operation. A dependency from rules back to HTTP would produce a cycle: HTTP → operations → rules → HTTP.

If delivery conditions change, write a new ADR. For independent releases, show which process actually needs its own release schedule and how you will measure lag and handle repeats at the event boundary. Provider availability remains a useful test in each structure.

## Self-check

1. What does the app see if the request insert succeeds and the job insert fails before their joint commit?
2. Which path proves that the new client uses the same lookup rules?
3. What evidence would justify reviewing a separate release for notifications?

<details>
<summary>Recall the model</summary>

Find the transaction boundary, the rule owner and the change that would justify the cost of a separate service.

</details>

<details>
<summary>Compare after your attempt</summary>

If joint commitment fails, the response is a failure and both writes roll back. Both clients send the same operation through the HTTP adapter and request module. A separate owner or release schedule may justify studying C. Then check delivery, repeat handling and delay detection.

</details>

## Lab

### Assignment and inputs

Copy the [template](../artifacts/structure-lab-template.en.md). Walk through A1–A4 in the diagram or model them in a table. Record the starting condition, path, prediction and observation. Produce one ADR and a diagram that help a colleague understand your reasoning.

### What to prepare

An A1–A4 matrix with predicted and observed outcomes, one ADR, and a diagram of the flow that best supports the choice. Use the starting conditions and scenario names from the worksheet.

### How to verify

At least one refusal includes post-action state. The boundary check identifies the operation the request went through. The persistence check separately confirms that the record remains available after a delivery failure.

<details>
<summary>First-step hint</summary>

Start with lookup. Add two client arrows to the same operation. Find the provider link and mark it temporarily unavailable.

</details>

<details>
<summary>Hint 2 · Look for a negative result</summary>

Start lookup with a permitted request and change the actor's permission. For a save, keep evidence of commitment separate from evidence of dispatch. To find the cycle, follow the arrows until you reach the starting node again.

</details>

<details>
<summary>Worked example after your attempt</summary>

[Decision matrix, ADR and four verification cases](../artifacts/structure-lab-example.en.md).

</details>

For transfer, give a mobile client room lookup. Explain where shared permission to view bookings remains and what happens when the notification channel is unavailable. [Back to the course outline](../README.md)

### Make a prediction for another team

The web booking app already provides authorized lookup. A new mobile client finds the booking successfully, but its developer suggests querying the table directly. Choose one negative input that distinguishes the two paths. Then change provider availability alone and predict what evidence would show that the booking survived. Write down a decision before comparing.

<details>
<summary>Compare after your attempt</summary>

Try the number of an existing booking as an actor without read permission, and check the shared path in addition to the matching denial. A correct lookup reaches the same access rule through the shared operation from both clients. During the outage, a separate read of the booking confirms its save, while a pending job shows dispatch remains unfinished. Record these observations separately in the ADR.

</details>
