# Worked log · Workshop contract under failure

Cases start independently. Registration, fields and roles come from the [template](interface-lab-template.en.md). The checks cover response shapes and steps in the model.

| Case | Recorded result | What it supports |
| --- | --- | --- |
| I1 | Creation returns 201 and `Location: /requests/R-101`. Coordinator readback returns 200 with the number and two original fields. 1 request and 1 pending job | R1. A number confirms the stored result and lookup reads that record |
| I2 | The exact retry after a lost reply returns 200 and `R-101`. Field order changed. 1 request and 1 job remain | R2. Field values match and the operation stored one result |
| I3 | Changed equipment and a trailing space in the description each cause 409 `key-conflict`. Original fields remain, with 1 request and 1 job | R2. One actor-key pair represents one original set of values |
| I4 | Employee `staff-b` receives 201 and `R-102`. 2 requests and 2 jobs | R2. The same key under a different employee has a different scope |
| I5 | 503 `save-failed`, 0 requests, 0 jobs and lookup 404. No provider attempts. After recovery the exact retry returns 201 and `R-101` | R1, R3. There is no number to issue or job to send before joint commitment |
| I6 | Provider unavailable. Readback 200, 1 request and 1 `PENDING` job. One attempt and zero acceptances. Shape `{"requestNumber":"R-101"}` | R1, R3, R4. Request lookup is independent of the provider call |
| I7 | After lost acknowledgement, 1 acceptance with the job still `PENDING`. After another attempt, 2 acceptances with one `ACCEPTED` job. The third cycle skips the accepted job. Both sent payloads hold the number alone | R3, R4. One workshop job can result in two provider acceptances |
| I8 | Coordinator registration returns 403. Extra field and empty key each return 400. Unknown equipment returns 422. No records result from these inputs. After valid creation, employee reads of an existing and absent number give identical 403 replies. An authorized missing read gives 404. 1 request and 1 job remain | R1 boundary. Inputs are checked before writing, and role determines read access |

## Interpretation

The retry in I5 eventually creates a record, but the failed attempt could issue no number. In I2 the client confirms a prior commitment and gets the old number. To claim absence of duplicate provider acceptance in I7, you would need an additional observable agreement with the provider.

In the extra-field experiment the `ProviderPayload` schema rejects the first outgoing message. I6 and I7 then fail even though registration and lookup keep their earlier results. Restore the message with its one allowed field.

The evidence covers ordering in a sequential model with specified failures. Under simultaneous requests, atomicity depends on the store. [M4](../workshop-state-case.en.md) continues that discussion.
