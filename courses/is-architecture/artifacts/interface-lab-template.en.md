# Lab · Contract for two clients and notifications

**Goal.** Explain which observations support R1–R4 on either side of the boundary. Copy this file or make a table. Predict first and check against the worked log after an attempt.

## Initial data

Start each case with an empty workshop. In each base registration, employee `staff-a` sends `K-7`, `A-17` and “noise”. The number after `R-101` is `R-102`. Coordinator `coord` can read records. The table gives the remaining actions. [Brief](../workshop-interface-case.en.md) · [Input and response shapes](workshop-interface.openapi.json)

| Case | Events | My prediction before the run | What I observed | Requirement and explanation |
| --- | --- | --- | --- | --- |
| I1 | Save. Open the number in the coordinator client | … | … | … |
| I2 | Save. Lose the first reply. Retry with the same key and values in a different field order | … | … | … |
| I3 | Save. Change equipment in one retry and add a space to the description in another. Read the original | … | … | … |
| I4 | Save. Send the same key under `staff-b` | … | … | … |
| I5 | Force joint commitment to fail. Check lookup and a dispatch attempt. Retry after restoring the store | … | … | … |
| I6 | Save. The provider is unavailable before acceptance. Read the request and check the job | … | … | … |
| I7 | Save. The provider accepts and the acknowledgement is lost. Run a cycle with a reply and another cycle afterward | … | … | … |
| I8 | Try registration as a coordinator, an extra role field, an empty key and unknown equipment. Save the base request. Check employee reads of existing and absent numbers, and an authorized lookup of an absent number | … | … | … |

For I1–I5 record the reply and count requests and jobs. For I6–I7 add attempt and acceptance counts at the provider, job state and the message's exact keys. In I8 determine whether refusals modify the stored record and whether forbidden results disclose existence.

## Run the checks

For a paper walkthrough, separate client actions, commitment and provider actions. After a lost acknowledgement, keep workshop state and provider state in separate columns.

For a local run, keep `workshop-m3-model.mjs` and `workshop-interface.openapi.json` together. From the repository root run:

```sh
node --test courses/is-architecture/artifacts/workshop-m3-model.mjs
```

Use Node.js with `node:test` support. The two local files and built-in modules are sufficient. No server, network connection or real information is needed. The model file includes assertions, so read them after making predictions. The model covers the event sequence. Evaluating a real store and concurrent writes requires separate evidence.

### Change to investigate

After the main attempt, copy the model and contract to a separate folder. Add a fictional `description` field to the provider message and predict which cases detect the breach. Run the checks once and restore the teaching files. Explain why an explicit list of allowed fields matters as the request record grows.

## Completion criteria

- [ ] Record a prediction and an observation for I1–I8. Explain differences.
- [ ] Identify when a new number was issued and when the old one came back.
- [ ] Show why a request can still be read when dispatch fails.
- [ ] Count provider acceptances and workshop jobs separately in I7.
- [ ] Verify that only the number crossed the boundary in I6–I7.
