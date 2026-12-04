# Nexus Service Desk. Register and find requests in a database file

The coordinator wants to open the same request after closing the program. Dispatch needs to see the saved job even if the next attempt to notify the provider fails or has an uncertain outcome.

## Agreed boundaries

| ID | M2 work | Observable behavior |
| --- | --- | --- |
| R1 | P01–P04 | Validate input, save the request and dispatch job together, then return a number after COMMIT. A second process finds the same record |
| R2 | P05–P06 | The employee and operation key scope the replay. Identical equipment and description return the previous number. A changed request conflicts and preserves the original |
| R3 | P06 | Simulated refusal and uncertainty remain distinguishable. The saved request stays available and the job stays PENDING. Reconciliation precedes another dispatch on the UNKNOWN path |
| R4 | P07 | The [teaching OpenAPI contract](artifacts/service-desk-contract.openapi.json) documents the external ProviderPayload. The local projection contains exactly requestNumber |

P08 covers reproducible teaching execution. Timing (Q1) and retry policy (Q2) remain open. CR-01 proposes an external field. CR-02 concerns an internal export. Both await approval. The CLI runs locally. Its employee and key arguments supply synthetic context and an operation key. They do not establish an identity.

## Inputs to try

| Employee | Key | Equipment | Description | Observation |
| --- | --- | --- | --- | --- |
| staff-a | K-7 | A-17 | A panel is making noise | First attempt and exact replay |
| staff-a | K-7 | A-18 | A panel is making noise | Conflict and original record preserved |
| staff-b | K-7 | A-17 | A panel is making noise | Independent request from another employee |
| staff-a | K-8 | X-42 | Unknown asset | Rejection leaves both row counts intact |

The starter leaves register for you to implement. Run a check and locate the intentional failure. Record a forecast in the [work log](artifacts/implementation-lab-template.en.md). The starter ZIP includes the SQLite schema, inputs, original OpenAPI and run instructions. Use a separate database file in the training directory. You can inspect individual Python functions in Code Studio. Demonstrate persistence in the terminal with two processes using the same file.
