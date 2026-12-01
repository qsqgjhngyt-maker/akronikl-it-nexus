# How to verify architecture quality

**Outcome.** Turn “requests open quickly” into a scenario with a measurable outcome. Start with [the atomicity check](atomic-updates.en.md) and [the workshop brief](../workshop-quality-case.en.md).

## Start with what a user observes

An employee submits a request and receives a number. The coordinator opens the record immediately. If the interface returns a number but the record cannot be read, the workshop still cannot act on the request. Measure the journey through successful readback. One server response is only part of this journey.

A **quality attribute** describes how the service performs its work. A testable scenario specifies the source of an event, the event, the conditions, the affected part of the system, the expected response and a response measure. In R8 an employee submits a well-formed request during the given window. The expected response is a number and a saved record the coordinator can read. The measure is the share of attempts that finish within 200 ms.

## Separate the indicator from the objective

An **SLI** is an observed service-level indicator. Here the numerator counts eligible attempts that return a number and complete readback within 200 ms. The denominator is all eligible attempts in the window. An **SLO** is a service-level objective for that indicator. The lab target is at least 90%. A storage failure remains in the denominator. A request that cannot qualify under the entry rules is outside this sample.

The log contains six eligible attempts with scripted observations. All six records are readable. Times in milliseconds are 75, 100, 120, 150, 200 and 201. The 200 ms attempt counts toward the numerator and 201 ms does not. The result is 5/6, about 83.3%. The lab target is missed even though every record is available. An empty window yields no percentage.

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
<summary>Compare after your attempt</summary>

The denominator stays at six and the numerator drops to four. An empty window yields “no data”. Total elapsed time alone cannot identify the source of delay. Compare registration and readback times, and inspect dispatch age and attempt outcomes separately.

</details>

## Portfolio practice

Add R8 to your project matrix, calculate Q1 and Q2 and propose one more boundary case. Transfer the scenario to room booking. Specify the moment when an instructor can verify that the booking appears in the timetable. [Next lesson · Find the trust boundaries](trust-boundaries.en.md)
