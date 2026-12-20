# Verify and agree on a prototype

**Outcome.** Turn R1–R4 into reproducible interface checks, exercise the form and lookup at several widths, record observations and agree on a focused revision. Use the [M5 teaching inputs](../workshop-prototype-case.en.md), [user flows](requirements-ui.en.md) and [M2 state models](../workshop-process-case.en.md).

## Turn a requirement into a verifiable action

A student finds `R-101` and sees a prominent “Done” label beneath it. The coordinator interprets it as successful registration. The dispatcher reads it as acknowledgement of delivery. The team needs to agree which facts the prototype shows and where to find them. Under R3, split the saved request status from dispatch status and then devise a negative check for a lost acknowledgement.

A reproducible scenario gives the **initial state, action, expected result and evidence**. The initial state lets a reviewer repeat the test. The action specifies what the participant does. The result names an observable sign, and the evidence lets someone compare what happened with the prediction. For example, after a conflict, look up the original number and record the equipment code. An error message alone does not establish that the original was retained.

```mermaid
flowchart TD
    accTitle: From a requirement to a review decision
    accDescr: Link a requirement to the screen, action and prediction. Keep the evidence and repeat the same test after the correction.
    A["R3 · independent states"] --> B["Request card and dispatch panel"]
    B --> C["Lost reply · prediction"]
    C --> D["Card found · PENDING"]
    D --> E["Issue and revision"]
    E --> F["Repeat with the same inputs"]
```

| Connection to workshop work | What to observe in the interface | Where to check the rule |
| --- | --- | --- |
| R1 · UC-01 and UC-02 | Registration produces a number. The coordinator retrieves the same saved card. | AC-01, M4 model and S1 |
| R2 · F1/F2 | An exact replay returns the same number. Changed input produces a clear conflict. Another employee's scope for the same key is independent. | AC-02, S2a/S2b/S3 |
| R3 · lookup and dispatch in the target process | The card stays available, and dispatch remains PENDING after rejection or an unknown outcome. Acknowledgement for that same dispatch supports showing ACCEPTED. | AC-03, S4 and separate case S6 |
| R4 · outgoing flow F7 | The teaching view of the outgoing message has a single `requestNumber` field. Equipment code and description stay in the card. | AC-04, S5, ProviderPayload contract |

Use the role switch to explore teaching perspectives. The employee fills out the form, the coordinator looks up the request and the dispatcher explores states. Visibility checks apply to the mockup and teaching model. Verify server authorization separately in an implemented system. Q1 about time to issue a number and Q2 about acknowledgement and retry remain open. Review CR-01 for an additional provider field separately.

## Detect defects through an observable result

Enter `staff-a`, `A-17`, “Unusual noise” and the key `K-7` in the teaching form. Record the new number, `R-101`. Separately check exact replay, conflict after changing equipment to `A-18` and independent reuse of the key by `staff-b`. Identify which record you are looking at each time. Change one precondition at a time in a negative test.

| Design defect | Possible effect | Correction and retest |
| --- | --- | --- |
| One “Done” label for saved and dispatched | The user treats an unknown outcome as confirmed. | Separate the labels. Repeat a lost reply and check both statuses. |
| Clearing the entire form after a code error | The user has to enter valid data again. | Retain valid fields, connect the error to the affected field and let the user correct it. |
| Keeping the last successful card after an unsuccessful lookup | The previous result looks like the outcome of the new request. | Show a separate no-result state. Find `R-101`, then try the absent `R-999`. |
| Red border only for an error and color alone for status | The meaning disappears when color is unavailable. | Add text and connect it to the field. Test whether the response can be found by keyboard. |

A waiting state should answer “what is happening now?” In the prototype this is a simulated step. Feedback such as a visible “Checking” message explains the current state. Target timing remains open. Under UNKNOWN keep PENDING and move to reconciliation. Keep the confirmed rejection observation separate. Advance to ACCEPTED only on synthetic acknowledgement for the same dispatch.

## Check accessibility before review

Tab should move visible focus from the role controls to the inputs, the main action and the next available elements. Give each input its associated label. An error should identify the field and suggest a correction. A keyboard user needs to reach the result. Check error and status announcement with a screen reader if available. Record that limitation if a screen reader was unavailable.

At 320 and 390 pixels the form stays readable without horizontal scrolling of the whole page. Status labels, input labels and buttons fit or wrap. At 1366 pixels confirm the same sequence. Give any wide trace table a separate scrolling region with an identifiable way to navigate. These spot checks draw on WCAG 2.2 keyboard access, focus visibility, reflow, error identification and status messages. A conformance review covers the full set of applicable criteria.

### Write an issue another person can fix

