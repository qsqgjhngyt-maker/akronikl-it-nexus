# Who uses the system and why

**Outcome.** Draw a C4 system context for the workshop request service. A coordinator can use it to distinguish a registration issue from a dispatch issue, and a developer can see which information may leave the team. Reading a simple table is enough to start. The [project brief](../workshop-case.en.md) contains the rules you need.

## Start with the workshop's questions

An employee reports a noise from training equipment A-17. After registering the request, they receive R-101, but the notification is late. The coordinator needs to decide whether to create another request. Confusing storage with dispatch could create a second request for the same fault. Knowing who is responsible for each action gives the coordinator something concrete to check.

An information system's architecture describes its parts, their interactions and the decisions that help it meet requirements. C4 has four levels of detail: Context, Containers, Components and Code. The first level, **system context**, addresses how the system fits into the work of its users and neighbouring systems. It is a view you can share with someone who knows nothing about databases or protocols.

Four requirements give us a starting point. R1 requires a number for a saved request and a lookup by that number. R2 defines how registration retries work. R3 keeps the saved request accessible when the provider fails. R4 limits the outgoing request data to the request number. These rules guide the relationships on our diagram. We will trace the detailed order of saves and retries later.

## Step 1. Find the actors and draw the boundary

The employee registers the request. The coordinator looks it up by number and assigns the work. In a small workshop, one person might do both jobs, but the goals differ, so show two roles. Leave out the on-call engineer at this point because the brief does not define a separate interaction between that role and the service.

The **responsibility boundary** identifies the system that the team operates. Put the workshop request service in one central box. Put the external notification provider outside that boundary. The team decides when to contact the provider and what to send, while the provider's system is operated independently. Before adding arrows, ask who owns each box and why it belongs on this view.

```mermaid
flowchart TB
    accTitle: C4 context · actors and boundary
    accDescr: The two roles and the independent notification provider are distinct from the request service. At this stage no relationships have been drawn.
    E["Employee · role"]
    C["Coordinator · role"]
    subgraph Team["Team responsibility"]
        S["Request service · system"]
    end
    N["Notification provider · external system"]
    E ~~~ S
    C ~~~ S
    S ~~~ N
    classDef focus stroke-width:2px
    class S focus
```

Keep the provider outside the boundary even if both teams share a contract or a building. Who operates the system determines its place here. The web interface, database and notification worker belong inside the request service box on this view. Each will have a place on the more detailed diagram.

## Step 2. Tie each relationship to a requirement

Start an arrow at the role or system that initiates the interaction. Give it a verb and an object. “Sends the request number for notification” is more informative than “works with.” A context arrow describes a relationship. A later sequence diagram will show the order of calls and responses.

```mermaid
flowchart TB
    accTitle: C4 context · three direct relationships
    accDescr: The employee registers a request, the coordinator looks it up by number, and the service sends only the number to the notification provider.
    E["Employee · role"]
    C["Coordinator · role"]
    subgraph Team["Team responsibility"]
        S["Request service · system"]
    end
    N["Provider · external system"]
    E -->|"Registers a request · R1, R2"| S
    C -->|"Looks up the number · R1"| S
    S -->|"Sends the number · R3, R4"| N
    classDef focus stroke-width:2px
    class S focus
```

| Relationship | Data and outcome | What to verify |
| --- | --- | --- |
| Employee → service | The equipment code and description go into the service. The employee gets a number after the save | An exact retry by the same employee with the same key and fields returns the previous number. R1, R2 |
| Coordinator → service | The coordinator provides R-101 and gets the saved record | The record remains available after refresh even when dispatch fails. R1, R3 |
| Service → provider | The request number is the only field from the request that crosses the boundary. The provider may acknowledge acceptance | Check the exact outgoing field list. Without an acknowledgement, dispatch remains pending. R3, R4 |

## Step 3. Fix a plausible draft

