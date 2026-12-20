# Portfolio · Quality, access and failure

Open [rules R8–R10](../workshop-quality-case.en.md). Record whether you use a paper model or the Node.js scenario. Use fictional data throughout.

## Quality scenario and boundaries

| Element | Your description and evidence |
| --- | --- |
| Source, event and conditions | … |
| Affected part and expected response | … |
| Indicator, window, numerator, denominator and target | … |
| Who may read the record and who receives the notification | … |
| Model log fields and response on denial | … |
| Signal for old pending work and operator action | … |

## Prediction and log

| Case | Input | Prediction | Observation and requirement |
| --- | --- | --- | --- |
| Q1 | Six eligible registration and readback journeys take 75, 100, 120, 150, 200 and 201 ms. One additional caller may not register. | … | … |
| Q2 | Replace the result at 120 ms with an internal failure. Then check an empty window separately. | … | … |
| Q3 | An employee and the coordinator ask for the same record. Compare responses and the full field list in the log. | … | … |
| Q4 | Two explicit rejections before acceptance are followed by a received acknowledgement. Record times, dispatch fields and repair state. | … | … |
| Q5 | Three explicit rejections. Compare unresolved dispatch age at minutes 19 and 20. Model an empty queue and unavailable observations separately. | … | … |
| Q6 | No acknowledgement reached the sender on the first attempt. What happens to the next attempt? Compare reconciliation that yields no new information with a confirmed receipt. | … | … |

Record the context, decision, alternative and review trigger. For Q6, state what the operator checks and where a delay may remain. In the conclusion, separate observations on the model clock from the evidence a running service would need.

## Assessment criteria

- The log includes a prediction and observable result for every scenario. Q1 and Q2 name the numerator, denominator and meaning of an empty sample.
- The read denial includes the access outcome and the observed log fields. Dispatch carries the single application field allowed in OpenAPI.
- Q5 and Q6 distinguish reaching the retry limit from uncertainty. A confirmed receipt completes the job without another send.
- Compare the incident with [D3 and D4](data-lab-example.en.md). Identify observations that distinguish provider failure, loss of data integrity and a version conflict.
