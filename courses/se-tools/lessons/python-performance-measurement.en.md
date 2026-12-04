# Measuring performance and profiling

**Outcome.** Measure the report baseline, check how repeatable the timings are, and read a function profile. Keep the raw data for comparison with your own implementation in the next lesson.

**What you need.** The extracted Module 5 starter, PowerShell, a verified Python 3.12 or newer, and a CSV viewer. Run commands from the starter root with `equipment_summary.py` and `measure_equipment.py`.

## Ask a measurable question

The training report counts ready equipment by group. The starter offers two entry points. `summarize_scan` walks all records again for each group, and `summarize_once` currently calls `summarize_scan`. Measure both paths to establish the baseline. In the next lesson you will replace the delegation with your own one-pass count and compare it against these observations. Identical records must produce the same groups and counts, including a group with zero ready units.

**Elapsed time** expresses how long an operation takes. **Profiling** shows where calls and time are spent. A **regression check** verifies that results still match. Confirm equivalence before comparing measurements. Tests for empty input, zero counts, and group order can catch a contract change.

```mermaid
flowchart TD
    accTitle: Checks before and after a measurement
    accDescr: Both variants use one prepared dataset. Results are checked across repeated measurements, while profiling runs separately.
    A["Prepare identical records"] --> B["Compare the results"]
    B --> C["Repeat timings for both functions"]
    B --> D["Capture separate profiles"]
    C --> E["Compare medians"]
    D --> F["Inspect calls and function times"]
```

## Isolate the operation and repeat the measurement

