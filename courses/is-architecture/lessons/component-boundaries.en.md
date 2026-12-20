# Map components and dependency directions

**Outcome.** Zoom into one C4 container and identify permitted dependencies. Bring the [container view](container-responsibilities.en.md) and your comparison of alternatives.

## Open up the requests API

A C4 container describes an executable application or store. A **component** describes part of an application with a responsibility and an interface. Open the requests API container. The dispatcher stays outside it as a neighboring container. Its internal design can have a separate view.

```mermaid
flowchart TB
    accTitle: Requests API components and neighboring containers
    accDescr: The API contains an HTTP adapter, request operations, rules, a persistence contract and a SQL adapter. The web client calls the API. SQL and dispatch use the store, and the dispatcher passes the number to the provider.
    W["Web client"]
    D[("Store")]
    J["Dispatcher"]
    N["External provider"]
    subgraph A["Requests API"]
        H["HTTP adapter"]
        R["Operations"]
        P["Rules"]
        C["Write contract"]
        S["SQL adapter"]
    end
    W -->|HTTP| H
    H --> R
    R --> P
    R --> C
    S -->|Implements| C
    S --> D
    J -->|Jobs| D
    J -->|Number| N
```

**Responsibility map.** The API frame shows which components translate the request, check access and retries, and perform persistence. The HTTP adapter passes actor context to operations. The SQL adapter reads and commits records. Outside the API, the dispatcher reads pending jobs and passes only the number to the external provider. The two views below separate dependencies from calls.

| Component | Input and output | Boundary |
| --- | --- | --- |
| HTTP adapter | Request fields and verified actor context. Number or a check result | Translates the request and delegates the decision |
| Request operations | Create or lookup command. Saved number, found record or rejection | Calls rules and persistence contract and owns the operation result |
| Access and retry rules | Actor, action and current data. Permission or retry decision | Holds policy shared by both clients |
| Persistence contract | Required data and joint-commit condition. Commitment or failure | Specifies behavior the implementation must provide |
| SQL adapter | Data required by the contract. Read or commit result | Owns query and transaction details |

Inside the API, arrows show which code uses which contract. At runtime the operation invokes an implementation through that contract. The SQL adapter depends on the contract definition it implements. Application wiring connects them. Store and provider arrows show interactions across container boundaries.

**Cohesion** is stronger when a component groups decisions for one responsibility. **Coupling** shows up when changes in one part force changes elsewhere. If a provider response change forces changes to request registration, check why the operation depends on delivery details. In the chosen design, the provider remains a dependency of the dispatcher.

## Replace persistence while keeping the operation

The team wants to check operations quickly without SQL in its teaching model. It prepares a second implementation of the same contract. Follow three distinct steps.

1. **Source code.** The operation knows the contract: which fields to save and what it means to commit the request and job together. The SQL adapter knows the same contract because it implements it. The operation source code has no direct dependency on the SQL adapter.
2. **Wiring at startup.** The application creates an implementation and passes it to the operation. A normal run uses the SQL adapter. A teaching check can supply an implementation in memory. Wiring happens when the operation is created, so each request does not need to select an adapter again.
3. **Runtime.** Once wired, the operation calls the same command through the contract. One run invokes SQL and the other invokes the in-memory implementation. Both must report the same number and joint-save outcome for the specified inputs. A sequential in-memory check provides no evidence about SQL locks or concurrent transactions.

```mermaid
flowchart TB
    accTitle: Source dependency directions
    accDescr: Request operations and the SQL adapter both refer to the persistence contract. The operation source has no direct dependency on the adapter.
    O["Request operations"]
    S["SQL adapter"]
    C["Persistence contract"]
    O -->|Uses| C
    S -->|Implements| C
```

**Source code.** Both arrows point towards the contract. A change to the SQL query leaves the operation intact as long as the contract still holds.

```mermaid
flowchart TB
    accTitle: Runtime call after selecting an implementation
    accDescr: Application wiring supplies an implementation. A normal run uses the SQL adapter and a separate teaching run can use an implementation in memory.
    O["Request operation"]
    C["Call via the contract"]
    SQL["Normal run<br/>SQL adapter"]
    MEM["Teaching run<br/>In memory"]
    O --> C
    C --> SQL
    C --> MEM
```

