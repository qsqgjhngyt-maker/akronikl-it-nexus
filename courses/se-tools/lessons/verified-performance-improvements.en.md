# Engineering optimization and regression checks

**Outcome.** Verify a fix for the teaching defect, locate repeated work in a profile, change the algorithm while preserving its contract, and write a report with your own before and after measurements.

**What you need.** A separate copy of the Module 5 starter kit, PowerShell, and a verified Python 3.12 or later. The lab uses the Python standard library. VS Code can help you read and compare files.

## Decide what must remain unchanged

Optimize the summary once you can check its result. **Functional equivalence** means that both implementations produce the same summary for the same input. Here, each record pairs a group with a readiness flag. The summary contains every group present in the input, including groups with zero ready items. Group names appear in sorted order, and empty input returns an empty dictionary.

The kit contains two tasks. In `debug_report.py`, status `" READY "` incorrectly takes the `review` branch. In the starter `equipment_summary.py`, both implementations still scan records repeatedly. First demonstrate the cause and fix the branch. Then reduce the repeated work in the summary and verify its result.

| Evidence | What it confirms |
| --- | --- |
| The same input and tests after the change | The case with spaces is handled, and the other checked rules still hold |
| Matching summaries and group order | Both implementations produce the same result |
| Call count for `is_ready_in_group` | Readiness was checked repeatedly for each record and group combination |
| A timing series without the profiler | The measured time changed in this environment on this input |

```mermaid
flowchart TD
    accTitle: How to verify the effect of a change
    accDescr: Rerun tests and check that results match. Compare the function profiles and timing series. Record the observation and its limits.
    S["Record input, versions, and expected result"] --> R["Rerun tests and compare summaries"]
    R --> P["Compare function profiles"]
    P --> T["Compare timing series"]
    T --> F["Record the observation and its limits"]
```

## Explain the repeated work

The original `summarize_scan` first collects the group names. For each group it then scans every record again. With 80 groups and 4,000 records, the predicate runs 320,000 times. With 16,000 records and the same groups, it runs 1,280,000 times. Check these figures in the `scan` profile. The starter `summarize_once` calls the original function as a placeholder. The `one_pass` label in the CSV names the intended implementation. Use the profile to see what it actually does.

An alternative keeps the ready count for each group name. Each record updates just its own group's counter. Store a group with zero even when its first record is unready. After reading the records, sort the resulting pairs by group name. This leaves one pass over the records and a separate sort of the groups.

```mermaid
flowchart TD
    accTitle: Each record updates one group
    accDescr: Read the group and readiness flag. Start its count at zero, add one for a ready record, and sort the groups at the end.
    A{"Any unread record?"} -->|Yes| B["Find or create the group counter"]
    B --> C{"Is the record ready?"}
    C -->|Yes| D["Add one"]
    C -->|No| E["Keep the count"]
    D --> A
    E --> A
    A -->|No| G["Sort groups and return the summary"]
```

Trace `("B", False), ("A", True), ("A", False)` by hand. B stays at zero after the first record. A receives one ready item across its two records. The resulting pairs come in the order A, then B. Reordering the input preserves that result. Check empty input separately.

## Compare the series and their limits

