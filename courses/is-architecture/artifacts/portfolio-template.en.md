# Portfolio · Workshop request service architecture

Copy this file, add your editable diagrams or their sources and fill out the tables.

## System boundary

- System and owner
- Two roles and their goals
- External system and information it needs
- Responsibilities outside the boundary

Insert your C1 view. For a text alternative, list the relationships and label each action.

## Applications and data store

Insert C2 and match its external relationships to C1.

| Part | Responsibility | Interacts with | Observable behavior |
| --- | --- | --- | --- |
| … | … | … | … |

## ADR · Decision title

- Status
- Conditions and requirements
- Option A and its consequences
- Option B and its consequences
- Chosen action and reason
- Risk and how to observe it
- Review trigger

## Model walkthrough log

Method and tools: …

Start with an empty table and keep its state between rows. Use the original description in each `staff-a` submission.

| Case | Input and action | Prediction before the run | Observation | Requirement |
| --- | --- | --- | --- | --- |
| F1 | `staff-a`, `K-7`, `A-17`. Save the request and look up its number after refreshing your model | … | … | … |
| F2 | Resubmit the same data with the same key | … | … | … |
| F3 | Change the equipment to `A-18` under `staff-a` and `K-7` | … | … | … |
| F4 | Provider is unavailable. Run one dispatch cycle for the F1 request and look up its number | … | … | … |
| F5 | Provider is back. Retry the pending job with an acceptance response. Record what the provider received | … | … | … |

Extra case: what will the log show if the provider accepted a request but the reply was lost?

## Review

- [ ] A reader can find the corresponding relationship in both diagrams.
- [ ] The ADR explains the choice, risk and review trigger.
- [ ] A reader can replay all five cases from the log.
- [ ] The request number and notification state were checked separately.
- [ ] The booking transfer exercise states the uniqueness rule and acknowledgement requirement.
