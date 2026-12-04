# M5 teaching kit

Extract the kit into a separate directory and open it in PowerShell. Use the path to Python 3.12 or later verified in Module 1 as `$workspaceInterpreter`. Read `lab-brief.md` first. The kit uses synthetic values and the Python standard library.

```powershell
& $workspaceInterpreter -B './debug_report.py'
& $workspaceInterpreter -B -m unittest -v test_training.py
& $workspaceInterpreter -B -m pdb './debug_report.py'
```

In the starter, the value with spaces selects `review`. Set the conditional breakpoint `b debug_report.py:8, raw != raw.strip()` and use `c`. Inspect `where` and `p raw`. Use `r` to reach the return and `retval` to inspect it. Quit with `q`. Edit your own copy and rerun the tests.

```powershell
& $workspaceInterpreter -B './measure_equipment.py' './measurement-first'
```

The starter delegates `summarize_once` to the original group scans. Record this control first. Implement one pass, then rerun the same measurement into `measurement-after`. The tool keeps previous output folders. Retain the CSV and JSON report. Open the worked reference after trying. Its program includes both edits.

Record the outcome in `analysis-record.md`. An empty CSV is available as `measurements-template.csv`.
