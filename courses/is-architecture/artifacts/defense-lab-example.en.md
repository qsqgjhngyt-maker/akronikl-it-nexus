# Worked defense · Nexus Service Desk

This example shows the baseline architecture and a plan for the change. Build and test your own two-recipient model for the capstone.

## Goal and decision

The workshop must keep requests readable by number during provider failure. The service boundary includes clients, request operations, the store and the dispatch worker. The provider operates independently. Show the [context](../lessons/system-context.en.md), [containers](../lessons/container-responsibilities.en.md) and [components](../lessons/component-boundaries.en.md), then the [failure sequence](../lessons/async-notifications.en.md) and [reconciliation](../lessons/reliability-observability.en.md).

The API responds after committing the request and job together. The worker owns a separate dispatch state. Waiting for the provider before returning a number would expose the main workflow to more provider failures. The cost of separation is operating a queue, diagnostics and reconciliation. [ADR-003](data-lab-example.en.md) records the separate states and [ADR-004](quality-lab-example.en.md) bounds retry and specifies when to reconcile.

## Package map

| Question | Material | Demonstration |
| --- | --- | --- |
| Where are access and data boundaries? | [Trust boundaries](../lessons/trust-boundaries.en.md) and [OpenAPI](workshop-interface.openapi.json) | The coordinator can read the record. The provider receives only the request number |
| What persists and what changes? | [ER](../lessons/data-relationships.en.md), [states](../lessons/request-lifecycle.en.md), [DDL](workshop-m4-schema.sql) | Repair and dispatch have separate lifecycles. Version belongs to the request |
| How do we show a failure? | [I7](interface-lab-example.en.md), [D1 and D4](data-lab-example.en.md), [Q6](quality-lab-example.en.md) | Reconcile a lost acknowledgement, roll back a failed job insert and preserve a newer version |
| Where is the full set? | [Evidence map](workshop-defense-evidence.json) | R1–R10, scoped observations and planned runs |

## Reproduce the defense

Run from the repository root:

```text
node --test courses/is-architecture/artifacts/workshop-m3-model.mjs courses/is-architecture/artifacts/workshop-m4-model.mjs courses/is-architecture/artifacts/workshop-m5-model.mjs courses/is-architecture/artifacts/workshop-m6-review.mjs
```

Show D1 on in-memory SQLite. A failed second insert leaves zero requests and zero jobs. Corrected input leaves one request and one job. Then show Q6 with a scripted outcome. A confirmed receipt leaves the attempt count at one. Q1 yields 5/6 on a synthetic sample against a 90% exercise target. Live performance and server permissions need their own tests.

## Respond to the change

Two recipients affect R7, ADR-003, the data model and retry scope. One job row with two status fields is simple for a fixed pair of recipients. A separate record per recipient supports independent retry limits and makes old dispatches visible. Choose separate records for the trial model. Commit both with the request. Keep registration retry scope unchanged. Agree routing per recipient separately. The existing application payload still carries only the request number.

For the proposed change, test one received acknowledgement and one lost acknowledgement. Expect one request, one accepted dispatch and one pending dispatch. After reconciling the second dispatch, the number of new attempts stays at zero. Failure while creating the second dispatch leaves all three writes uncommitted. Obtain those observations when implementing the change.

## Teaching release and rollback

Build the package and checks from one source revision. On the teaching copy, replay existing scenarios, the two-recipient case and the data check after rollback. Stop the trial if a failed insert leaves only part of the package committed.

Check that the prior build can read retained rows. Use a fixed synthetic dataset. After the snapshot, freeze ordinary writes and keep new test rows in a separate log. For incompatible data, restore the verified snapshot on a teaching copy and separately replay compatible test rows from that log. Reconcile the replayed rows, counts, versions and dispatch states. Treat rollback as unverified if any observation differs from the expected result.
