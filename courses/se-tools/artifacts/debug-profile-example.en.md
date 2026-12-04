# Worked record for comparison

The input `" READY "` selected `review`, although the process exited successfully. The stack showed `main → make_summary → normalize_status`. The function returned `' ready '`. Changing the normalization to `raw.strip().lower()` fixed the test. The separate input `several` raised `ValueError` in `int(raw_count)`. All six tests passed after the fix.

| Records | Baseline median, ms | One-pass median, ms | Baseline predicate calls |
| --- | --- | --- | --- |
| 4000 | 18.3080 | 0.4692 | 320,000 |
| 16,000 | 79.8333 | 1.8594 | 1,280,000 |

This was one Windows run using CPython 3.12.16 and nine repeats per size and implementation. Results were equal, including groups with zero ready items. Dataset preparation was outside the timer. The cProfile and tracemalloc runs were separate. Elapsed time varies across environments. The traced Python allocation peak covers only the allocations tracked by tracemalloc. The reference ZIP contains the raw CSV and JSON profile.