For each size, `dataset` generates one input in advance. Both implementations receive that same input. Dataset preparation and result comparison happen outside the timer. The implementation order alternates. The script records nine individual measurements for each size and implementation. The **median** is the middle value when the nine observations are sorted. `elapsed_ns` is in nanoseconds. Divide by 1,000,000 to obtain milliseconds. [Python performance counter](https://docs.python.org/3.12/library/time.html#time.perf_counter_ns)

In `report.json`, `median_elapsed_ns` comes from the series without the profiler. The `profiles` section comes from separate `cProfile` runs processed with `pstats`. `calls` is the call count. `own_seconds` covers time within the function itself, and `cumulative_seconds` includes functions it calls. Compare ordinary medians and use profiles to explain the work. The allocation peak in `traced_python_peak_bytes` refers to Python allocations observed by `tracemalloc`. Full process memory requires a separate measure. [Python profilers](https://docs.python.org/3.12/library/profile.html), [tracemalloc documentation](https://docs.python.org/3.12/library/tracemalloc.html)

If the profile shows fewer calls and the medians are close, recheck the input, interpreter, and variation across repeats. Read `measurements.csv` and record which conclusions the evidence supports. Check that results match separately. Faster execution with a wrong summary does not satisfy the lab criteria.

## Self-check

1. Both variants return an empty dictionary for empty input. How else would you verify zero totals and group order?
2. What repeated work goes away with one pass? How many times does the original implementation call `is_ready_in_group` for 4,000 records and 80 groups?
3. Why is it invalid to compare `profile_seconds` for one algorithm with a regular median for the other?
4. The summaries match and the call count fell, but the medians are close. What can you conclude and what evidence should you keep?
5. Where is the peak of observed Python allocations recorded? Does it support a conclusion about full process memory?

<details>
<summary>Review the idea</summary>

Tests specify a contract you can verify. A profile explains where the work happens. A series of runs on identical input shows how timing changes in the chosen environment.
</details>

<details>
<summary>Hint. Match conclusions to evidence</summary>

Check what the summary returned, how often the predicate ran, and where the timings came from. For memory, state the scope of the tool separately.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Check that a group without any ready items is present and that group order is preserved after reordering the inputs.
2. Scanning all the records for each group goes away. The original count is 80 × 4,000, or 320,000.
3. The profiler adds overhead. Draw timing conclusions from measurements collected in the same mode.
4. The predicate call count fell. A time improvement is still indistinguishable. Keep the input parameters, both profiles, raw series, and environment details.
5. `traced_python_peak_bytes` appears in each implementation profile in `report.json`. Full process memory needs a different metric.
</details>

## Lab

Debugging and performance investigation of a software project. Download the Module 5 starter in the materials section, extract it to a new training folder, and open PowerShell at its root. Keep the original archive for comparison. Use the brief and the editable report before opening the worked example.

[Open the lab brief](../workshop-debug-profile-case.en.md)

[Open the editable engineering report](../artifacts/debug-profile-template.en.md)

### Collect the baseline evidence

Set `$workspaceInterpreter` to the full path to your verified Python from Module 4. Check the folder and run these commands. If a script or test cannot be found, locate the folder containing the starter files first.

```powershell
Get-Location
Test-Path -LiteralPath './debug_report.py' -PathType Leaf
Test-Path -LiteralPath './measure_equipment.py' -PathType Leaf
Test-Path -LiteralPath './test_training.py' -PathType Leaf
& $workspaceInterpreter -B --version
& $workspaceInterpreter -B './debug_report.py' ' READY '
& $workspaceInterpreter -B -m unittest -v test_training.py
$LASTEXITCODE
```

Record `review`, zero ready out of three, and one expected failure out of six tests. Its name is `test_spaces_and_case_are_normalized`. If more tests fail or the tests cannot load, investigate that first.

Run the baseline experiment before changing the algorithm. The script creates a new directory. If `measurement-first` exists, choose a new name and use it in the later commands. Keep `measurements.csv` and `report.json`. Expect 36 sample rows in the CSV excluding its header, from 2 sizes × 2 implementations × 9 repeats.

```powershell
& $workspaceInterpreter -B './measure_equipment.py' './measurement-first' --sizes 4000 16000 --groups 80 --repeats 9
(Import-Csv -LiteralPath './measurement-first/measurements.csv').Count
```

### Prove the cause and fix the defect

Start `pdb` in the same folder. Line 12 contains `normalized = normalize_status(raw)`. If your earlier edits shifted the lines, find this assignment and use its current number. Record the input, current frame, returned value, and condition result. [Python pdb manual](https://docs.python.org/3.12/library/pdb.html)

```powershell
& $workspaceInterpreter -B -m pdb debug_report.py
```

Enter the commands one at a time at the `(Pdb)` prompt. `s` steps into the called function, `r` advances to its return, `n` steps to the next line, and `q` exits the session.

```text
b debug_report.py:12, raw != raw.strip()
c
where
p raw
s
n
r
retval
n
p normalized == "ready"
q
```

A separate run with quantity `several` raises an exception. Match the final traceback message to the `make_summary` frame where `int(raw_count)` runs.

```powershell
& $workspaceInterpreter -B './debug_report.py' 'ready' 'several'
$LASTEXITCODE
```

Fix only the status normalization in your copy of `debug_report.py`. Rerun the original input and all six tests. Expect `ready` with three ready items and six passing tests. Explain why an invalid quantity still raises an exception.

```powershell
& $workspaceInterpreter -B './debug_report.py' ' READY '
& $workspaceInterpreter -B -m unittest -v test_training.py
$LASTEXITCODE
```

### Implement one pass and verify the contract

Keep `summarize_scan` as the unchanged reference. In `summarize_once` replace the placeholder call to the original function with your own counting loop. Write down how the dictionary changes after each of the three records in the example. Implement that rule and return the groups in sorted order. Rerun the same tests. If a group with zero ready items disappeared or the order changed, fix the summary before timing it.

```powershell
& $workspaceInterpreter -B -m unittest -v test_training.py
$LASTEXITCODE
```

### Rerun the experiment and record your conclusion

Run the same parameters on the same Python and use a new directory name. For each input size, compare `one_pass` before and after. Use the unchanged `scan` as a control for the conditions. Report medians in one unit, the presence and count of predicate calls, result equality, and test results. Keep both CSV files. Record the Python version, system, architecture, sizes, number of groups, repeat count, and observed limitations.

```powershell
& $workspaceInterpreter -B './measure_equipment.py' './measurement-after' --sizes 4000 16000 --groups 80 --repeats 9
(Import-Csv -LiteralPath './measurement-after/measurements.csv').Count
$first = Get-Content -Encoding UTF8 -Raw -LiteralPath './measurement-first/report.json' | ConvertFrom-Json
$after = Get-Content -Encoding UTF8 -Raw -LiteralPath './measurement-after/report.json' | ConvertFrom-Json
$first.comparisons | ConvertTo-Json -Depth 9
$after.comparisons | ConvertTo-Json -Depth 9
```

Your report should let another learner reproduce the original mismatch, see its cause in the stack, distinguish the separate exception, check the fix, recreate the input, and get matching summaries. Draw the conclusion from what you measured. There is no minimum speedup to pass the lab.

<details>
<summary>Hint 1. Follow the input to the observation</summary>

Compare `raw` with `normalized` and record the condition's result. After fixing it, check the input with spaces and plain `ready`. In the original profile, compare `is_ready_in_group` calls with the record and group counts.
</details>

<details>
<summary>Hint 2. Keep the group with zero</summary>

Create a dictionary entry the first time you see a group. Increment its counter for a ready item. Sort the pairs after the pass and try an input where one group has no ready records.
</details>

<details>
<summary>Compare with the worked example after trying</summary>

In the original copy the debugger shows `' READY '` as input and `' ready '` on return. The fix makes the input with spaces take the same branch as `ready`. With one pass, the profile of this path contains no `is_ready_in_group` calls. The original control still shows 320,000 and 1,280,000 at the two sizes. Use the medians from your own files. [Open the completed report example](../artifacts/debug-profile-example.en.md)
</details>

### Transfer

Create a synthetic book loan summary from pairs of departments and loan flags. Add a department with no loans, shuffle the records, and check order, zero totals, and matching results from both implementations. Time a short series on identical input. Describe your observation and identify conclusions that need a further check.
