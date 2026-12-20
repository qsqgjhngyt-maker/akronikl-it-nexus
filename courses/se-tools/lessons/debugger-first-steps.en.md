# Fundamentals of debugging program code

**Outcome.** Reproduce an incorrect result, pause the program at the relevant line, trace a value, and prove why a request took the wrong branch.

## Catch the value before the program takes the wrong branch

Two runs of the equipment report exit with code 0. One counts three units as ready. The other sends the same three units for review. The second operator typed a few extra spaces. Can you demonstrate the moment those spaces change what the report does?

Use an extracted copy of the M5 starter, including `debug_report.py` and `test_training.py`, plus PowerShell and a working Python 3.12 or later. VS Code can display the source. Python's built-in debugger, `pdb`, is enough to complete the exercise in a terminal. [M5 workshop brief](../workshop-debug-profile-case.en.md)

## Reproduce the difference

Open PowerShell in the extracted starter folder. Use the full path to your chosen Python in `$workspaceInterpreter`, as in M4. Set it again if you opened a new shell. If either file check returns `False`, correct the folder or the interpreter path before running the program. [Checking an environment in M4](reproducible-dependency-environments.en.md)

```powershell
Get-Location
Test-Path -LiteralPath './debug_report.py' -PathType Leaf
Test-Path -LiteralPath $workspaceInterpreter -PathType Leaf
& $workspaceInterpreter -B './debug_report.py' 'ready'
$LASTEXITCODE
& $workspaceInterpreter -B './debug_report.py' ' READY '
$LASTEXITCODE
```

The quotes preserve the spaces in a single argument. The `-B` option prevents writing Python bytecode caches. Under the exercise rules, both inputs should produce `{"branch": "ready", "ready": 3, "total": 3}`. The starter does that for `ready`. For `' READY '` it prints `{"branch": "review", "ready": 0, "total": 3}`. Both processes exit normally. You can check the contract by reading the JSON and comparing it with the expected report.

A test makes the discrepancy repeatable. Diagnosis narrows down the conditions and location. A debugger lets you inspect the values at a particular point in a running call. The same module later uses profiling to study how much work a program does.

```mermaid
flowchart TD
    accTitle: From reproducing a problem to checking a fix
    accDescr: Compare the expected and observed outputs for one input, pause inside the program, inspect its value and condition, and repeat the original test after the change.
    I["One recorded input"] --> C["Expectation and observation"]
    C --> B["Pause before the branch decision"]
    B --> E["Value and condition result"]
    E --> T["Change and repeat the original check"]
```

## Pause where the evidence will be

Open `debug_report.py` and find `make_summary`. Line 12 in the original starter passes `raw` to `normalize_status`. Pause there for inputs whose outer whitespace changes when you call `strip()`. The function parameter `raw` is already available at that point. The call to normalize it has yet to execute.

```powershell
& $workspaceInterpreter -B -m pdb debug_report.py
```

With no arguments, the starter supplies `" READY "` and the quantity `"3"`. Enter each line below at the `(Pdb)` prompt. If your copy has changed, find each expression in the editor and use its current line number.

```text
b debug_report.py:12, raw != raw.strip()
c
p raw
where
```

`c` continues the program until the next stop. `p raw` shows the quoted representation, including the spaces. In the `where` output, `>` marks the selected frame. A frame carries the local state of one call. The relevant frames show `main` calling `make_summary` and the stop in `make_summary`. If the breakpoint cannot find the file, quit with `q`, confirm the working folder, and restart. If a variable referenced in the condition is unavailable, check that the line belongs to the function where the variable is in scope.

## Collect three observations

Predict the return value from `normalize_status` for the padded argument. Then follow the call and see whether your prediction holds.

```text
s
p raw
n
r
retval
n
pp {"raw": raw, "normalized": normalized}
```

Here `s` (Step Into) enters `normalize_status`. The `n` command (Step Over) runs the current line and advances within the frame or stops at its return. The `r` command (Step Out) continues to the current function's return. Use `retval` to see that value. Once you return to `make_summary`, `pp` displays the two strings together.

```text
b debug_report.py:16
c
p normalized == "ready"
n
q
```

