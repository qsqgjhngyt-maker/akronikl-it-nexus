# Component contracts and API boundaries

**Outcome.** Describe a boundary that two clients can use consistently and tell from a response what happened to a request. Bring the [M2 component map](component-boundaries.en.md) and the [workshop brief](../workshop-interface-case.en.md).

## One operation with more than one caller

The web client already saves requests. A teammate adds a coordinator client and proposes reading the table by number. A direct read would give the clients different places to check access and different ways to interpret errors. Put shared rules behind the request operations interface. The HTTP representation belongs to the adapter.

A **contract** lists what a boundary accepts, what it returns and what changes it guarantees. It covers success and rejection. An **API** (Application Programming Interface) describes operations another component may use. HTTP defines the exchange of messages. The workshop contract defines their meaning for a request. An **adapter** translates between the exchange format and an operation call. The separation keeps request rules independent of the client and message format.

```mermaid
flowchart LR
    W["Employee web client"]
    C["Coordinator client"]
    H["HTTP adapter"]
    A["Request operations"]
    P["Persistence contract"]
    S["SQL adapter"]
    D[("Store")]
    W -->|"POST /requests"| H
    C -->|"GET /requests/R-101"| H
    H -->|"Passes the call and actor context"| A
    A -->|"Calls through the contract"| P
    S -->|"Implements the contract"| P
    S -->|"Reads and commits a transaction"| D
```

The first two arrows are sample messages. A coordinator can use the shared operation from either client. The operation receives parsed fields and trusted actor context. The HTTP adapter maps each outcome to its agreed status. The SQL adapter implements readback and the joint write of the request and job. A client only needs the number and agreed response shapes to read a record.

## Read the exchange in pieces

| Part | Teaching example | What to check |
| --- | --- | --- |
| Method and path | `POST /requests` | Registration uses the shared operation |
| Header | `Idempotency-Key: K-7` | The client keeps the value with the original intent |
| JSON | `{"equipmentCode":"A-17","description":"noise"}` | The system supplies the role and number. The form carries two fields |
| Successful save | `201 Created`, `Location: /requests/R-101`, `{"number":"R-101"}` | The number follows the joint commit |
| Read | `GET /requests/R-101` | A coordinator can read the saved record after refreshing the client |

`201` identifies a created resource. In our contract `Location` points to the record. `403` reports a role-based refusal. An authorized lookup of a missing number returns `404`. Well-formed content with unknown equipment returns `422` under this teaching contract. The [OpenAPI example](../artifacts/workshop-interface.openapi.json) records response and input shapes. Separate scenarios must check the joint write and retry rules.

## Examine a proposed change

The second client wants to display dispatch state. Decide whether to extend the read operation, who should see the field and how the current client would handle it. The current request record leaves out job state. Before changing the response shape, check the old parser. It may ignore extra fields or enforce a strict schema.

**Typical error.** A developer adds `role: "coordinator"` to the body and uses that value for authorization. The operation needs trusted actor context. The extra field causes a form error in this workshop model.

## Check your understanding

1. If error formatting changes, should the request operation itself switch to different HTTP statuses? Explain the boundary.
2. The coordinator looks up a number from an old tab. Which results distinguish a denial by role from a number absent from saved records?

<details>
<summary>Hint</summary>

Separate message shape, operation rules and store state. Find who owns each part.

</details>

<details>
<summary>Compare after an attempt</summary>

The operation reports an outcome. The adapter maps it to an HTTP status and body. Here a role-based refusal gives 403 and an authorized lookup of a missing number gives 404. Permission is checked first, so a forbidden read reveals no fact about existence.

</details>

## Practice

Make a four-row matrix for creation and lookup. For each row record input, role, result, the check's owner and whether a record changes. Transfer the idea to equipment checkout. What outcome must a second client see, and which inventory fields can stay inside the boundary?

## Sources

- IETF, RFC 9110. Read the meanings of a created resource, forbidden access, a missing record and invalid content. [HTTP Semantics, § 15](https://www.rfc-editor.org/rfc/rfc9110.html#section-15)
- OpenAPI Initiative. Find the relationship between an operation, its responses and the body description. [OpenAPI 3.1.2, Operation Object](https://spec.openapis.org/oas/v3.1.2.html#operation-object)

[Next · What happens when a request is retried](integration-retries.en.md)
