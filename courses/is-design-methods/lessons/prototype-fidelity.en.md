# Build and connect prototypes

**Outcome.** Create a sketch, wireframe, detailed mockup and clickable prototype for one flow. Verify success, an error and recovery with the original input. Use the [module 5 brief](../workshop-prototype-case.en.md) and [user flow map](requirements-ui.en.md).

## Decide what you want to find out

The interviews gave you R1–R4 and a flow map. Start by asking “Can the employee see a number that the coordinator can use to find the saved request?” Then check where to show a conflict and how to distinguish registration from dispatch. Choose a level of detail for each question.

A **sketch** uses a few strokes to show an idea and the order of screens. A **wireframe** arranges fields, groups and actions. A **mockup** adds readable typography, size, colors, spacing and component variants. An **interactive prototype** connects actions to transitions and observable results. Fidelity depends on what you need to learn. You can check the sequence without styling. A detailed image supports review of the hierarchy. Running the flow lets you check whether focus returns and fields survive an error.

```mermaid
flowchart TD
    accTitle: From sketch to running a flow
    accDescr: A sketch identifies entry and outcome, a wireframe organizes the screen, a mockup refines presentation and an interactive prototype lets you try the actions.
    A["Sketch · entry and outcome"] --> B["Wireframe · screen structure"]
    B --> C["Mockup · readability and states"]
    C --> D["Prototype · actions and checks"]
```

| Stage | Workshop task | What the team can inspect |
| --- | --- | --- |
| Sketch | Place the request number and the entry to lookup | The drawing explains a flow from goal to outcome. |
| Wireframe | Group fields and identify where the error appears | All fields have labels. The action and error are distinct. |
| Mockup | Design regular, error and success variants | Text, focus, group boundaries and messages are readable at wide and narrow widths. |
| Interactive prototype | Run an error, correct a field and try an exact replay | There is observable behavior and a separate prediction for each run. |

## Develop one form from layout to components

Sketch a Register a request heading. Put the teaching role nearby. Add labeled fields for equipment code, description and operation key. Mark required fields next to the label. Example text inside a field may disappear when typing, so keep the label visible. Place one main action after the fields, Register a request. Reserve a result area for a number or an explanation of the error.

Try two layouts. On desktop, place the form and a short status summary side by side if a long message still fits. On a narrow screen, let the fields and action come first, then show the result in reading order. Check that a longer error can wrap naturally without making the entire page scroll horizontally. Go through the flow by keyboard, beginning with the first field. The current focus should remain visible.

The **user interface (UI)** includes visible elements and ways to interact with them. The **user experience (UX)** includes how understandable and achievable the whole flow is. Shared components promote predictable behavior. A field component provides a persistent label, a hint, an error state and focus. Reuse it for multiple fields. Let color and icons supplement the error text.

## Connect the next step to an observable state

```mermaid
flowchart TD
    accTitle: Outcomes after submitting the form
    accDescr: A check validates the input. Errors preserve fields for correction. Success and exact replay return a saved number. Dispatch is observed independently.
    A["Form · input entered"] --> B{"Validation and registration"}
    B -->|"Error or conflict"| C["Message · preserve input"]
    C --> A
    B -->|"Success or exact replay"| D["Saved request number"]
    D -.-> E["Separate dispatch status"]
```

| State | Evidence and next action |
| --- | --- |
| Ready for input | Labels identify the fields and the registration action is clear. |
| Working | Progress is announced in text. Repeated activation while working does not add a second operation. |
| Required field missing or equipment unknown | The cause is visible. Other entered fields remain and the incorrect field can be corrected. |
| Replay conflict | The message distinguishes a conflict from a missing field and exact replay. Current input stays, and the original card is available by its number. |
| Saved | The request number is visible. Notification state is separate. |
| Unknown dispatch outcome | Dispatch remains PENDING. The interface calls for reconciliation and automatic retry is paused. |

For predictable errors, show the cause near the field and provide a path to correction. When a status changes without navigating, check that assistive technologies can detect the result. In the keyboard run, keep focus visible and reach every action. Try a short and a long value, an error and subsequent success. Record what happened in the teaching prototype. A demonstration delay represents work in progress, and Q1/Q2 remain open for agreement.

## Self-check

1. What is sufficient to review placement of the number with the customer? What else do you need to verify that input survives an error?
2. How should the elements be ordered if a result panel does not fit next to the form on a phone?
3. Why is a red outline alone insufficient to identify a form error?
4. If the page says Working after activation, which separate test can detect accidental duplicate records?
5. A mockup shows a number and a green icon. How can you determine whether the icon refers to saving or to notification acceptance?

<details>
<summary>Recall the theory</summary>

Write the question you want the prototype to answer. Evaluate the route in a sketch, field order in a wireframe, readability in a mockup and transitions in an interactive sample.

</details>

<details>
<summary>Hint</summary>

Choose an error with one changed field. Compare visible values before activation, immediately afterward and after the correction.

</details>

<details>
<summary>Check your answers</summary>

Review where the number goes using a wireframe. Preserved input needs an actual error run in an interactive model. At narrow widths, place the result after the form in reading order and let the message fit. Errors need readable text connected to the field. Activate the action again while it is working and independently count saved records. For the number and icon, check saving while delivery is pending and then acknowledgement for the same dispatch.

</details>

## Practice

### Brief and inputs

Use the [module 5 brief](../workshop-prototype-case.en.md) for the starting values and constraints. Include a valid form, missing required field, unknown equipment and a conflict under the same key. Pick one narrow width such as 320 px and one wide width.

### What to produce

1. Sketch entry and outcome. Turn them into a wireframe with field labels, a main action and a place for messages.
2. Design mockups for ready, working, error and success. Show wide and narrow layouts.
3. Link the actions. Start with a missing field and recovery, then successful registration and a return to the form.
4. Log each step, the entered value, the expected result and what happened. Mark any unrun check explicitly.

### How to verify

| Action | Criterion |
| --- | --- |
| Input and error | The message gives the cause. The other fields remain filled. |
| Keyboard | You can move through the form, submit it and return to correct it. Focus is visible. |
| Success and pending dispatch | The full number is readable. The text distinguishes a saved request from pending dispatch. |
| Narrow layout | Fields, action and result remain in a natural order. Full field labels are readable. |

<details>
<summary>Hint 1</summary>

Set styling aside for the first pass. Check whether a colleague can identify the fields and locate the number using the wireframe.

</details>

<details>
<summary>Hint 2</summary>

Associate the error with one field and return control where the person can correct it. Hold the other field values constant for comparison.

</details>

<details>
<summary>Compare using the interactive sample after attempting</summary>

Open the [workshop teaching prototype](../prototype/service-desk.en.html). As an employee, try a missing field, successful registration and exact replay. Record the number and find the card as a coordinator. Compare two pending cases on the dispatcher screen: confirmed rejection before acceptance and an unknown outcome when the reply is lost. Record one useful design choice and one improvement for your own version. Include a check for your next run.

</details>

### Transfer

Build a small prototype for booking a training room. Choose a form, an outcome, one input error and recovery that preserves the other values. In the log, state what you can check on a sketch, what requires a mockup and what you need to run in the clickable flow.

<details>
<summary>Check the transfer after attempting</summary>

A sketch ties the request to the booking outcome. A mockup shows where to place the time range, date format and error explanation. An interactive check keeps the valid room and date after an invalid time. After correcting the time, the form displays a clear outcome and the saved interval.

</details>
