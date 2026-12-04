# Nexus Service Desk. From a customer request to the first verifiable slice

Staff submit equipment requests to dispatch. R1–R4 carry over from the systems design course. The first teaching release checks input. If validation succeeds, the internal tool returns ready_to_save. A request number follows storage, and dispatch has a separate state. Q1, Q2, CR-01 and CR-02 remain open.

## Inputs

| Signal | Customer statement | What to clarify |
| --- | --- | --- |
| C1 | Next week dispatch will show the workflow to two staff members | Which actions can they actually review |
| C2 | Some requests identify equipment with an empty description | How a requester knows what to correct |
| C3 | The rules for passing a request to a technician may change | Who approves the next step and when |
| C4 | Users need to see input errors before storage | What state is preserved after rejection |

Open artifacts/intake. Run the teaching slice with each file in fixtures and record the exit code and JSON. All records are synthetic. Ask a peer to repeat one acceptance check from the starting files.

## Two-week constraints

One dispatcher and one developer are available in the first week. The second week has a single review session with two staff members. The dispatcher can answer questions about equipment and description. The process owner decides how external notification may work. Choose an uncertainty to address during the session and specify what outcome the team should observe.

The M1 deliverables are a plan for the teaching release and a recorded intake check. Identify where storage, number assignment and a negative check will be needed. For the next decision, specify an input, an action and evidence.
