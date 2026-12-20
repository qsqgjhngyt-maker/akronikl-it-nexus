# Choose design tools

**Outcome.** Choose tools for the flow, mockup, verification and review of Nexus Service Desk. Hand over a package that a colleague can edit, reproduce and trace to a requirement. Use the [action map](requirements-ui.en.md), [prototype fidelity lesson](prototype-fidelity.en.md) and [teaching inputs](../workshop-prototype-case.en.md).

## Start with the decision a reviewer needs to make

The coordinator asks what they will see when the request has been saved and delivery is still uncertain. Show that the card stays available for lookup and dispatch remains PENDING until acknowledged. Decide what the reviewer needs to verify. Then pick the representation and the tool for creating it.

**CASE** stands for computer-aided software engineering. A tool can help build a model, store its elements in a repository, check conventions, link requirements to documents or publish views of the model. Check the selected product for those capabilities. Drawing a BPMN symbol and checking a model against BPMN rules are different capabilities.

```mermaid
flowchart TD
    accTitle: Choose design tools by the observable result
    accDescr: Clarify the requirement, select a representation, keep the source and export, and ask a colleague to repeat the check.
    A["R3 · find a request after failure"] --> B["Model two independent states"]
    B --> C["Editable source and review copy"]
    C --> D["Prototype · lookup and status"]
    D --> E["Colleague repeats AC-03"]
```

Separate the jobs tools do. A process model shows participants, events and alternative flows. A data model shows entities and keys. A mockup shows composition and components. A verifiable prototype needs controls that respond. Store requirements and issues under stable IDs. A small versioned table can manage requirements when the team needs simple filtering, history and links. If approvals become complex, compare access controls, versions and export to reusable formats.

## Tool matrix for the workshop

| Tool | Good fit | Editable exchange and review formats |
| --- | --- | --- |
| draw.io Desktop | Screen maps, vector diagrams and shapes for UML, BPMN and ER | Keep .drawio source. Export SVG, PDF or PNG for review. Reopen the source and check that the relationships still mean the same thing. |
| Mermaid with a local renderer | Sequence, state, class and ER diagrams as text | Keep .mmd and export SVG or PDF using the CLI. Text lends itself to version diffs. Flowchart connectors alone do not make an executable BPMN model. |
| Penpot | Wireframes, mockups, components and transitions between boards | Editable .penpot files and SVG/PDF exports for review. Reopen the project and repeat the interactions to verify the links. |
| LibreOffice Writer | Form specifications, test plans and issue logs | Edit in ODT, exchange DOCX and export PDF for review. Check tables, numbering and wrapping after export. |
| Git | Change history, comparisons and restoration for requirements, diagrams and HTML | Repository history and text file diffs. Attach the editable source and a review export when comparing a drawing. |
| HTML, CSS and JavaScript in a local browser | A clickable form and visible responses to synthetic interactions | Provide editable text files and a runnable copy. A screenshot captures just one state. |

| Tool | Offline use and collaboration | License and decisions to check |
| --- | --- | --- |
| draw.io Desktop | Install and edit locally without the network. Exchange files or arrange online collaboration separately. | Desktop wrapper under GPL-3.0, editor core under Apache-2.0. Plan a separate check of the semantics of the model. |
| Mermaid | Render locally after setting up the dependencies. Colleagues can review each text change in Git. | Mermaid CLI uses MIT. Pin the renderer version and keep the source for future editing. |
| Penpot | Cloud use needs an account. Self-hosting lets you choose deployment and collaborate on a server you set up. | Project code under MPL 2.0. Check access, import formats and data policy before committing. |
| LibreOffice Writer | Work locally, then exchange documents for review. | Free software, made available primarily under MPL 2.0. Verify layout in the receiving office application. |
| Git | Local history works offline. A shared repository enables exchange under the team's agreed workflow. | Git uses GPLv2. Compare binary mockups visually as well as in version history. |
| HTML, CSS and JavaScript | A local browser and text editor are enough after downloading the teaching archive. Code can be reviewed in Git. | Open web standards. Project assets, browser and borrowed resources have their own terms. Real authentication, load and integration require separate work. |

