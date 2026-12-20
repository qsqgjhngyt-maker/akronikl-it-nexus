# Inputs for the workshop prototype

Continue from the [M1 interview](workshop-case.en.md), [M2 processes](workshop-process-case.en.md), [M3 baseline](workshop-specification-case.en.md) and [M4 data model](workshop-data-model-case.en.md).

| Role | Job to do | Observable outcome |
| --- | --- | --- |
| Employee | Register a fault with an equipment code, description and operation key | The saved request has a visible number. The reason for an error and the entered values remain available for correction. |
| Coordinator | Look up a previously saved request by number | The card shows the number, equipment code, description and separate notification status. A missing result allows another search. |
| Dispatcher | Distinguish known rejection, lost acknowledgement and confirmed acceptance | An uncertain outcome calls for reconciliation. Confirmed acceptance of this dispatch shows ACCEPTED. |

Use the teaching employees staff-a and staff-b, equipment A-17 and A-18, and key K-7. R-101 is the first number in an empty session. Replaying the original fields returns the earlier number. Changing a field with the same key produces a conflict and retains the original card. Another employee may use the same key independently. Check R4 by inspecting the message fields. The only permitted request field at the provider boundary is requestNumber.

Rejection before acceptance and a lost acknowledgement describe different observations. After a known rejection the card remains saved and dispatch stays PENDING. Restoring availability leaves that status unchanged. A lost reply does not establish whether acceptance occurred. Automatic retries stop on that branch. Later evidence for the same dispatch supports ACCEPTED. Q1 and Q2 are open, and CR-01 is awaiting clarification.

First sketch the flow and its states. Identify where learners can correct input, search again and change roles. Teaching roles switch screens. The prototype keeps data in the memory of one page. Record your verification results separately in the lesson draft.
