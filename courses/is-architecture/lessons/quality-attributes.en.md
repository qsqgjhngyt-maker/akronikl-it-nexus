# How to verify architecture quality

**Outcome.** Turn “requests open quickly” into a scenario with a measurable outcome. Start with [the atomicity check](atomic-updates.en.md) and [the workshop brief](../workshop-quality-case.en.md).

## Start with what a user observes

An employee submits a request and receives a number. The coordinator opens the record immediately. If the interface returns a number but the record cannot be read, the workshop still cannot act on the request. Measure the journey through successful readback. One server response is only part of this journey.

A **quality attribute** describes how the service performs its work. A testable scenario specifies the source of an event, the event, the conditions, the affected part of the system, the expected response and a response measure. In R8 an employee submits a well-formed request during the given window. The expected response is a number and a saved record the coordinator can read. The measure is the share of attempts that finish within 200 ms.

## Separate the indicator from the objective

An **SLI** is an observed service-level indicator. Here the numerator counts eligible attempts that return a number and complete readback within 200 ms. The denominator is all eligible attempts in the window. An **SLO** is a service-level objective for that indicator. The lab target is at least 90%. A storage failure remains in the denominator. A request that cannot qualify under the entry rules is outside this sample.

The log contains six eligible attempts with scripted observations. All six records are readable. Times in milliseconds are 75, 100, 120, 150, 200 and 201. The 200 ms attempt counts toward the numerator and 201 ms does not. The result is 5/6, about 83.3%. The lab target is missed even though every record is available. An empty window yields no percentage.

## Rebuild the Q1 calculation from the log

In Q1 the window is already fixed. Before using any timing, check whether the attempt belongs to that window and whether the request was eligible. Then check whether the service returned a number and readback succeeded within 200 ms. A request without registration permission is outside the sample even when the denial is quick. An internal failure on a valid request stays in the sample because it was a request the service should have handled.

| Attempt | End-to-end time, ms | Record readable | Count in the numerator |
| --- | --- | --- | --- |
| 1 | 75 | Yes | Yes |
| 2 | 100 | Yes | Yes |
| 3 | 120 | Yes | Yes |
| 4 | 150 | Yes | Yes |
| 5 | 200 | Yes | Yes, the threshold is inclusive |
| 6 | 201 | Yes | No, beyond the threshold |

```mermaid
xychart-beta
    title "Q1 · Modelled registration and readback times"
    x-axis "Eligible attempt number" [1, 2, 3, 4, 5, 6]
    y-axis "Time, ms" 0 --> 240
    bar [75, 100, 120, 150, 200, 201]
    line [200, 200, 200, 200, 200, 200]
```

The bars are the six synthetic timings and the line is the 200 ms threshold. At this scale 200 and 201 look almost the same, so use the table to decide close cases. Divide five good attempts by six eligible ones and compare 83.3% with the 90% objective. The chart gives no measurement of a live service.

### Check whether dropping failures would improve only the report

Change the third response to an internal error at 120 ms. Before reading on, recalculate both parts of the fraction. A quick failure cannot meet R8 when the record remains unreadable. The result is 4/6 ≈ 66.7%. Dropping the row would report 4/5 = 80% even though no record opened any faster. Decide eligibility from the input and check the outcome separately.

## Choose a change and evidence for it

Compare a response that waits for the provider with one that returns the number after committing the request and job together, leaving sending to the worker. During provider failure, the second option lets the coordinator read the record. The team must now monitor the queue. Collect separate observations for readback and the age of unresolved dispatches. The R8 threshold covers the registration and readback path.

## Self-check

1. What happens to the numerator and denominator if the 120 ms attempt fails internally instead of producing a readable record?
2. Which result belongs in an empty eligible window?
3. What extra observations do you need to attribute a delay to the provider given only end-to-end times?

<details>
<summary>Recall the model</summary>

Write down eligibility, whether the intended result occurred and whether it met the threshold. To diagnose the cause, distinguish events at the component boundaries.

</details>

<details>
<summary>Hint 2 · Check the numerator</summary>

A failed eligible request stays in the denominator alone. A request outside the sample changes neither part of the fraction.

</details>

<details>
<summary>Compare after your attempt</summary>

The denominator stays at six and the numerator drops to four. An empty window yields “no data”. Total elapsed time alone cannot identify the source of delay. Compare registration and readback times, and inspect dispatch age and attempt outcomes separately.

</details>

## Portfolio practice

### Assignment and inputs

Add R8 to your project matrix, calculate Q1 and Q2 and propose one more boundary case. Transfer the scenario to room booking. Specify the moment when an instructor can verify that the booking appears in the timetable.

The booking system has a teaching threshold of 300 ms and an objective of 75%. There are four eligible attempts: a booking appears in 240, 300 and 305 ms, and the fourth attempt fails internally at 100 ms. A fifth attempt is denied for lack of permission. Defend your conclusion about the window. Check that you defined when observation starts and ends, justified how each row counts, and reported both the resulting share and the objective.

### What to prepare

An R8 card and a separate booking-window table. For each attempt, record its input, eligibility, result visibility, duration, and contribution to the numerator and denominator. Mark the supplied values as exercise data.

### How to verify

State the measurement boundaries and units. Evaluate the threshold case with the inclusive rule. A failed eligible operation remains in the denominator, and a permission refusal is reported separately.

<details>
<summary>Hint 1</summary>

Fill in only the eligibility column first. Duration and outcome should not change which inputs belong to the window.

</details>

<details>
<summary>Hint 2</summary>

Compare the exact-threshold attempt and the quickly failed attempt separately. Ask whether the user can see the record in each case.

</details>

<details>
<summary>Worked transfer after your attempt</summary>

Start at the instructor's request and stop at successful confirmation that the booking is visible. Two eligible attempts met the threshold. The 305 ms attempt and the internal failure are in the denominator alone. The permission denial is outside the sample. The result is 2/4 = 50%, so the exercise objective was missed.

</details>

[Next lesson · Find the trust boundaries](trust-boundaries.en.md)
