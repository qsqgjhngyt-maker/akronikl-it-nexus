# M4 worksheet · From requirements to a verifiable model

Author, date, document revision and SQLite version: …

Open the [M4 inputs](../workshop-data-model-case.en.md), [M2 process models](../workshop-process-case.en.md) and [M3 baseline](../workshop-specification-case.en.md). Attach your diagrams, DDL and log. Record a prediction before each run. Mark any run you did not execute as not run.

## Scope and data transformation

| Question | Entry |
| --- | --- |
| Whose request is examined and what result is required | … |
| Which data stays within the system and which crosses its boundary | … |
| Which issues remain open or under clarification | … |
| What original row provides an example and where it is stored | … |

| Original fields and rows | Violation or dependency | Transformation and resulting rows |
| --- | --- | --- |
| … | … | … |
| … | … | … |
| … | … | … |

## Model and dictionary

| Entity and field | Meaning and sample value | Type and requiredness | Key, relation or constraint | Source |
| --- | --- | --- | --- | --- |
| … | … | … | … | … |
| … | … | … | … | … |
| … | … | … | … | … |

| Relationship | Minimum and maximum on each side | Enforcement mechanism | Verification |
| --- | --- | --- | --- |
| … | … | … | … |
| … | … | … | … |

## Traceability and CRUD

| Requirement | Technical assignment, SRS and process | Business rule | Field, constraint or service action | Check and evidence |
| --- | --- | --- | --- | --- |
| R1 | … | … | … | … |
| R2 | … | … | … | … |
| R3 | … | … | … | … |
| R4 | … | … | … | … |

| Action | Entity 1 | Entity 2 | Entity 3 | Why these operations |
| --- | --- | --- | --- | --- |
| … | … | … | … | … |
| … | … | … | … | … |
| … | … | … | … | … |

## Verification log

| Check | Starting state and action | Prediction | Observed result and location of evidence |
| --- | --- | --- | --- |
| MD-01 | … | … | … |
| MD-02 | … | … | … |
| MD-03 | … | … | … |
| MD-04 | … | … | … |
| MD-05 | … | … | … |
| MD-06 | … | … | … |
| MD-07 | … | … | … |
| MD-08 | … | … | … |
| MD-09 | … | … | … |

## Change and transfer

| Comparison | Which row or link remains | What is discarded or needs agreement | Next check |
| --- | --- | --- | --- |
| Flat versus normalized model | … | … | … |
| Model change and rollback plan | … | … | … |
| Transfer to a domain of your choice | … | … | … |

State which conclusion applies only to the local SQLite exercise. Name a separate experiment you would need to make a claim about a working service.
