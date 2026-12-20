# Describe the as-is process

**Outcome.** Build an as-is process view from observable steps. Separate the work of the workshop from the provider, show handoffs and record what still requires clarification. Start with the [workshop teaching incident](../workshop-process-case.en.md).

## Trace a single case from report to record

Anna heard unusual noise from `A-17` and reported the code and description to the coordinator. The coordinator wrote both fields in a paper log, assigned `R-101` and told Anna the number. That number identifies a log entry. Later the dispatcher attempted to send the number to the provider and noted an outage. Record availability and dispatch outcome are separate observations.

An **as-is view** records how work is currently carried out in the selected situation. Identify a starting event and an observable result. Record who takes each step, what they receive and what they pass on. Here the facts come from a fictional scenario. At an actual workshop, observation, interviews and records of work would supply the evidence.

| Step | Action | Outcome and evidence |
| --- | --- | --- |
| A1 | The employee reports the code and description. | The coordinator receives the original report. |
| A2 | The coordinator writes a log entry, assigns the number and tells the employee. | `R-101` appears in the log. It can be found independently of notification. |
| A3 | The dispatcher passes the number to the provider. | The observed message contains `R-101`. |
| A4 | When the provider is unavailable, the dispatcher makes an outage note. | The note shows the dispatch outcome. The request entry stays in the log. |

Describe two results you might verify. For registration, show the entry and the number the employee received. For dispatch, look for evidence from the dispatcher or provider. “Everything was done after sending” leaves the outcome ambiguous.

## Show responsibility and the process boundary

A BPMN event is drawn as a circle and marks something that happens. A task is drawn as a rounded rectangle and describes an action. A gateway is drawn as a diamond and controls the route, for example by selecting one branch according to a check result. “Write data in the log” is a task. “A fault report arrived” is an event.

A **pool** represents a separate participant in a collaboration. **Lanes** divide a process, for example into employee, coordinator and dispatcher responsibilities. Sequence flow connects steps within a process and can cross its lanes. The workshop exchanges messages with the provider in a separate pool. The model may hide the provider's internal actions when inputs and responses are enough.

```mermaid
flowchart TD
    accTitle: How the workshop records a request manually
    accDescr: The employee reports the code and description. The coordinator records them and communicates the number. The dispatcher sends the number to the provider, learns it is unavailable and makes a manual note.
    A[Employee · code and description] --> B[Coordinator · log entry and number]
    B --> C[Dispatcher · send number]
    C -.-> D[Provider · separate participant]
    D -.-> E[Dispatcher · outage note]
```

On the Mermaid teaching sketch, solid arrows show the order of the workshop's work. Dotted arrows show exchange with an external participant. Formal BPMN uses distinct elements for sequence flow and message flow. Label the message crossing the boundary. Here the workshop sends `R-101` and observes provider unavailability before making a manual note.

## Find a gap between the draft and the observation

A weak draft says “Accept request → send description to provider → close request”. It loses three distinct parts of the work. The coordinator's handoff and number lookup disappear and the outbound message changes. Walk through the diagram from the start and name the evidence for each arrow. Check the outbound fields against the action in the case.

A repeated report of the same fault exposes a second uncertainty. The coordinator sometimes checks for a similar entry by hand. The incident supplies no stable criterion that two coordinators can use to reach the same conclusion. Record that replay handling needs clarification and write an interview question. A formal key and conflict handling belong in the to-be process.

Test the draft through a colleague's eyes. Give them cards labelled “report”, “log entry” and “manual note”. Ask them to place each card where it appears and name the participant who can produce it. This exposes missing handoffs and distinguishes a bottleneck from a wait time that nobody has measured yet.

## Self-check

1. Pick one event and one task in A1–A4. Explain what label you would use for each.
2. Where do the coordinator and provider appear on a formal diagram? Name the flow that carries the request number across their boundary.
3. An employee reports the fault again to the next shift. Write the first observation you would request to learn how they currently recognise a possible duplicate.

<details>
<summary>Review the concept</summary>

Start with the first observable event. For each following step, identify the role, the action and evidence the actor can show you.

</details>

<details>
<summary>Hint for the exercise</summary>

Compare a handoff between the workshop's employees with exchange between independent organisations. Ask who performs the process in each case.

</details>

<details>
<summary>Compare after your attempt</summary>

Receiving the fault report is an event. Writing the log entry is a task. The coordinator belongs to a workshop lane. The provider has a separate pool and receives the number through message flow. For a possible duplicate, ask the coordinator to show the fields used to select a paper record and how that information is passed to the next shift.

</details>

## Portfolio practice

### Assignment and inputs

Use A1–A4 from the [workshop case](../workshop-process-case.en.md). Add another report of noise on the same `A-17` during the next shift. The second shift is part of this scenario. The number of entries after the repeat still requires an interview.

### What to prepare

Draw an as-is view with a start, workshop lanes, an external participant and two observable outcomes. Add a small table linking each step to evidence and an open question. Explain how to distinguish a known action from an assumption about duplicate handling.

### How to verify

Another learner can reconstruct the sequence, point to the provider boundary and find what was retained during the outage. The manual duplicate check leaves the unobserved outcome open. Timing has not been assigned an invented value.

<details>
<summary>Hint 1</summary>

Mark where the number first appears, who sees the log entry and who can show the outage note. Place each piece of evidence beside the action that creates it.

</details>

<details>
<summary>Hint 2</summary>

Leave the branch for the second report as an open question. Write down the observation you would need after interviewing the next shift.

</details>

<details>
<summary>Compare after your attempt</summary>

The employee reports the code and description. The coordinator writes a paper entry and communicates the number. The dispatcher sends only the number and notes the outage. The coordinator can still find the entry. A manual search may occur, but the second shift's action determines what happens after the repeat. Ask “Show me which entry you look for and how you decide it describes the same fault”.

</details>

Transfer the method to an office that issues certificates. One employee accepts the request, another enters it in a log and an independent service prints it. List two observable outcomes and one gap to clarify before design. [Next lesson](to-be-process.en.md)