`perf_counter_ns()` returns a high-resolution clock reading in nanoseconds. The difference between two readings represents elapsed time. The script builds the input and computes the expected result before timing. It compares outputs after stopping the timer. File I/O, dataset preparation, cProfile, and tracemalloc stay outside the timed interval. Both functions run once for each size before measurement, and their order alternates across rounds. [Python performance counter](https://docs.python.org/3.12/library/time.html#time.perf_counter_ns)

Open PowerShell in the starter root. In a new terminal set `$workspaceInterpreter` to the verified executable path from Module 1. If `measurement-first` already exists, choose a new directory and use its name consistently in the following commands. Expect two passing summary tests and a message reporting 36 measurements.

```powershell
& $workspaceInterpreter -B -m unittest -v test_training.EquipmentSummaryTest
& $workspaceInterpreter -B './measure_equipment.py' './measurement-first' --sizes 4000 16000 --groups 80 --repeats 9
Import-Csv -LiteralPath './measurement-first/measurements.csv' | Group-Object records,implementation | Select-Object Name,Count
$report = Get-Content -Raw -LiteralPath './measurement-first/report.json' | ConvertFrom-Json
$report.comparisons | Select-Object records,same_result,median_elapsed_ns | ConvertTo-Json -Depth 5
```

Two sizes of 4,000 and 16,000 records, 80 groups, two implementations, and nine repeats of each produce 36 data rows. Each of the four size and implementation combinations has nine observations. `round` is the round number for that size. `elapsed_ns` is measured in nanoseconds. Divide by 1,000,000 to obtain milliseconds. Compare the **median**, the middle value of the ordered measurements, and look at the spread before generalizing.

| Records | Groups | Repeated scan median, ms | Single pass median, ms |
| --- | --- | --- | --- |
| 4,000 | 80 | 18.3080 | 0.4692 |
| 16,000 | 80 | 79.8333 | 1.8594 |

The table comes from a separate verification run using the completed one-pass implementation on Windows with CPython 3.12.16. In the downloaded starter, `one_pass` names the future implementation. Both paths currently run repeated scans. Expect the same amount of work, with some elapsed-time variation. Keep your own baseline CSV. The next lesson lets you implement the improvement before opening the worked reference.

## Read the profile separately from elapsed time

`cProfile` records statistics for function calls. `pstats` sorts and displays them. **Own time** counts time spent in the function body excluding its subcalls. **Cumulative time** also counts work in subcalls. Use `ncalls` to examine the structure of work. For recursive functions, the slash separates total and primitive call counts. [Python profilers](https://docs.python.org/3.12/library/profile.html)

```mermaid
flowchart LR
    accTitle: Two kinds of time in a function profile
    accDescr: Own time belongs to the running function body. Cumulative time includes own time and work in called functions.
    A["summarize_scan"] --> B["Builds the group set"]
    A --> C["Calls sum and a predicate"]
    B --> D["Own time"]
    B --> E["Cumulative time"]
    C --> E
```

Run a separate starter profile for 4,000 records. The data is created before the profiler starts. For each function, print the table sorted by cumulative time. Both starter profiles should show 320,000 calls to `is_ready_in_group`. In the second profile, look for the nested `summarize_scan` call from `summarize_once`. Instrumentation takes time. Use the CSV to compare ordinary elapsed time.

```powershell
@'
import cProfile
import pstats
from equipment_summary import summarize_once, summarize_scan
from measure_equipment import dataset

records = dataset(4000, 80)
expected = summarize_once(records)
for summary in (summarize_scan, summarize_once):
    profiler = cProfile.Profile()
    observed = profiler.runcall(summary, records)
    if observed != expected:
        raise SystemExit("outputs differ")
    print(summary.__name__)
    pstats.Stats(profiler).strip_dirs().sort_stats("cumulative").print_stats(8)
'@ | & $workspaceInterpreter -B -
```

Read `tottime` (own time), `cumtime` (cumulative time), and `ncalls` (call count). The script's JSON fields are `own_seconds`, `cumulative_seconds`, and `calls`. Adding cumulative time across a call chain double-counts work already included by the caller. For 16,000 records and 80 groups, `report.json` shows 1,280,000 predicate calls in each starter path, or `16,000 × 80`. After the next lesson's implementation, the one-pass path will no longer need this predicate.

## Examine assumptions about memory and variation

`traced_python_peak_bytes` reports the peak of traced Python allocations after `tracemalloc` starts. The script constructs the input first. This separate run covers the function's work and its object allocations. RSS is memory the operating system counts as resident for the process. An OS-level measurement is needed to estimate it. Compare Python peaks under the same procedure and document its scope. [Tracing Python memory allocations](https://docs.python.org/3.12/library/tracemalloc.html)

If a repeat gives noticeably different numbers, first check dataset size, group count, repeat count, Python version, and background load. Compare the sample groups, medians, and extreme values. Confirm that `same_result` is `true` in every case. Measurements taken before that check do not establish preservation of the contract.

## Self-check

1. Why do the empty input and zero-count group checks come before elapsed-time comparisons?
2. How many CSV observations result from two sizes, two functions, and nine repeats?
3. What might large `cumtime` and small `tottime` say about a function?
4. Why should you keep time from a cProfile run separate from the CSV median?
5. What evidence do you need to make a claim about the whole process's memory use?

<details>
<summary>Recall the theory</summary>

Elapsed time measures duration. A profile helps explain the structure of work. Call counts test a repeat-work hypothesis with unchanged inputs.
</details>

<details>
<summary>Hint. Count observations by group</summary>

One CSV group contains observations with the same size and implementation. A separate profiling run adds no rows to that group.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Both are boundaries of the summary contract. Different outputs describe different computations.
2. There are 36 rows, nine in each of four groups.
3. Much of its work may be in subcalls. Inspect those calls and their profile.
4. cProfile introduces overhead that depends on the call structure.
5. tracemalloc follows Python allocations. RSS needs a comparable OS-level observation.
</details>

## Practice

### Build a table from the four sample groups

Run the first experiment with the starter. For every group in `measurements.csv`, record the minimum, median, maximum, units, and sample count. Compare your medians with `median_elapsed_ns`. In `report.json`, compare `profiles.scan.functions` and `profiles.one_pass.functions`. Record the `is_ready_in_group` call count for both labels at each size and explain why those counts match.

### Repeat in a new directory

Keep the first directory for comparison. Run the benchmark in a new directory with the same parameters. Check `same_result`, whether the call counts stayed the same, and variation in the medians. Record how elapsed time varies when the amount of work stays the same.

```powershell
& $workspaceInterpreter -B './measure_equipment.py' './measurement-repeat' --sizes 4000 16000 --groups 80 --repeats 9
$first = Get-Content -Raw -LiteralPath './measurement-first/report.json' | ConvertFrom-Json
$repeat = Get-Content -Raw -LiteralPath './measurement-repeat/report.json' | ConvertFrom-Json
$first.comparisons | Select-Object records,same_result,median_elapsed_ns | ConvertTo-Json -Depth 5
$repeat.comparisons | Select-Object records,same_result,median_elapsed_ns | ConvertTo-Json -Depth 5
```

### State a conclusion with limits

Include the baseline conditions and observations: dataset size, group count, number of repeats, both medians, and at least two checks that support your conclusion. If you compare `traced_python_peak_bytes`, label what the tool observed. Keep both CSV and JSON reports for evaluating your implementation in the next lesson.

<details>
<summary>Hint 1. Establish comparability first</summary>

Start by grouping CSV rows by `records` and `implementation`. Confirm nine observations, the same parameters, and `same_result`. Then compare medians and calls.
</details>

<details>
<summary>Hint 2. Connect the profile to the loop</summary>

How many times does the group-match predicate run during one full scan? How many scans does `summarize_scan` make?
</details>

<details>
<summary>Compare with an example after trying</summary>

For 16,000 records and 80 groups, both starter paths make 1,280,000 predicate calls and return the same summary. The times can differ because the second includes a short wrapper and both are affected by the environment. The 1.8594 ms median in the table comes from the completed single-pass verification run. Compare it with your own work after the next lesson's implementation, allowing for your environment's timing.
</details>

### Transfer

Choose a simple report, such as counts of checked-out books by branch. Define a testable question, a synthetic dataset, an equality check for two implementations, and the operation to time. Design a case that would show the new version dropping a group with zero events.
