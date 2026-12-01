# Assign saving, storage and notification responsibilities

**Outcome.** Draw a C4 container diagram, trace a form submission to a stored record and find the right place to prevent duplicate requests. Bring the [system context from the preceding lesson](system-context.en.md).

## Zoom in on the service

The system context showed the service as one box. Keep the same roles and provider while opening up the box. A **C4 container** here means an application or data store with a distinct responsibility. Examples include a browser application, a server application, a separate sending process or a database. C4 describes architecture. Packaging and the number of running instances belong to deployment.

```mermaid
flowchart LR
    E["Employee · person"]
    C["Coordinator · person"]
    N["Notification provider · external system"]
    subgraph S["Workshop request service"]
        W["Web interface · browser application"]
        A["Requests API · server application"]
        D[("PostgreSQL · requests and dispatch log")]
        J["Dispatcher · background application"]
    end
    E -->|"Completes the form"| W
    C -->|"Looks up a record by number"| W
    W -->|"Registers or reads requests over HTTPS"| A
    A -->|"Reads and commits records with SQL"| D
    J -->|"Reads pending jobs and records acceptance with SQL"| D
    J -->|"Sends request number over HTTPS"| N
```

| Part | Responsibility | Observable behavior |
| --- | --- | --- |
| Web interface | Collects fields and retains the key for retrying an operation | A lost response leaves the original key available to retry |
| Requests API | Checks permission, distinguishes retries from conflicts and returns a number after saving | With `staff-a` and `K-7`, identical data yields one number |
| Data store | Stores requests and dispatch jobs and enforces uniqueness of the account–key pair | Concurrent submissions cannot create two records with that pair |
| Dispatcher | Reads pending jobs and records provider acceptance | A provider outage leaves the job pending |

An **API** is a software interface. The browser uses it to create or look up a request. A **transaction** groups the request write and the dispatch job. These changes commit together or roll back together. If the client loses a response after a commit, the application finds the existing request by account and key. The store enforces uniqueness under concurrency. When a write conflicts, the API reads the existing record and compares the submitted data.

The dispatch log keeps the job state. The only request field sent to the provider is the request number. After a timeout the provider may already have accepted the notification. Preventing duplicate requests does not prove that a notification cannot be sent twice. That property needs a verified provider contract such as support for a stable sending key. This project assumes no such guarantee.

## Run a thought experiment

Assume the response for `A-17` and `K-7` was lost. Compare what happens next:

| Next attempt | Predict the number and state |
| --- | --- |
| `staff-a`, `K-7`, `A-17`, same description | Exact retry |
| `staff-a`, `K-7`, `A-18`, same description | Different equipment with the original key |
| `staff-b`, `K-7`, `A-17`, same description | Same key under a different account |

Write your prediction first. Then explain why a browser-only check leaves two independent windows free to disagree about what was saved.

## Self-check

1. Where does the provider relationship appear now? Which earlier view does that relationship come from?
2. The background process stops after the request commits and before calling the provider. Where will the next process find the job and how will it recognize it?
3. Is a separate read for the key before writing enough? Explain what happens with concurrent submissions.

<details>
<summary>Recall the model</summary>

Trace each external arrow from C1 to its application on C2. For failures, look for saved state that survives process termination. Imagine two requests that both finish reading an empty result before either starts writing.

</details>

<details>
<summary>Compare after your attempt</summary>

The dispatcher calls the provider. That is the service-to-provider relationship from C1. A restarted process finds the pending job in the store. Two reads can both find nothing, so enforce uniqueness in the store. An exact `staff-a` retry gets the original number. Replacing `A-17` with `A-18` returns a conflict. For `staff-b`, this is a first request with a separate number.

</details>

## Portfolio practice

Add the coordinator to your C2 diagram. Mark the parts responsible for saving and sending, then trace two paths. One goes from form submission to lookup after refresh. The other goes from a pending job to an external provider response. Compare the roles and external relationships with your C1 view. For the transfer exercise, identify the owner of a classroom booking record and the right place to check an operation retry.

Save C2 and the responsibility table in the [portfolio template](../artifacts/portfolio-template.en.md). [Next lesson · Justify a decision and check a failure](adr-evidence.en.md)
