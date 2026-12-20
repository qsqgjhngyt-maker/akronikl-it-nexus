# Component contracts and API boundaries

**Outcome.** Describe a boundary that two clients can use consistently and tell from a response what happened to a request. Bring the [M2 component map](component-boundaries.en.md) and the [workshop brief](../workshop-interface-case.en.md).

## One operation with more than one caller

The web client already saves requests. A teammate adds a coordinator client and proposes reading the table by number. A direct read would give the clients different places to check access and different ways to interpret errors. Put shared rules behind the request operations interface. The HTTP representation belongs to the adapter.

A **contract** lists what a boundary accepts, what it returns and what changes it guarantees. It covers success and rejection. An **API** (Application Programming Interface) describes operations another component may use. HTTP defines the exchange of messages. The workshop contract defines their meaning for a request. An **adapter** translates between the exchange format and an operation call. The separation keeps request rules independent of the client and message format.

```mermaid
flowchart TB
    accTitle: Two clients use the same API boundary
    accDescr: Create and read requests arrive at the same HTTP adapter. Operations use trusted actor context and reach the store through the contract.
    W["Employee"]
    C["Coordinator"]
    H["HTTP adapter"]
    A["Request operations"]
    P["Contract"]
    S["SQL adapter"]
    D[("Store")]
    W -->|POST| H
    C -->|GET| H
    H --> A
    A --> P
    S -->|Implements| P
    S --> D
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

## Follow each request from its input to the resulting state

**Create.** The employee passes equipment `A-17` and description “noise” in the body. Key `K-7` arrives in a header. The role comes from verified context supplied separately in the teaching model. The adapter passes the operation and parsed fields. The operation checks permission, validates the shape and checks the equipment. Only then does the store commit the request and job, and the adapter returns `201` with a path in `Location`. An empty store now has two records: the request and its job.

**Read.** The coordinator opens `GET /requests/R-101`. The operation checks permission before looking up the record. An allowed search returns the record with `200`, or `404` if the number does not exist. Reading changes neither the request nor the job.

```mermaid
flowchart TB
    accTitle: Check order when reading a request
    accDescr: The operation checks permission from trusted context first. It returns 403 without reading if denied. If allowed, it looks up the number and returns either 200 with a record or 404.
    R["GET by number"]
    A{"Read allowed?"}
    F["403<br/>No lookup"]
    S{"Number found?"}
    OK["200<br/>Record"]
    NONE["404<br/>Missing"]
    R --> A
    A -->|No| F
    A -->|Yes| S
    S -->|Yes| OK
    S -->|No| NONE
