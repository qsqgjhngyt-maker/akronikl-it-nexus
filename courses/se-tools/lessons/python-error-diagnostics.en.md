# Diagnosing errors and exceptions

**Outcome.** Distinguish incorrect output, an exception, and a launch failure. Locate a failure in a traceback and write a minimal diagnostic record that another developer can use to reproduce it.

**What you need.** Familiarity with `pdb` from the first lesson, the extracted Module 5 starter, PowerShell, and a verified Python 3.12 or newer. Run the examples with the synthetic training values.

## Separate three kinds of symptoms

Record the exact command, working directory, input, expected behavior, observed result, and exit code. One program can exhibit different problems. In the `debug_report.py` starter, input `" READY "` with quantity `"3"` produces the incorrect `review` branch and exit code 0. The requirement calls for `ready` and three ready units. Quantity `"several"` with status `"ready"` raises an exception before the branch decision. A file path failure is another case and occurs before the program starts.

Open PowerShell at the root of the extracted starter. In a new terminal set `$workspaceInterpreter` to the full path of the verified Python from Module 1. Expect `True` from the file check. Keep the quotes around the status with spaces. Record each exit code before the next command replaces it.

```powershell
Get-Location
Test-Path -LiteralPath './debug_report.py' -PathType Leaf
& $workspaceInterpreter -B './debug_report.py' ' READY ' '3'
$LASTEXITCODE
& $workspaceInterpreter -B './debug_report.py' 'ready' 'several'
$LASTEXITCODE
& $workspaceInterpreter -B './debug_report.py' 'ready' '3'
$LASTEXITCODE
```

| Input or condition | Observation | First check |
| --- | --- | --- |
| `' READY ' '3'` with the starter | Code 0, JSON with `review` and `ready: 0` | Trace the value of `normalized` |
| `'ready' 'several'` | Code 1, no final JSON, `ValueError` on stderr | Find the quantity conversion |
| `'ready' '3'` | Code 0, JSON with `ready` and `ready: 3` | Keep this as a successful control |
| The relative path points to a missing file | Python reports that it cannot open the file | Check the current directory and path |

```mermaid
flowchart TD
    accTitle: Choosing the next step from the observed symptom
    accDescr: Check that the script is available, then distinguish an exception from a program result.
    A["Record command and expectation"] --> B{"Training file found?"}
    B -->|No| C["Check directory and path"]
    B -->|Yes| D{"Did an exception occur?"}
    D -->|Yes| E["Read the traceback"]
    D -->|No| F["Compare JSON and inspect the branch"]
```

## Read the traceback from the cause to the caller

An **exception** signals a problem during execution. A **traceback** lists frames that lead to the exception. The last line in this example includes the `ValueError` type and a description. The closest frame points to `make_summary` and `quantity = int(raw_count)`. Above it, `main` passes in the value. The line with `print` shows the caller. The conversion of `several` to an integer is the operation to investigate.

