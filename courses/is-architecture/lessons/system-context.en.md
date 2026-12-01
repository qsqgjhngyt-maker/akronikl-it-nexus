# Who uses the system and why

**Outcome.** Draw a C4 system context for the workshop request service. Someone reading it should be able to name the users, explain which information crosses the boundary and identify who owns an external dependency. You only need to read a simple table. Open the [project brief](../workshop-case.en.md).

## Read the situation first

An employee submitted a request and the email is late. Can they move on? The coordinator wants a request number and the support team needs to know where to investigate the delay. Identify the service users and say who handles sending. Before reading the diagram, decide whether the external provider should receive the fault description.

## Build a system context

A **system boundary** identifies the responsibilities of the team for the solution being discussed. At the first level of C4, the system context, a single box represents the workshop service. Surround it with roles and external systems that interact directly with it. In a small workshop the same person could be an employee and coordinator. Keep both roles because their goals differ.

The external provider accepts requests from the service and operates the delivery system independently. The workshop service is responsible for saving the request. Its data store belongs to its internal design. The store becomes relevant in the next view when a developer needs to trace how records are kept.

```mermaid
flowchart LR
    E["Employee · person"]
    C["Coordinator · person"]
    S["Workshop request service · team-owned system"]
    N["Notification provider · external system"]
    E -->|"Registers a request"| S
    C -->|"Looks up a request by number"| S
    S -->|"Requests a notification with the number"| N
```

| Relationship | What you can check |
| --- | --- |
| Employee → service | A successful registration returns a number. R1, R2 |
| Coordinator → service | The lookup uses the number issued by the service. R1 |
| Service → provider | The service sends the request number and receives a provider response. R3, R4 |

An arrow identifies the initiator. The provider response is part of that relationship's contract. A sequence diagram will cover timing, waiting and retries separately. This lets a manager inspect the boundary without reading infrastructure details.

## Change one condition

A manager proposes sending the whole record to make the email clearer. Check that idea against R4. Now imagine changing the notification provider. Write down the roles and boxes that remain and the properties you would check before choosing the replacement.

**Common mistake.** A learner draws a direct employee-to-provider arrow and shows the service's own database as an independently operated system. Check who initiates sending and who owns the data store. Fix the relationships and keep the database for the next level.

## Self-check

1. The request has a number and the email is late. Where should the coordinator check the record, and why?
2. A new requirement asks for equipment data from an independent inventory system. Which role, boundary or relationship needs clarification before updating the diagram?

<details>
<summary>Recall the model</summary>

Name the initiator and give each arrow a verb. For a new requirement, first identify the inventory owner and whether the workshop service calls inventory directly.

</details>

<details>
<summary>Compare after your attempt</summary>

Look up the number in the workshop service as required by R1. The notification provider handles sending and has no responsibility for saving the record. If inventory is independently operated and the service calls it, add an external Inventory system and label the requested data. If a coordinator types the code manually, the systems have no direct relationship.

</details>

## Portfolio practice

Transfer the diagram to a classroom booking service. Add an instructor role and an existing external timetable system. Decide whether the service makes a direct timetable request before labelling any arrows. The final diagram should make the boundary, the actors' distinct goals and the data sent outside clear.

For the workshop project, save your diagram and relationship descriptions in the [portfolio template](../artifacts/portfolio-template.en.md). [Next lesson · Assign saving, storage and notification responsibilities](container-responsibilities.en.md)