Your evidence should show three things. The raw input is `' READY '`. The return value is `' ready '`. The comparison at line 16 evaluates to `False`, and the next stop is line 18 in the `review` branch. The `q` command ends the debugger session before the JSON prints. Use the regular run whenever you need to capture the final output. [Python pdb command reference](https://docs.python.org/3.12/library/pdb.html)

```mermaid
flowchart LR
    accTitle: Follow the value to the branch
    accDescr: Compare raw in make_summary with the value returned by normalization. Then check the comparison and the next executed line.
    A["make_summary · raw"] --> B["normalize_status · return value"]
    B --> C["make_summary · normalized"]
    C --> D["Comparison and next line"]
```

In the VS Code debugger, Variables, Watch, and Call Stack let you record the same evidence. If Python Debugger is already available for the training folder, open the source and set the breakpoint at line 12. Add `raw` to Watch and wait until the assignment runs before evaluating `normalized == "ready"`. You can complete the activity with `pdb` in a restricted workspace. For a shared report, include the line numbers, synthetic values, and frames. [Debugging Python in VS Code](https://code.visualstudio.com/docs/python/debugging) · [Workspace Trust](https://code.visualstudio.com/docs/editing/workspaces/workspace-trust)

## Self-check

1. What does exit code 0 tell you? What do you still need to check in the report?
2. Why can you use `raw` in a condition at line 12? What happens at the start of the file?
3. You are paused before the call to `normalize_status`. Where will `s` take you? Where will `n` take you?
4. How can you see the function's return value and confirm which branch executes?
5. What happens before the branch comparison if the quantity is `several`?

<details>
<summary>First hint</summary>

List the four operations in their execution order: receive the inputs, normalize the status, convert the quantity, and choose the report branch. Identify the frame where each value is available.

</details>

<details>
<summary>Check after working it out</summary>

Exit code 0 describes the process result. Check the report's contents separately. At line 12, `make_summary` already has the local parameter `raw`. The `s` command enters `normalize_status`. The `n` command runs the call and in this session stops at the next line of `make_summary`. From `normalize_status`, use `r` and `retval` to inspect the returned value. At the comparison, evaluate the condition and use `n` to check the next line. With `several`, `int(raw_count)` raises `ValueError` before the branch comparison.

</details>

## Practice

### Replay the successful control

Record the two runs, stack, return value, and selected branch. Start a new debugger session with `ready`. Set only the conditional breakpoint at line 12. After `c`, the script should print the expected JSON without stopping on that line. If `pdb` restarts at the top of the file, enter `q` to return to PowerShell.

```powershell
& $workspaceInterpreter -B -m pdb debug_report.py ready
```

### Correct one cause

Run the tests in a separate copy of the starter. Save the result showing one failing normalization test and three passing checks. Change only the status transformation, then repeat both original runs and the same tests. Observe the existing rules for `pending`, negative quantities, and nonnumeric quantities.

```powershell
& $workspaceInterpreter -B -m unittest -v test_training.DebugReportTest
$LASTEXITCODE
```

<details>
<summary>Hint 1</summary>

Look at the quoted input and return value. Identify which characters changed and which survived.

</details>

<details>
<summary>Hint 2</summary>

One string method changes case and another removes outer whitespace. Look for the step that prepares the value for the test.

</details>

<details>
<summary>Compare after trying</summary>

The starter uses `raw.lower()` and keeps the spaces. In the corrected training copy, `raw.strip().lower()` returns `'ready'` for `' READY '`. The comparison selects `ready`. All four tests pass, including the established review and quantity error cases.

</details>

### Transfer to another report

Save this example as `dispatch_lane.py` in a separate folder. Under the exercise rules, `rush` and its padded variants take the `express` lane, and `hold` takes the `standard` lane.

```python
import sys

def dispatch_lane(raw):
    normalized = raw.upper()
    return "express" if normalized == "RUSH" else "standard"

print(dispatch_lane(sys.argv[1]))
```

Pick one failing input and two controls. Predict the actual output. Find the line where you can inspect `raw` and `normalized` together, and record the expression that distinguishes the branches. Make a minimal fix and verify all three outputs.

<details>
<summary>Check the transfer after trying</summary>

The starter prints `standard`, `express`, and `standard` for `' rush '`, `rush`, and `hold`. At the `return` line, compare the values and evaluate `normalized == "RUSH"`. With `raw.strip().upper()`, the first run prints `express`. The two controls retain their original outputs.

</details>
