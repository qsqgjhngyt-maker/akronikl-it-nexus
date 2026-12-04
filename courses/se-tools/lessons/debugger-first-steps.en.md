# Fundamentals of debugging program code

**Outcome.** Reproduce an incorrect result, pause the program at the relevant line, trace a value, and prove why a request took the wrong branch.

**What you need.** The extracted Module 5 starter with `debug_report.py` and `test_training.py`, VS Code to inspect the source, PowerShell, and a verified Python 3.12 or newer. The built-in `pdb` module is sufficient for the command-line route.

## Create a reproducible example

In a training inventory report, a request with status `" READY "` was sent for manual review. The contract says case and outer spaces should leave the branch unchanged. For three equipment units, expect `{"branch": "ready", "ready": 3, "total": 3}`. Enter plain `ready` separately as a control case.

**Testing** asks whether behavior meets the expectation. **Diagnosis** helps find the conditions and location of a failure. A **debugger** pauses a running program so you can study values, functions, and how execution proceeds. Profiling investigates resource use such as time or memory. It comes later in the module.

In VS Code, choose File → Open Folder and select a copy of the Module 5 starter. Open `debug_report.py` in Explorer. Use in-file search to locate `main`, `make_summary`, and `normalize_status`. Keep Restricted Mode if the folder opens that way. Use a separate PowerShell window and the known teaching kit for this exercise.

Open PowerShell in the kit root. In a new terminal set `$workspaceInterpreter` to the full path of the verified Python, as in Module 4. Confirm the working directory and expect `True` from both file checks. Correct the path before running the program if either check fails.

```powershell
Get-Location
Test-Path -LiteralPath './debug_report.py' -PathType Leaf
$workspaceInterpreter
Test-Path -LiteralPath $workspaceInterpreter -PathType Leaf
```

```powershell
& $workspaceInterpreter -B './debug_report.py' ' READY '
$LASTEXITCODE
& $workspaceInterpreter -B './debug_report.py' 'ready'
$LASTEXITCODE
```

The quotes around `' READY '` pass the value with its spaces as one argument. `-B` prevents writing bytecode files. The starter reports `{"branch": "review", "ready": 0, "total": 3}` for the padded input and the expected JSON for `ready`. Both processes exit with code 0. A successful exit shows that the program printed a result. Check the result itself against the contract.

```mermaid
flowchart TD
    accTitle: From reproducing a problem to checking a fix
    accDescr: Compare the expected and observed outputs for one input, pause inside the program, inspect its value and condition, and repeat the original test after the change.
    I["One recorded input"] --> C["Expectation and observation"]
    C --> B["Pause before the branch decision"]
    B --> E["Value and condition result"]
    E --> T["Change and repeat the original check"]
```

## Pause for the relevant input

A **breakpoint** marks a place where the debugger can pause program execution. A **conditional breakpoint** evaluates an expression as well. Pause in `make_summary` when the source string `raw` differs from the same string with its outer spaces removed. The parameter is already available as a local variable in that function. The comparison reads the value and leaves the data unchanged.