```mermaid
flowchart TB
    accTitle: Incorrect draft of the system context
    accDescr: The draft incorrectly shows the employee contacting the provider directly and places the internal database outside its service. Compare this draft with the previous three relationships.
    E["Employee · role"]
    C["Coordinator · role"]
    S["Request service · system"]
    N["Provider · external system"]
    D["Service database · misplaced"]
    E -->|"Registers a request"| S
    C -->|"Looks up the number"| S
    E -.->|"Incorrect direct dispatch"| N
    S -.->|"Wrong level of detail"| D
```

A developer draws an arrow from the employee straight to the provider and puts the service database beside it as a second external system. A reader might look up requests at the provider or assume that equipment codes cross the boundary. The brief assigns dispatch to the service, and the database belongs to its internal design. Fix the draft by moving the start of the arrow to the service and reserving the database for the container view.

Try a change in requirements. The coordinator sometimes looks up an equipment code on a separate inventory website and types it into a request. There is no direct relationship from the request service to inventory in this case. If the service starts requesting data directly from the independently operated inventory system, add an arrow. Before drawing it, clarify which information the service needs and the rule that lets it obtain that information.

## Make a prediction before checking yourself

The provider is slow, but R-101 is already stored. Use the context to explain where the coordinator can find the record, which requirement still holds in this case and why a dispatch chart alone cannot establish R1. Then name a question the diagram cannot answer. For example, verifying that the request and dispatch job are saved together needs a more detailed model and a separate scenario.

## Self-check

1. The employee can see R-101 but there is no dispatch acknowledgement yet. Explain the separate checks for the coordinator and the integration owner.
2. The project adds an independent inventory system. In one variant the coordinator types the code, and in the second the service requests the equipment record. What changes on the context?
3. A draft shows the database as an external system and sends the fault description to the provider. How would you fix the diagram and which requirement should you verify separately?

<details>
<summary>Recall the model</summary>

List four kinds of elements: the system in scope, roles, external dependencies and labelled relationships. Identify the initiator and the outcome of each relationship.

</details>

<details>
<summary>Hint for the walkthrough</summary>

Separate lookup in the service from the provider's acknowledgement. For inventory, ask whether the service makes a call. For the database, ask who owns it and which view answers that question.

</details>

<details>
<summary>Compare after your attempt</summary>

The coordinator looks up R-101 in the request service. The integration owner checks for evidence of acceptance separately. Manual entry does not create a direct relationship with inventory. A direct request to the independent inventory system adds an external system and a labelled request. The database stays inside the service box on this view. R4 requires a separate check that the outgoing request contains only the request number.

</details>

## Portfolio practice

### Assignment and inputs

In a classroom booking service, an instructor submits a request, a dispatcher looks up a booking by number, and an independent timetable system provides slot availability on request. The service can send a confirmed booking number to a notification provider. Draw the context and write a relationship table. In a second copy, replace the direct timetable check with a manual lookup. State which direct relationship you removed and why.

### What to prepare

Two C4 Context versions and a table of initiator, recipient, action, and observable outcome. Mark the row that disappears when the schedule is checked manually.

### How to verify

Both diagrams show the service boundary and two roles. The dispatcher finds the saved booking by number even if notification is delayed. Manual lookup changes only the timetable interaction. The notification contains only the booking number.

<details>
<summary>First step</summary>

Write down each direct action that a person performs and identify who contacts the timetable system.

</details>

<details>
<summary>Hint 2</summary>

In the first version, find the interaction that begins inside the service. In the second, ask whether the service acts directly on the same external system.

</details>

<details>
<summary>Worked example after your attempt</summary>

The instructor submits a request in the booking service and the dispatcher looks up the confirmation in the same service. In the first variant, the service requests availability from the timetable system. In the second, remove that arrow because the dispatcher checks it manually. If the service sends a notification, only the booking number crosses the boundary. The dispatcher can still find the saved booking by number when the message is delayed.

</details>

For the workshop, put the first-level diagram and its relationship table in section C1 of the [portfolio template](../artifacts/portfolio-template.en.md). Compare your diagram with the official [C4 system context description](https://c4model.com/diagrams/system-context).

[Next lesson · Assign saving, storage and notification responsibilities](container-responsibilities.en.md)
