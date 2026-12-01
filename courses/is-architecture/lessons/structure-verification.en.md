# Justify the structure and verify boundaries

**Outcome.** Write a structure ADR and test it against a client change, provider failure and two boundary violations. Bring your [comparison](architectural-styles.en.md), [component map](component-boundaries.en.md) and the [requirements](../workshop-case.en.md).

## A decision has an observable effect

The first ADR chose to reply after commitment and dispatch in the background. The second assigns responsibility and identifies the contract that clients use. Shared ownership of rules gives a new client access to checked behavior. The team must verify that the module boundaries are respected.

In example B, the API and dispatcher share a release. The API checks the operation and gets a number only after the request and job are committed. Dispatch proceeds outside the HTTP request. The SQL adapter confirms joint commitment. A provider outage changes availability while R3 remains observable.

```mermaid
sequenceDiagram
    participant H as HTTP adapter
    participant A as Request operations
    participant S as SQL adapter
    participant D as Store
    participant J as Dispatcher
    participant N as Provider
    H->>A: Register with K-7
    A->>S: Commit request and job under the contract
    S->>D: Commit both rows in one transaction
    alt Commit succeeds
        S-->>A: R-101 and pending job are saved
        A-->>H: Return R-101
        J->>D: Read the pending job
        J->>N: Pass R-101 alone
        alt Provider unavailable
            N-->>J: Failure, job remains pending
        else Acceptance acknowledged
            N-->>J: Accepted
            J->>D: Record acceptance
        end
    else Commit fails
        S-->>A: Transaction rolled back
        A-->>H: Return failure without a new number
    end
```

These are runtime interactions. Request operations go through the contract to reach the SQL adapter. The dispatcher reads and updates its part of the store. The component map shows those interactions as arrows to the store container.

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

Copy the [template](../artifacts/structure-lab-template.en.md). Walk through A1–A4 in the diagram or model them in a table. Record the starting condition, path, prediction and observation. Produce one ADR and a diagram that help a colleague understand your reasoning.

<details>
<summary>First-step hint</summary>

Start with lookup. Add two client arrows to the same operation. Find the provider link and mark it temporarily unavailable.

</details>

<details>
<summary>Worked example after your attempt</summary>

[Decision matrix, ADR and four verification cases](../artifacts/structure-lab-example.en.md).

</details>

For transfer, give a mobile client room lookup. Explain where shared permission to view bookings remains and what happens when the notification channel is unavailable. [Back to the course outline](../README.md)