```

**Denial happens before lookup.** An actor without permission receives the same `403` for existing `R-101` and missing `R-909`. Only an authorized coordinator can distinguish the two through this operation. Compare the visible responses and identify where the teaching operation stopped.

| Changed one input | Response in the teaching model | Work already performed |
| --- | --- | --- |
| An employee adds a `role` field to a valid create request | `400 invalid-request` | Shape validation stops the operation before writing. The field does not change the role. |
| An employee sends a valid string `A-99` absent from the teaching dataset | `422 unknown-equipment` | The form was parsed, but the domain rule failed and no records were added. |
| An employee without read permission tries `R-101` or `R-909` | Same `403 forbidden` both times | The operation did not look up either number. |
| The coordinator tries `R-909` | `404 not-found` | Lookup ran and found no record with that number. |

**Correct the order.** Looking at existence first can make the two forbidden results differ. Test permission before lookup. Invalid request shape must also stop before a write. Read the teaching operation to check that order. Model cases I1 and I8 show the observable responses and store changes.

## Examine a proposed change

The second client wants to display dispatch state. Decide whether to extend the read operation, who should see the field and how the current client would handle it. The current request record leaves out job state. Before changing the response shape, check the old parser. It may ignore extra fields or enforce a strict schema.

**Typical error.** A developer adds `role: "coordinator"` to the body and uses that value for authorization. The operation needs trusted actor context. The extra field causes a form error in this workshop model.

The existing `RequestRecord` uses `additionalProperties: false`. Adding dispatch state therefore changes the current schema even if one client happens to ignore unknown fields. Check an old strict client against the original response and one with the extra field. If a new view is needed, keep the current contract working and agree on a separate representation for the appropriate role. The existing teaching API keeps its current public fields.

## Check your understanding

1. If error formatting changes, should the request operation itself switch to different HTTP statuses? Explain the boundary.
2. The coordinator looks up a number from an old tab. Which results distinguish a denial by role from a number absent from saved records?
3. The request is readable, but the equipment code is absent from the catalogue. Which layer reports the problem, which returns the HTTP status, and which rows should be checked?

<details>
<summary>Hint</summary>

Separate message shape, operation rules and store state. Find who owns each part.

</details>

<details>
<summary>Hint 2 · Name the stopping point</summary>

Before checking a number, the operation needs to know whether the actor can read. For registration, first ask whether shape validation passed before discussing any record changes.

</details>

<details>
<summary>Compare after an attempt</summary>

The operation reports an outcome. The adapter maps it to an HTTP status and body. Here a role-based refusal gives 403 and an authorized lookup of a missing number gives 404. Permission is checked first, so a forbidden read reveals no fact about existence.

The application operation rejects the content, and the HTTP adapter responds with `422`. There is no new request or dispatch job. A separate check confirms that permitted content produces `201`.

</details>

## Practice

### Assignment and inputs

Make a four-row matrix for creation and lookup. For each row record input, role, result, the check's owner and whether a record changes. Transfer the idea to equipment checkout. What outcome must a second client see, and which inventory fields can stay inside the boundary?

### What to prepare

A four-case matrix: permitted creation, invalid content, lookup without the required permission, and permitted lookup of an unknown number. Include a compatible response shape for the second client and a separate check for the existing client.

### How to verify

Each row states the expected status, observable body, and whether data changed. The two lookup refusals identify their stopping points. The field needed by the new client leaves the agreed response to the existing client intact.

<details>
<summary>Hint 1</summary>

Choose a positive control row. Change just one condition in each following row and mark whether the request reached a read or write.

</details>

<details>
<summary>Hint 2</summary>

Separate the role from whether the record exists. First decide whether this session may look up the number at all, then decide the status and body.

</details>

<details>
<summary>Worked main task after your attempt</summary>

A permitted creation produces `201` and one request with its job. Invalid content produces `422` with no new rows. Lookup stops at `403` for insufficient permission, and a permitted lookup of an unknown number returns `404`. Compare the response bodies with the machine-readable contract.

</details>

### Transfer · Two checkout clients

A warehouse wants a second client to see the issued kit number and its checkout state. The first client validates every response field and hides the card when the shape differs. Predict its behavior if the response gains a `warehouseNote` field. Propose a change that gives the second client the needed outcome and preserves the first client's behavior.

<details>
<summary>Transfer hint</summary>

Write two rows: what the existing client accepts and what the new client needs to know. Decide separately whether anyone needs the internal note.

</details>

<details>
<summary>Compare after an attempt</summary>

The strict client rejects an unknown field. Keep its existing response shape. A separately agreed view can expose only the kit number and an allowed checkout state. Check the old and new clients separately, and test refusal for an actor without permission.

</details>

## Sources

- IETF, RFC 9110. Read the meanings of a created resource, forbidden access, a missing record and invalid content. [HTTP Semantics, § 15](https://www.rfc-editor.org/rfc/rfc9110.html#section-15)
- OpenAPI Initiative. Find the relationship between an operation, its responses and the body description. [OpenAPI 3.1.2, Operation Object](https://spec.openapis.org/oas/v3.1.2.html#operation-object)

[Next · What happens when a request is retried](integration-retries.en.md)
