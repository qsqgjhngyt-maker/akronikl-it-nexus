# Nexus Service Desk. Plan the first engineering increment

The workshop already has Python intake validation. Valid synthetic JSON returns ready_to_save and a missing description returns invalid. After seeing both outcomes, the coordinator asks when they will be able to find a request after restarting. The teaching team has two days and one review slot. Decide which work comes first and what another person can verify.

## Agreed design baseline

| ID | Agreed behavior | What a subsequent release must check |
| --- | --- | --- |
| R1 | Issue the number after persistence. The coordinator can find the same record by number after refresh. | S1 and a teaching failure before issuing any number |
| R2 | An exact replay from the same staff member and key returns the previous number. Changed data under the same key causes a conflict and leaves the original record intact. The same key from another staff member is independent. | S2a, S2b, S3 |
| R3 | The request stays saved regardless of the dispatch outcome. A confirmed pre-acceptance refusal leaves dispatch PENDING. An uncertain outcome requires reconciliation and has no automatic retry. Confirmation refers to the same dispatch. | S4, S6 |
| R4 | The external recipient receives requestNumber only. Equipment code and description stay inside the workshop. | S5 and an exact field-set comparison |

Q1 and Q2 remain open. CR-01 proposes a supplier equipment field. CR-02 proposes an internal export. Both await decisions. Use a copy of the plan for impact analysis. Scenarios S1–S6 come from the agreed technical assignment and SRS in the systems design course. Timeouts, service targets, storage and supplier integration still need decisions.

## Starting board

| ID | Work | Depends on | State | Checkable outcome |
| --- | --- | --- | --- | --- |
| P01 | Validate intake | — | Locally done | ready_to_save or invalid, seven executed checks |
| P02 | Persist the request | P01 | Ready in the plan | Record survives restart. A rejected write leaves no new record |
| P03 | Return a number after P02 | P02 | Backlog | Only a persisted record gets a number |
| P04 | Find the record by number | P03 | Backlog | Lookup after restart returns the same record |
| P05 | Handle an exact replay | P03 | Backlog | Same staff member and key receive the earlier number, with no duplicate |
| P06 | Handle conflicts and errors | P05 | Backlog | Changed input leaves the original intact. Dispatch and record availability remain distinct |
| P07 | Verify the external data boundary | P03 | Backlog | The external projection contains exactly requestNumber |
| P08 | Prepare the teaching release | P04, P06, P07 | Backlog | A second person repeats the checks on the pinned training package |

P02 and the subsequent scenarios form a plan in M2. Allow time for verification and for discussing the result. A solo workflow may start at WIP 1 and a pair may start at total WIP 2 across Doing and Review. These are teaching assumptions. If the conditions change, compare the flow and document your decision.

In the [worksheet](artifacts/delivery-lab-template.en.md), record prerequisites, dependencies, observations and the next step. Download the M2 starter from Documents and templates. It includes the M1 sources, synthetic inputs and a separate teaching board.
