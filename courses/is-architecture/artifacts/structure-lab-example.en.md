# Worked example · Workshop structure decision

| Option | Clients and rules | Dispatch failure | Cost |
| --- | --- | --- | --- |
| A | Shared layers can host a common check, which every handler must remember to call | Persistence can stay local and independent of sending | Fewer interfaces and a less explicit policy boundary |
| B | Both clients call an operation with shared checks | Persistence keeps a pending job and dispatch runs outside the request | Explicit contracts and a common release |
| C | The request operation stays shared and dispatch belongs to a separate service | Request and event intent commit together. Event delivery and retries need separate checks | More failure modes and operational work |

## ADR-002 · Keep one release with explicit component boundaries

**Status.** Accepted for the teaching model. One team is responsible. R1–R4 require shared lookup and persistence during a temporary dispatch outage.

**Decision.** Choose B. Both clients use the HTTP adapter and request operations. The operations rely on the rules and persistence contract. The SQL adapter implements the contract. The dispatcher reads from its side of the store and calls the provider. [Component map](../lessons/component-boundaries.en.md)

**Consequences.** Shared interfaces have to be maintained. Check repeat registration, dependency directions and dispatch delay. If separate ownership and release needs arise, compare C and test event delivery and repeats.

| Case | Model observation | Reason |
| --- | --- | --- |
| A1 | Both clients follow HTTP → operations → shared rules. With the same access, each finds `R-101`. | R1 |
| A2 | `R-101` and a job are saved. The retry returns the same number. The outage leaves the job pending. On recovery the provider receives the number alone. | R1–R4 |
| A3 | The permitted edges exclude client → table. The HTTP path preserves the shared check. | API boundary |
| A4 | Rules → HTTP creates the cycle HTTP → operations → rules → HTTP. Keep translation in the HTTP adapter to preserve direction. | Transport-independent rules |

These observations follow from walking through the model. Network failure handling and independent releases require implementation tests.
