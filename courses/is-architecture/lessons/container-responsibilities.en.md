# Assign saving, storage and notification responsibilities

**Outcome.** Draw a C4 container diagram, trace a form submission to a stored record and find the right place to prevent duplicate requests. Bring the [system context from the preceding lesson](system-context.en.md).

## Zoom in on the service

The system context showed the service as one box. Keep the same roles and provider while opening up the box. A **C4 container** here means an application or data store with a distinct responsibility. Examples include a browser application, a server application, a separate sending process or a database. C4 describes architecture. Packaging and the number of running instances belong to deployment.

```mermaid
flowchart TB
    accTitle: Containers of the request service
    accDescr: The browser calls the API. The API saves requests and jobs in PostgreSQL. The worker reads jobs from the store and sends the number to the provider.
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

## Trace what survives a restart

In C1 the employee talks to the service and the service contacts the provider. In C2 the form accepts input, the API owns the save, the store makes the result survive a restart, and the worker contacts the provider. Keep the same external roles and relationships when moving between views. The detail within the boundary now tells you where to look for a failure.

Before sending, the browser holds a draft with equipment A-17 and key K-7. The key correlates retries. The trusted request context identifies the employee; a name entered into a client-controlled field cannot establish that identity. The API compares the submitted fields on behalf of the known actor.

```mermaid
flowchart TB
    accTitle: From form data to a saved request and dispatch
    accDescr: The API commits the request and job together. After commitment the browser can look up the record, while the worker reads the saved job separately.
    F["Form · A-17 and K-7"] --> A["API · trusted actor"]
    A --> D[("Commit · R-101 and PENDING")]
    D --> R["API returns R-101"]
    D --> J["Worker reads PENDING"]
    J --> N["Provider gets the number"]
```

| Moment | What the client sees | What survives a restart |
| --- | --- | --- |
| Form sent, transaction not yet committed | K-7 and a wait for the result | After rollback, neither the request nor the job from this attempt |
| R-101 committed, response still outstanding | Same key and a wait for the response | R-101 with its PENDING job |
| Number shown | R-101 can be copied for lookup | The same record is available after refresh |
| Worker calls the provider | R-101 still identifies the request to look up | The job remains pending until acceptance is acknowledged |

Compare two interruptions. If the save did not commit and rolled back, the next valid registration can create the request. If the save committed but the response was lost, an exact retry by the same employee returns R-101 and leaves one job. Both interruptions can look like a wait to the client. The durable result depends on the stored employee–key pair and the submitted field values.

**Design mistake.** Disabling the submit button helps in the current window. Another window or a post-failure retry can still issue a call. Check what happens when two attempts try to save the same pair. A datastore uniqueness rule protects the stored result, while the API reads it to report a replay or conflict. Actual concurrency still needs its own evidence.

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
<summary>Hint for the walkthrough</summary>

Mark who knows the key before the call, who holds the committed result, and which process can continue after a restart.

</details>

<details>
<summary>Compare after your attempt</summary>

The dispatcher calls the provider. That is the service-to-provider relationship from C1. A restarted process finds the pending job in the store. Two reads can both find nothing, so enforce uniqueness in the store. An exact `staff-a` retry gets the original number. Replacing `A-17` with `A-18` returns a conflict. For `staff-b`, this is a first request with a separate number.

</details>

## Portfolio practice

### Assignment and inputs

Add the coordinator to your C2 diagram. Mark the parts responsible for saving and sending, then trace two paths. One goes from form submission to lookup after refresh. The other goes from a pending job to an external provider response. Compare the roles and external relationships with your C1 view.

Save C2 and the responsibility table in the [portfolio template](../artifacts/portfolio-template.en.md).

### What to prepare

A C4 Container diagram and two traces with an operation on each arrow. For each trace, name the data owner, the observable result for the staff member, and where work resumes after a restart.

### How to verify

The external provider interaction matches C1. The request number remains accessible after the sender stops, and a replacement sender can discover the persisted work. Each flow identifies which part is responsible for its write.

<details>
<summary>Hint 1</summary>

Start by carrying only the actors and external interactions from C1 to C2. Then replace the central system with parts that have distinct responsibilities.

</details>

<details>
<summary>Hint 2</summary>

Trace the first flow through the response to the user and stop. Start the second flow from a persisted row that remains readable after the first process ends.

</details>

<details>
<summary>Worked main task after your attempt</summary>

The form sends the payload and key to the server application. The API records the request and dispatch job in shared storage, returns its number, and serves the later lookup. The sender takes the pending job from storage, calls the provider, and records confirmation. If it stops before calling, the coordinator can still read the card and a replacement sender can find the job.

</details>

### Transfer: Room booking

Identify the owner of a booking and the point that checks whether the operation was already submitted.

<details>
<summary>Check the transfer after an attempt</summary>

In booking, the form holds the intent and key, the API accepts or rejects the booking, the store saves the booking and dispatch job, and the worker reads the job later. The API checks an operation retry at registration. The provider relationship is present in C1 and C2, while C2 identifies the worker as its initiator.

</details>

[Next lesson · Justify a decision and check a failure](adr-evidence.en.md)
