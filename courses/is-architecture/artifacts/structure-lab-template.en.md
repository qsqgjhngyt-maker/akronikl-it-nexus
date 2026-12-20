# Portfolio · Workshop structure decision

Save a copy and use the [change and failure conditions](../workshop-structure-case.en.md).

| Option | Rules shared by clients | Persistence during provider failure | Change and operational cost |
| --- | --- | --- | --- |
| A | … | … | … |
| B | … | … | … |
| C | … | … | … |

Add a component map. Label code dependencies, data flows and the API boundary.

## ADR · Structure choice

- Conditions that affect the decision
- Alternatives considered
- Choice and rationale
- Consequences and risks
- Observable review trigger

## Model walkthrough

| Case | Input | Prediction | Trace and observation |
| --- | --- | --- | --- |
| A1 | A coordinator looks up `R-101` in two clients with the same access | … | … |
| A2 | An employee registers during a provider outage, retries `K-7` with unchanged data and the provider recovers | … | … |
| A3 | The new client proposes direct reads from the request table | … | … |
| A4 | The shared rules propose importing the HTTP adapter | … | … |

Check joint commitment, the provider payload, common access checks and absence of dependency cycles.