**Two runs.** The diagram compares distinct runs, each with exactly one adapter. The arrow to the selected adapter denotes a runtime call. Its direction is consistent with a source map in which the adapter depends on the contract definition.

| What changes | What should be observable |
| --- | --- |
| An in-memory adapter replaces SQL in a check | Runtime reaches another implementation while the check stays within the same boundary and the response shape stays the same. |
| The SQL adapter switches queries and keeps the contract | The operation still issues a number after joint commitment. Verify that with the selected SQL store. |
| The operation imports SQL to perform a special query | Source now has a direct dependency and swapping in a test implementation can no longer isolate the operation. SQL changes will affect operation verification. |

## Diagnose a faulty edge

A new client developer wants to read the request table directly. Mark the proposed edge. Which shared check would it bypass, and how would it make changes to the schema harder? Give the second client an allowed route to the lookup operation.

## Self-check

1. Why do request operations use the persistence contract and why does the SQL adapter refer to that same contract?
2. Who turns a provider failure into a pending job? Which parts need verification if the provider changes?
3. A second client needs to read a matching card, with no change in storage. What single check shows that the new route preserves the access boundary?

<details>
<summary>Recall the model</summary>

Find the owner of the durable rule first. Separate that rule from how a table is read or a provider is called.

</details>

<details>
<summary>Hint 2 · Mark when the choice is made</summary>

List the definitions that the source refers to, the implementation supplied at startup and the component that handles the call. Start with one save operation.

</details>

<details>
<summary>Compare after your attempt</summary>

The contract defines the conditions and the adapter implements them. The operation uses the contract. The dispatcher handles provider failure and preserves pending state. A provider change calls for checking the payload, response and retry rule. Both clients still use HTTP and the request operation.

Repeat the permitted lookup with a trusted session belonging to an actor without the necessary role. Both clients must receive a refusal without the card. Confirm that the shared application operation made the decision before reading the record.

</details>

## Practice

### Assignment and inputs

Draw a component map, label arrow types and mark the API boundary. Add the second client. Identify an allowed direction, a direct access edge that would bypass a rule and a reverse dependency that would create a cycle.

### What to prepare

A source dependency map and a separate execution trace for one read. Show how the old and new clients share a single access check.

### How to verify

Source dependencies and runtime calls are labeled distinctly. The map shows which two elements would form a cycle and where the chosen route preserves the access decision.

<details>
<summary>Hint 1</summary>

Before selecting an adapter implementation, list the types the application operation knows. Show that on the map.

</details>

<details>
<summary>Hint 2</summary>

Start the trace with a user who has no right to see the record. Find the common access check, and make sure execution stops there.

</details>

<details>
<summary>Worked main task after your attempt</summary>

In source code, the operation and the SQL adapter both use the read contract. At runtime, web and mobile clients go through HTTP and the access check in the shared operation before the selected adapter is called. Depending on the concrete SQL adapter from the operation while the adapter depends on the operation's types can create a cycle. Application wiring selects the adapter without changing the access rule.

</details>

### Transfer · Classroom availability

A booking app used to read a table directly. Now an external catalog provides some of the data. Predict what changes if a new client reads the catalog directly and what will stay the same if it uses the shared lookup operation. Draw an arrow map for source and another for a request after the catalog adapter is wired in. Show where read permission is checked.

<details>
<summary>Transfer hint</summary>

Focus on one outcome: can a client that lacks permission learn about the booking? Then change only how the data is obtained.

</details>

<details>
<summary>Compare after your attempt</summary>

With direct reads, the client needs storage details and may bypass the common rule. Route both clients through the shared lookup. It receives verified actor context, applies the rule and calls through the contract. In source, the catalog adapter implements that contract. At runtime, the call reaches the selected adapter and the permission check stays in the operation.

</details>

[Next lesson · Justify the structure and verify boundaries](structure-verification.en.md)