Run the command below in PowerShell. `-m pdb` starts the standard debugger and passes it the program file. With no arguments, the training script uses input `" READY "` and quantity `"3"`. Execution stops near the start of the file. `(Pdb)` tells you the debugger is waiting for a command. [Python pdb documentation](https://docs.python.org/3.12/library/pdb.html)

```powershell
& $workspaceInterpreter -B -m pdb debug_report.py
```

Enter the next block one line at a time at the `(Pdb)` prompt, leaving the prompt itself out. `b debug_report.py:12, raw != raw.strip()` attaches the condition to `normalized = normalize_status(raw)`. These numbers describe the original starter. If you added lines, check the editor and use the current line number.

```text
b debug_report.py:12, raw != raw.strip()
c
p raw
where
```

`c` continues execution to a matching breakpoint, normal completion, or an exception. `p raw` shows the string representation with quotes, so the spaces remain visible. `where` shows the **call stack**, the chain of functions that called one another. The `>` marker points to the selected frame. A frame is one call's context with its local variables.

If `b` cannot find the file, quit with `q`, check the working folder, and restart `pdb`. If the condition refers to a variable that does not exist yet, check the breakpoint line. The `raw` parameter belongs to the `make_summary` frame and is unavailable at the start of the module.

## Trace the value and the branch that ran

Before proceeding, predict what `normalize_status` returns and what the condition on line 16 will evaluate to. Inspect the program state and compare the observations with your predictions.

| Command in pdb | What to observe |
| --- | --- |
| `s` (Step Into) | Goes to the next step. In this example it enters `normalize_status` |
| `n` (Step Over) | Runs the current line and stops at the next line in this frame or on return |
| `r` (Step Out) | Runs until the current function returns. `retval` shows the returned value |
| `p` and `pp` | Evaluate an expression in the selected frame. `pp` formats structured output |
| `c` (Continue) | Resumes execution until the next stop |
| `q` (Quit) | Ends the program under the debugger and returns to PowerShell |

Step into the function, inspect the parameter, and run until it returns. Then return to the call site and compare the source value and the transformed result. Use expressions without side effects. Here you inspect values without assigning new ones.

```text
s
p raw
n
r
retval
n
pp {"raw": raw, "normalized": normalized}
```

```mermaid
flowchart TD
    accTitle: Call frames during the report debugging session
    accDescr: The module calls main, main calls make_summary, and Step Into opens normalize_status. After returning, normalized is visible in make_summary.
    M["Module: launches the script"] --> A["main: reads the input"]
    A --> B["make_summary: creates the report"]
    B --> C["normalize_status: transforms the string"]
    C --> R["Return to make_summary"]
```

After line 12 executes and the debugger pauses at the next line, `pp` displays `raw` and `normalized` together. Set an unconditional breakpoint at the test, continue to it, and inspect the next line that runs. `q` ends the experiment before the JSON prints. Use the original PowerShell command to record the complete program result.

```text
b debug_report.py:16
c
p normalized == "ready"
n
q
```

The returned value `' ready '` retains its spaces even though the letters are lowercase. On line 16, comparing it with `"ready"` gives `False`. The next step pauses at line 18, the `review` branch. This connects the observed result to one specific transformation.

## Locate the same controls in VS Code

This graphical route follows the official documentation. If your configuration allows debugging the teaching folder with Python Debugger, open `debug_report.py`, click the margin next to line 12, and start Debug Python File from Run and Debug. At the stop, inspect Variables and Call Stack. Add `raw` to Watch, then add `normalized == "ready"` after the assignment executes. The breakpoint menu lets you add a condition. Continue, Step Over, Step Into, Step Out, and Stop correspond to the actions covered in `pdb`. [Python debugging in VS Code](https://code.visualstudio.com/docs/python/debugging), [Workspace Trust](https://code.visualstudio.com/docs/editor/workspace-trust)

If Restricted Mode limits execution or the debugger is unavailable, use PowerShell and `pdb`. Record which steps you performed and which you read about. Include function names, line numbers, statuses, and synthetic values in a shared report. The full path of your home directory is unnecessary.

## Self-check

1. Why does exit code 0 fail to establish that the report is correct?
2. Which frame and line did you select for the conditional breakpoint, and why can you read `raw` there?
3. How does the next step with `n` differ from entering a function with `s`?
4. What does the stack show at the stop inside `make_summary`? How can you check what `normalize_status` returned?
5. Which two observations connect `normalized` with the decision to send the record for review?

<details>
<summary>Recall the theory</summary>

A pause exposes the state of a particular frame. First observe the actual value, then evaluate the condition and check the next line.
</details>

<details>
<summary>Hint. Find where the expectation breaks</summary>

Compare the function input with the value at the call site after return. A representation with quotes makes the spaces easier to see.
</details>

<details>
<summary>Check your answers after trying</summary>

1. The program printed JSON and exited normally. Compare the JSON contents with the stated contract.
2. At line 12 in `make_summary`, the parameter `raw` is already bound and normalization has yet to run.
3. `n` executes the line within the current frame. `s` can stop inside the called function.
4. The teaching frames include the module entry, `main`, and `make_summary`. Inside `normalize_status`, run `r` and then `retval`.
5. `normalized` contains outer spaces and comparing it to `"ready"` returns `False`. Stepping to line 18 confirms the branch that ran.
</details>

## Practice

### Record the original mismatch

Run both cases from the explanation. Write down the argument, expected branch, observed JSON, and exit code. Explain why reproducing the padded input requires quotes. Repeat the pause for the padded input and record the frames, returned value, and condition result.

### Check the condition with the control input

Leave the previous debugger with `q`. Start a fresh session with `ready`. Set only the conditional breakpoint and continue. The JSON should say `ready` without pausing at line 12. After the script ends, `pdb` returns to the start for another run. Enter `q` and confirm the PowerShell prompt returns.

```powershell
& $workspaceInterpreter -B -m pdb debug_report.py ready
```

```text
b debug_report.py:12, raw != raw.strip()
c
q
```

### Fix the cause and verify the limits of the change

First run the `DebugReportTest` tests in a dedicated starter copy. The whitespace test should fail as expected and the other three should pass. Keep the result. Then change only the status transformation in your copy. Run both original inputs again and repeat the same test group. Record what happens to the review branch for `pending` and how the quantity error cases behave.

```powershell
& $workspaceInterpreter -B -m unittest -v test_training.DebugReportTest
$LASTEXITCODE
```

<details>
<summary>Hint 1. Locate the first incorrect value</summary>

Compare `raw` with the returned value. Set a breakpoint at the assignment to `normalized` and evaluate the condition after the assignment runs.
</details>

<details>
<summary>Hint 2. Check the transformation in isolation</summary>

One string method changes letter case, and another removes outer spaces. Keep the branch condition and quantity rules while fixing the string preparation.
</details>

<details>
<summary>Compare with an example after trying</summary>

In the starter, `raw.lower()` leaves the spaces. In a separate corrected copy, `raw.strip().lower()` produces `'ready'` for `' READY '`. The original input now reports `ready` and 3 ready units out of 3. All four `DebugReportTest` tests pass, including the `pending` branch and the negative and non-numeric quantity cases.
</details>

### Transfer

Choose a small program with another text-processing branch. Propose two synthetic inputs, one breakpoint, and an expression to inspect. Record which value and next step would establish your explanation. After the smallest relevant change, repeat the original input and the control case.
