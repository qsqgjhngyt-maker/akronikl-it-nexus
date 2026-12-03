# Understand the problem and identify stakeholders

**Outcome.** Given a short complaint, identify the stakeholder, their goal and an observable problem, then prepare interview questions. You only need to read a small table to begin. Open the [workshop statements](../workshop-case.en.md).

## Start with an incident at work

A workshop employee named Anna submitted a request when equipment `A-17` began making a noise. The browser tab stopped responding. Anna submitted the form again and said, “Give us a second screen so that nothing gets lost.” Her statement includes a suggested solution and the event that led to it. Start by reconstructing that event. What was she doing, what confirmation did she expect and why did she submit again?

The **domain** is the work and set of rules that the system supports. The workshop employee submits a request, the coordinator finds its record and the dispatcher monitors delivery. A **stakeholder** is a person or organisation whose work or responsibility depends on the result. One person may play several roles. Keep the goals of those roles separate during an interview, even when speaking to the same person.

Consider a library visitor who says, “Add a red button.” An interview reveals that they want to see the new return date immediately after renewing a book. Colour remains a design option. Take the same approach with Anna. Ask her to show how she distinguishes a saved request from one she believes was lost.

## Conduct a short interview

Write down the stakeholder’s words, then ask about the most recent specific incident. Find out what triggered the action, which outcome they expected and how they would recognise it. Restate the account in your own words and invite a correction. Keep the role and statement identifier with your notes so another person can trace the goal back to its source.

| Source | Stakeholder goal | Clarifying question |
| --- | --- | --- |
| U1, employee | Tell whether a request was saved after a lost response | How do you distinguish a replay of that request from a new fault? |
| U2, coordinator | Find a saved request by its number | What should the record display after you refresh the page? |
| U3, dispatcher | Follow the delivery outcome while the workshop keeps working | What event lets you record the provider’s acceptance? |
| U4, provider | Receive enough information for a notification | Which fields from the request are needed to process it? |

```mermaid
flowchart TD
    accTitle: From an interview statement to a goal and open question
    accDescr: The analyst records the incident and identifies the stakeholder and observable goal. Confirmed details stay in the record. Unresolved details become open questions.
    A[Stakeholder statement] --> B[Specific incident]
    B --> C[Role and goal]
    C --> D[Expected observation]
    D --> E[Confirmed]
    D --> F[Open question]
```

## Capture the boundary and check your summary

The interviews already establish a teaching goal. The employee needs the number of a saved request. The coordinator needs to find the record by that number. The provider's acceptance is a separate activity. Try explaining these three outcomes to the stakeholders using the incident with the missing reply. Ask them whether the summary captures their actual work.

A common mistake is to write “Everyone needs notifications”. This hides the audience and purpose. The coordinator needs an available record, while the dispatcher needs evidence of the delivery status. If a note leaves the beneficiary and goal unclear, separate the roles and clarify each outcome.

Use two fields in the record. The confirmed goal is to receive and retrieve a request number. The open question is how quickly the number must appear and where timing starts. Assign an owner and next action for the unanswered question. This allows you to record the outcome the stakeholders already agreed on.

## Self-check

1. In Anna's statement, identify the interface proposal and the event that needs clarification. Write one question about the event.
2. Both the employee and coordinator use the same number. Name the result that each sees in their own work.
3. Identify what U4 already confirms and write one remaining question about the transfer of information.

<details>
<summary>Review the concept</summary>

Start with the stakeholder’s role and the last specific incident. For each observation, record the action that came before it.

</details>

<details>
<summary>Hint for the exercise</summary>

Ask each stakeholder to show the outcome. The employee may show the screen after submitting and the coordinator may show the record located after refreshing.

</details>

<details>
<summary>Compare after your attempt</summary>

The second screen is a possible solution. The incident is the missing response and the decision to submit again. The employee expects a request number. The coordinator checks the retrieved record. U4 confirms that the number is the only request field needed by the provider. You can still ask how the provider acknowledges acceptance.

</details>

## Portfolio practice

### Assignment and inputs

Select U1 and U3 from the [workshop case](../workshop-case.en.md). Imagine that interviewees describe the same disruption from different roles. Role-play the interview or write a dialogue.

### What to prepare

For each role, record the statement, the observable incident, the goal, a clarifying question and what still needs agreement. Then summarise the shared problem in one sentence.

### How to verify

Ask another person to use the record to distinguish a lost response from a provider outage. Each goal has an observable outcome. Each unknown has a question and an owner who will seek agreement.

<details>
<summary>Hint 1</summary>

Start with two verbs from the interview statements. Write who performs each action and what outcome they expect to see.

</details>

<details>
<summary>Hint 2</summary>

Identify where the stakeholder observes the problem. A retrieved record and a provider's acceptance acknowledgement appear in different places.

</details>

<details>
<summary>Compare after your attempt</summary>

The employee has uncertainty after a missing response. Ask what they see before resubmitting and what counts as a saved request. The dispatcher has uncertainty about delivery when the provider is down. Ask what evidence confirms acceptance. The shared problem is the need to see registration and delivery outcomes separately. Timing and retry rules require further agreement.

</details>

Transfer the method to classroom booking. Identify the teacher, administrator and a calendar as a possible external system. For each role, write one question about the last specific incident and its expected outcome. [Next lesson](requirement-clarification.en.md)