Record the file, functions, and lines of your starter. Numbers can move after edits. Begin with the last line and the nearest frame of your own code, then trace the argument back to the input. The quantity error also occurs after status normalization is fixed. Keep it as a separate control. [Python errors and exceptions](https://docs.python.org/3.12/tutorial/errors.html)

```mermaid
flowchart TD
    accTitle: How the quantity reaches the exception
    accDescr: main receives the text argument, make_summary calls int, and the exception propagates through the stack before the final print.
    A["main: argument several"] --> B["make_summary: raw_count"]
    B --> C["int(raw_count)"]
    C --> D["ValueError"]
    D --> E["Traceback on stderr"]
```

## Separate diagnostic logs from program results

A **log** records events from a run and reasons for decisions. Use `INFO` for an important ordinary event and `WARNING` for a handled condition that needs attention. In a program like this, send the result JSON to stdout and the default `logging` stream to stderr. Record a stable event name, a synthetic case identifier, and the selected branch. Exclude tokens, account contents, personal paths, and raw user strings. Even the `ValueError` message can include the input value. [Python logging guide](https://docs.python.org/3.12/howto/logging.html)

Run the example at the starter root. It is passed to the interpreter as a separate script, so the original file stays intact. A focused handler catches the `ValueError` from `make_summary`, records a fixed event, and gives the example exit code 2. This is the code selected by the teaching example. The earlier unhandled error in the original program had code 1. Look for `event=quantity_invalid` and the absence of final JSON.

```powershell
@'
import json
import logging
from debug_report import make_summary

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
logger = logging.getLogger("training.summary")

def run(case, count):
    try:
        result = make_summary("ready", count)
    except ValueError:
        logger.warning("event=quantity_invalid case=%s", case)
        return 2
    logger.info("event=summary_created case=%s branch=%s", case, result["branch"])
    print(json.dumps(result, sort_keys=True))
    return 0

raise SystemExit(run("invalid-quantity", "several"))
'@ | & $workspaceInterpreter -B -
$LASTEXITCODE
```

## Check the working directory

A script-open failure happens before `main` and before any program branch. Check `Get-Location`, the relative path, and the filename. Go to the starter's parent directory, run `Test-Path`, and proceed only when it returns `False`. If the parent contains a file with the same name, return and choose another known empty training directory. `finally` returns you to the original directory when the block exits. [Python paths and command-line options](https://docs.python.org/3.12/using/cmdline.html)

```powershell
Push-Location ..
try {
    Test-Path -LiteralPath './debug_report.py' -PathType Leaf
    & $workspaceInterpreter -B './debug_report.py' 'ready' '3'
    $LASTEXITCODE
} finally {
    Pop-Location
}
```

## Self-check

1. When can exit code 0 accompany a broken contract?
2. Which Python frame explains the exception for `several`, and where did that argument come from?
3. What do you check first when Python reports that it cannot open `./debug_report.py`?
4. Which fields identify a warning so that another person can find the run without exposing the raw input?
5. Why should the repaired status flow still reject quantity `several`?

<details>
<summary>Recall the theory</summary>

A launch failure, an exception inside the program, and incorrect output each point to a different next check. The exit code, message, and final output form one diagnostic record.
</details>

<details>
<summary>Hint. Start with what you observed</summary>

Find the exact command, its working directory, and the last line of the message. Then check whether the program reached the branch.
</details>

<details>
<summary>Check your answers after trying</summary>

1. The starter with `' READY ' '3'` printed incorrect JSON and exited with 0.
2. `make_summary` evaluates `int(raw_count)`. `main` supplied the second argument, `several`.
3. Check the working directory and confirm that the relative path leads to a file.
4. Record the level, a stable event name, and a predefined synthetic case label.
5. Fixing the status transformation leaves the quantity rule intact. The exception remains expected.
</details>

## Practice

### Create a record of three cases

Repeat the branch mismatch, the quantity exception, and the failure to open the file by its relative path. Record the input, expectation, observation, and first reproducible check for each. For the exception, include its type, the expression, and the path of the argument through the functions. Return PowerShell to the starter root and run both quantity error tests.

```powershell
& $workspaceInterpreter -B -m unittest -v test_training.DebugReportTest.test_non_numeric_quantity_reports_error test_training.DebugReportTest.test_negative_quantity_reports_error
$LASTEXITCODE
```

### Write two events without raw input

Run the logging example. In a copy of the block, change the final call to `raise SystemExit(run("valid-quantity", "3"))`. Compare the events, exit codes, and presence of JSON. List the fields you kept and explain why each helps.

<details>
<summary>Hint 1. Separate the cause from where it appeared</summary>

For an exception, start with the frame that executes `int(raw_count)`. For a script-open failure, check `Get-Location` before examining the source.
</details>

<details>
<summary>Hint 2. Compare the two streams</summary>

The log records an event and case label. The successful run also prints a result. Keeping the exit code makes it easier to compare the two.
</details>

<details>
<summary>Compare with an example after trying</summary>

The starter with spaces exits with 0 and chooses `review`. For `several`, `make_summary` raises `ValueError` and the exit code is 1. In the logging wrapper, `invalid-quantity` gives `WARNING event=quantity_invalid case=invalid-quantity` and code 2. `valid-quantity` gives `INFO`, a result JSON, and code 0. Returning to the starter root restores relative-path launch.
</details>

### Transfer

Choose a small command-line program, such as a teaching library counter. Design three synthetic inputs or conditions that show an incorrect value, an exception, and a launch failure. Save one repeatable step and a set of observations another learner can use for each case.