Record requirement, width, role and inputs. For example, “UX-07, 320 px. The coordinator finds R-101, then searches for R-999. Expected a no-result state. The draft mockup retains the earlier card.” Agree on who will make the change and who will retest. After the revision, repeat the negative case and an adjacent valid lookup. Carry the decision into the next project version and keep unsettled functionality in the issue log.

## Self-check

1. Registration shows a number, but lookup returns a different asset code. What do you compare for AC-01?
2. How can you verify the R2 conflict without missing a changed original record?
3. What distinguishes a lost reply from a known rejection before acceptance? What is the status in each case?
4. Can a screenshot show that an error is reachable with the keyboard? Describe a test and its evidence.
5. The team wants to add the equipment code to F7. What do you check now and where do you record the proposal?

<details>
<summary>Recall the technique</summary>

State the initial conditions, one action and a result you can observe. One visible label may accidentally combine two independent facts.

</details>

<details>
<summary>Diagnosis hint</summary>

Look up the saved number after the negative action. For a lost reply, record what acknowledgement exists and separately check whether automatic retry has stopped.

</details>

<details>
<summary>Compare your reasoning</summary>

AC-01 links the returned number to the same card. After conflict, preserve the original number and check its fields through lookup. Rejection before acceptance is known, while a lost reply leaves the outcome unknown. Both stay PENDING until acknowledged. Use Tab and Enter, observe focus, text and response, and write down the sequence. F7 retains the number and CR-01 remains under clarification.

</details>

## Lab

### Assignment and inputs

Design the workshop interface starting from its SRS and ending in a clickable prototype with a review log. Use the [M5 case](../workshop-prototype-case.en.md), [agreed M3 requirements](../workshop-specification-case.en.md), [M4 data model](../workshop-data-model-case.en.md) and [editable worksheet](../artifacts/prototype-lab-template.en.md). Record your predictions before running the checks. Open the worked example after your attempt.

### What to prepare

1. Derive three flows from R1–R4. Mark inputs, the outgoing message boundary, states and ways to continue after an error.
2. Prepare a wireframe and mockup of the main screens at wide and narrow widths. Use consistent components for actions, inputs and status.
3. Connect the main screens and make at least one local HTML form with success and error paths. Add lookup and dispatch states or state which parts your implementation does not cover.
4. Use the table to check your design. Record role, inputs, version and width for each observation. Leave unexecuted checks open.
5. Select one issue, revise one element, then repeat its test and an adjacent check. Record the review decision and remaining questions.

### How to check

| Checks | Observable criterion |
| --- | --- |
| UX-01–UX-03 · registration | A saved request gets a number and can be found. An empty field or an unknown code shows an error while retaining other valid values. |
| UX-04–UX-07 · replay, conflict and lookup | Replay returns the original number. Conflict retains the original. The second employee gets an independent number. An absent lookup cannot show the old card as a fresh result. |
| UX-08–UX-10 · dispatcher | Known rejection and lost acknowledgement are distinguishable. PENDING changes to ACCEPTED only once the same dispatch is acknowledged. The card is available independently. |
| UX-11–UX-12 · boundaries | The teaching outbound message has one field. A named teaching role is used for dispatch controls and simulations. |
| UX-13–UX-15 · access and recovery | Controls work by keyboard and the page reads at narrow and wide widths. After F5 check the teaching prototype and the saved lab draft separately. |

Restart from the relevant opening state for each dispatch outcome. Mark any unexecuted test honestly. Another person can reproduce the protocol without working data or access to a live system. Claims about usability for new learners require a separate study with them.

<details>
<summary>Hint 1</summary>

Take UC-01 and describe the form boundary before submitting and after registration. Start by creating a request, looking up the number and retaining input on error.

</details>

<details>
<summary>Hint 2</summary>

Give known rejection and lost acknowledgement their own rows. Record the same number and compare the “Request card” and “Dispatch” columns. For Ctrl+R or F5, open the standalone prototype and the Academy lab separately.

</details>

<details>
<summary>Compare with the example after your own attempt</summary>

Open the [worked trace and verification log](../artifacts/prototype-lab-example.en.md) and the [teaching prototype](../prototype/service-desk.en.html). Enter the same synthetic values, compare your predictions and record your own results. F5 resets the demonstration state. The Academy lab draft is saved separately. Download the sources from the document catalog to inspect HTML, CSS and JavaScript.

</details>

Transfer this method to lending equipment in a student lab. The student gets a booking number, the coordinator finds it, and the dispatch desk acknowledges delivery events separately. Design a flow, an error for replay with changed inputs and an uncertain delivery case. State which fields the receiving service needs. Also propose one test that needs an implemented service.

<details>
<summary>Compare your transfer after an attempt</summary>

A booking number identifies one card. Changing the submitted details under the same key shows a conflict and retains the earlier booking. A missing reply leaves delivery for reconciliation. The external service may need only the number if the contract agrees. Concurrent requests and production permissions require an implemented service and separate acceptance.

</details>
