# Map components and dependency directions

**Outcome.** Zoom into one C4 container and identify permitted dependencies. Bring the [container view](container-responsibilities.en.md) and your comparison of alternatives.

## Open up the requests API

A C4 container describes an executable application or store. A **component** describes part of an application with a responsibility and an interface. Open the requests API container. The dispatcher stays outside it as a neighboring container. Its internal design can have a separate view.

```mermaid
flowchart LR
    W["Web client · container"]
    D[("Store · container")]
    J["Dispatcher · container"]
    N["Provider · external system"]
    subgraph A["Requests API"]
        H["HTTP adapter"]
        R["Request operations"]
        P["Access and retry rules"]
        C["Persistence contract"]
        S["SQL adapter"]
    end
    W -->|"Sends commands and looks up numbers"| H
    H -->|"Passes commands with actor context"| R
    R -->|"Applies the checked rules"| P
    R -->|"Calls the persistence contract"| C
    S -->|"Implements the contract"| C
    S -->|"Reads and commits a transaction"| D
    J -->|"Reads pending dispatch work"| D
    J -->|"Passes the request number"| N
```

| Component | Input and output | Boundary |
| --- | --- | --- |
| HTTP adapter | Request fields and verified actor context. Number or a check result | Translates the request and delegates the decision |
| Request operations | Create or lookup command. Saved number, found record or rejection | Calls rules and persistence contract and owns the operation result |
| Access and retry rules | Actor, action and current data. Permission or retry decision | Holds policy shared by both clients |
| Persistence contract | Required data and joint-commit condition. Commitment or failure | Specifies behavior the implementation must provide |
| SQL adapter | Data required by the contract. Read or commit result | Owns query and transaction details |

Inside the API, arrows show which code uses which contract. At runtime the operation invokes an implementation through that contract. The SQL adapter depends on the contract definition it implements. Application wiring connects them. Store and provider arrows show interactions across container boundaries.

**Cohesion** is stronger when a component groups decisions for one responsibility. **Coupling** shows up when changes in one part force changes elsewhere. If a provider response change forces changes to request registration, check why the operation depends on delivery details. In the chosen design, the provider remains a dependency of the dispatcher.

## Diagnose a faulty edge

A new client developer wants to read the request table directly. Mark the proposed edge. Which shared check would it bypass, and how would it make changes to the schema harder? Give the second client an allowed route to the lookup operation.

## Self-check

1. Why do request operations use the persistence contract and why does the SQL adapter refer to that same contract?
2. Who turns a provider failure into a pending job? Which parts need verification if the provider changes?

<details>
<summary>Recall the model</summary>

Find the owner of the durable rule first. Separate that rule from how a table is read or a provider is called.

</details>

<details>
<summary>Compare after your attempt</summary>

The contract defines the conditions and the adapter implements them. The operation uses the contract. The dispatcher handles provider failure and preserves pending state. A provider change calls for checking the payload, response and retry rule. Both clients still use HTTP and the request operation.

</details>

## Practice

Draw a component map, label arrow types and mark the API boundary. Add the second client. Identify an allowed direction, a direct access edge that would bypass a rule and a reverse dependency that would create a cycle. [Next lesson · Justify the structure and verify boundaries](structure-verification.en.md)
