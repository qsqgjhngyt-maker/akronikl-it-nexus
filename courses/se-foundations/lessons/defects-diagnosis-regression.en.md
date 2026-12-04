# Defects, diagnosis and regression

**Outcome.** You will reproduce a defect, distinguish the symptom from its root cause and prove a fix using the test that exposed the fault. You will then check the surrounding scenarios.

After registering a tenth request, the operator searches by the number issued and sees “Request not found.” The nine previous requests were all found. Before editing the program, decide how to test two explanations. The record may have failed to persist, or the search may have used a different number.

## Describe what happened

A **failure** is an observed departure from expected behaviour. Here, search returned `not_found`. A **defect** is a flaw in the program that causes the failure. Its **root cause** is the specific decision, condition or missing check that explains how the defect arose and why the failure repeats. When the screen message is all you have seen, a lost record is still a hypothesis.

A reproducible report lets another developer follow your steps and get the same result. Record the source version, environment, input, initial database state, command sequence, expected result and actual result. If a failure requires earlier actions, those actions and their order belong in the reproduction steps. “Search does not work for me” leaves all this work to the next person.

| Question | What to do | What the check can establish |
| --- | --- | --- |
| Does the record exist? | Compare the issued number with its row in the same training database file | The request persisted if its number and contents agree |
| Does the problem depend on the number? | Search just below and at `R-110` in the same file | The observable boundary matters if the two results differ under the same conditions |
| Does earlier history matter? | Use two requests to compare standalone `UNKNOWN` with rejection followed by `UNKNOWN` | Operation order affects the result if the reported outcomes differ |

Compare program versions using separate fresh files prepared with the same scenario. When repeating a search, open the same file in another process. Separate files remove data left by earlier runs. A new process tests whether the record survives reopening.

## Find the cause

Follow one identifier through registration output, the search argument, the actual lookup key and the result. The stored row and a `not_found` result can both exist in the teaching copy. If the evidence agrees up to the command argument and diverges afterwards, narrow the investigation to how the number is transformed and how the lookup is performed. For each hypothesis, write down which observation would disprove it.

Another kind of failure begins with inputs that look identical. Under `R2`, descriptions are compared exactly. Make the trailing space visible in a code representation such as `"Noise "`, then check the row after the conflict. Counting rows alone misses an incorrect `replay`; you also need the reported status and evidence that the original description stayed intact.

For the sequence rejection → `UNKNOWN`, keep three values separate: the command response, the latest history record and the dispatch task's `PENDING` state. If history stores `UNKNOWN` while the response repeats the earlier rejection, trace how the response is formed. Changing `PENDING` would conceal the symptom and break agreed behaviour.

## Assess severity and priority

Severity captures the impact of a failure when it occurs. Priority captures how soon to act, taking frequency, deadlines, workarounds and dependencies into account. Repairing search before a demonstration with a batch of requests is reasonable. A demonstration with one request is less likely to trigger the problem, but an operator holding an unreadable request number experiences the same impact.

For M4-D03, consider the decision an operator might make after seeing a confirmed rejection in place of an unknown outcome. In the teaching copy, the immediate impact is an incorrect decision based on a report. If the system later sends real notifications, assess that impact against the new contract.

## Go from red to proven

```mermaid
flowchart TD
    accTitle: Engineering workflow for fixing a defect
    accDescr: Reproduce the failure, prove it with a new test, fix its cause, then rerun the target test and the regression checks
    A["Failure with reproduction conditions"] --> B["Expected behaviour from the requirement"]
    B --> C["RED: the test fails for the observed reason"]
    C --> D["Smallest fix at the root cause"]
    D --> E["GREEN: the same test passes"]
    E --> F["REGRESSION: previously working scenarios"]
    F --> G["Report with versions and results"]
```

A red result is a failure of the assertion you deliberately added. If Python will not start, an import is missing or the file still contains earlier test data, repair the setup first. Rerun the same test after changing the program. Replacing the expected value or deleting an awkward assertion destroys the comparison.

A regression is a new failure in something that worked before the change. After fixing search, check existing and absent numbers, both sides of the boundary and a reopened file. After fixing comparison, check the conflict and exact replay with the original number. After fixing the response, check both standalone observations and their sequence. The 15 M3 checks protect the earlier agreements, including persistence, rollback and provider projection. They support the observations they exercised and help locate remaining gaps.

## Self-check

1. A response to `find R-110` says `not_found`. What two independent observations would distinguish a missing row from a faulty lookup?
2. What must the reproduction include when standalone `UNKNOWN` is correct but the response is wrong after a known rejection?
3. Which parts of the test must remain the same between RED and GREEN? Why does a missing module error fail to prove the search defect?
4. Why does “the database still contains one request” fall short for a same-key conflict caused by one additional space?
5. Your new lookup test passes after the fix, but searching for a genuinely absent number now returns the first record. What happened, and what should you do with the defect report?

<details>
<summary>Recall the theory</summary>

A symptom records the observation. A hypothesis offers an explanation. To tell them apart, change one condition and preserve the initial database, operation order and exact input.
</details>

<details>
<summary>Hint. Find an independent observation</summary>

For each question, consider where the relevant fact survives independently of the command response. Find two neighbouring scenarios and identify one you still need to run after a successful fix.
</details>

<details>
<summary>Compare answers after your attempt</summary>

1. Independently check the stored row for the issued number in the same file, then run `find` for that number in another process.
2. Record the initial state, a `REJECTED_BEFORE_ACCEPTANCE` observation for the same request, then `UNKNOWN`. Compare the response, history and dispatch task state.
3. Preserve the test, input, database setup, command and expectation. A setup error shows the desired behaviour was never reached.
4. An incorrect replay can also leave one row. Assert `key_conflict`, absence of a new number and exact preservation of the original description.
5. This is a search regression. Keep the fix under review, add an absent-number check and continue investigating until both cases pass.
</details>

## Practice

Reproduce M4-D01 in a separate teaching copy of Service Desk. Establish whether the tenth request exists in the file, then check which number the search receives. Record the expected and actual results before editing.

### Write reproduction steps

Open the [workshop case](../workshop-quality-case.en.md). Start with a fresh training database. Record the conditions for two numbers issued by successful registrations. Compare search output for the ninth and tenth requests. Add a control that searches for a number absent from the file. Specify which assertion should fail on the starter.

### Test a hypothesis

Find the first layer where the issued, received and looked-up numbers diverge. Describe a minimal correction and neighbouring regression cases. Assess severity and priority separately by explaining the operator's experience and when the fix is needed before checking a batch of requests.

<details>
<summary>Hint 1. Follow the number across each boundary</summary>

Start with the issued number, check its row in the same file and compare the command argument with the value actually used to read the database.
</details>

<details>
<summary>Hint 2. Compare neighbouring numbers that exist</summary>

The ninth request gives you a working case right before the boundary. Add a search for an unused number to ensure the change still recognises a missing request.
</details>

<details>
<summary>Compare with a worked example after your attempt</summary>

In a fresh file, show `found` for the saved ninth request. In M4-D01, the reported new `R-110` exists in the same file but the starter replies `not_found`. A mismatch between the lookup key and the original number identifies the cause. Forwarding the exact number should restore `found` for `R-110` and preserve `not_found` for an unused number. Compare the structure with the [worked evidence report](../artifacts/quality-lab-example.en.md).
</details>

### Transfer

A lab's sample label with the first number of a new batch no longer appears in the catalogue. Use synthetic data to describe the last existing number in the previous batch, the first of the new batch and an absent number. Name an independent source of evidence that the record persisted and an observation that would disprove data loss.