For the teaching choice, consult current vendor documentation in the lesson resources. Record the actual tool versions you used. Check the export workflow before promising delivery. Software licensing and hosted service terms need separate checks.

## Hand over a reproducible design

The free local workflow uses Mermaid or a paper sketch with an accessible description, a text editor and browser, and local Writer for documents. The course includes starter materials. A graphical editor is optional. Keep editable and review copies together with control inputs and an observable expected result. A colleague should be able to extract the package and identify the steps without logging into your work accounts.

Ask what agreement each file demonstrates. For R1 the map goes from registration to lookup by number. For R3 the mockup separates the card from dispatch and the clickable prototype lets a reviewer follow rejection and uncertainty. For R4 check the outgoing message with the single field `requestNumber`. CR-01 remains under clarification. Q1 and Q2 remain open, so leave registration timing and retry schedules undecided.

### Diagnose a handover defect

A colleague has a PDF of three screens and a list of states. To edit a card label, they must redraw it. They cannot follow the lost-acknowledgement branch. Add an editable mockup, a separate runnable scenario, and a trace row linking R3 to the request card, status and observation. Reopen all of them after extracting the package on another computer. The handover passes if the reviewer can edit one label, produce a fresh review copy and repeat the same check with the same inputs.

## Self-check

1. When would you choose an editable diagram, a visual mockup or a clickable form?
2. Someone sends an SVG for the rejection branch. How would you tell whether it is adequate for continuing the design?
3. How can you show PENDING and a readable card to a reviewer without network access or a design account?
4. How can you show that the new export matches the reviewed version of R3 and that the CR-01 field is still unresolved?

<details>
<summary>Recall the technique</summary>

Split the package into editable sources, review exports, instructions and control inputs.

</details>

<details>
<summary>Hint for the questions</summary>

Pick one change a colleague must be able to repeat. Drawing a different path, editing a label and observing a live response are different tasks.

</details>

<details>
<summary>Compare your reasoning</summary>

A diagram explains connections between actions, a mockup documents appearance and components, and a clickable form demonstrates behavior. For the SVG, look for editable source and export instructions. Offline review needs a local package and synthetic inputs. Link the results to a source version and requirement. Keep the outgoing message to the number and leave the additional field under clarification.

</details>

## Portfolio practice

### Assignment and inputs

A team needs to agree on the workshop dispatcher screen. Everyone has a browser and the extracted files. External sign-up is unavailable. Start from known rejection and lost acknowledgement in the [M5 case](../workshop-prototype-case.en.md).

### What to prepare

1. For the route map, visual mockup, form and issue log, choose a purpose, tool and editable format.
2. Propose two options. One must work locally with no paid tools. The other may support shared editing with explicitly named access conditions.
3. Write a brief procedure from opening the source to checking R3 and R4. Give versions, documents and one limitation of a chosen tool.

### How to check

Ask a colleague to open two different artifacts without the network. Have them change one status label in the source and verify that the card remains accessible under UNKNOWN, delivery remains unconfirmed and the only outgoing field is `requestNumber`. Retain the original version for comparison.

<details>
<summary>Hint 1</summary>

Find the part of the workflow that needs to run. A diagram can represent a route. Preserving an entered value calls for an observation in a form.

</details>

<details>
<summary>Hint 2</summary>

Make one small source file per goal. Verify that it reopens. Avoid external fonts or resources that would hide important information when unavailable.

</details>

<details>
<summary>Compare your solution after the attempt</summary>

A Mermaid diagram with source and SVG, a local HTML form with synthetic data and an ODT issue log fit the constraints. Penpot can support simultaneous mockup review with a server chosen beforehand. The scenario can still be reproduced locally in HTML. Keep the documents, runnable files, version and observations for rejection, UNKNOWN and acknowledgement together.

</details>

Transfer these choices to lending equipment in a student lab. A student checks availability, reserves an item and sees a conflict. Prepare a package a colleague could open and try without access to a working system. Identify one limit that would need a separate check with the actual inventory system.

<details>
<summary>Compare your transfer after an attempt</summary>

An editable diagram is enough to explain the flow. A local clickable example with two synthetic reservations can demonstrate the conflict message. Link that observation to a rule in the issue log. Competing reservations for the same item made by real users require an integration check.

</details>
