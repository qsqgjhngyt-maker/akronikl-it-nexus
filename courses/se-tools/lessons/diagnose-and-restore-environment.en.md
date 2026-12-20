# Diagnosing and restoring the environment

**Outcome.** Locate a failure from observable evidence, restore a training workspace, and rerun the same check under controlled conditions.

A missing tool, a command run from the wrong place, and faulty data handling all leave the learner with a stopped task. If you change the path, packages, and code at the same time, a successful retry cannot tell you which change mattered. Start with the cheapest observation and vary one condition at a time.

## Record the failure before changing anything

In a fresh training directory, capture the command, working directory, interpreter, input, expected and actual result, stdout, stderr, and exit code. In PowerShell, read `$LASTEXITCODE` immediately after the external program exits. If the input is a downloaded file, record its name and the source of the expected checksum. A colleague can use that record to replay the failure on a copy. [Terminal exit codes](terminal-streams-and-exits.en.md) · [Reading Python diagnostics](python-error-diagnostics.en.md).

```mermaid
flowchart TD
    accTitle: Follow a symptom to its next check
    accDescr: Check the required files and working directory, then the interpreter and packages, then the values and tests.
    S["Keep the failing run"] --> F{"Are the file and project present?"}
    F -->|no| W["Verify the working directory and artifact"]
    F -->|yes| I{"Expected Python and package?"}
    I -->|no| E["Restore the matching environment"]
    I -->|yes| T["Inspect values with a test and debugger"]
    W --> R["Repeat the original check"]
    E --> R
    T --> R
```

## Let the symptom guide your next check

| Observation | What to check | Expected recovery |
| --- | --- | --- |
| Service Desk reports `No module named service_desk` | `Get-Location`, the `service_desk` folder, and the Python path | Enter variant A and repeat the same command with the same interpreter |
| Project A reports `wrong_environment` | Which `python.exe` ran and which package version it loaded | Run project A with its own interpreter |
| A package is missing or the wheel fails its hash check | Local wheel, pinned requirements, and selected environment | Restore verified inputs, recreate an isolated environment, and repeat the pinned install |
| The program runs and a test fails | The failing test input and the value after normalization | Fix the cause in your working copy, rerun the failing case and the complete suite |

For variant A, run the help command from the extraction root and then from `variant-a-service-desk`. Resolve the interpreter path before moving. The clean trial produced exit code 1 from the first directory and 0 from the second. If both succeed on your machine, check whether Python found a different module and inspect your environment configuration. [Verifying Service Desk](deploy-existing-project.en.md).

## Distinguish a missing package from a version mismatch

In `variant-b-packages`, use the two environments from the previous exercise. Run A's script using B's installed interpreter.

```powershell
$projectBPython = (Resolve-Path -LiteralPath './.venv-project-b/Scripts/python.exe' -ErrorAction Stop).Path
& $projectBPython -B 'project-a/app.py'
$LASTEXITCODE
```

Expect `wrong_environment` and exit code 3. Rerun exactly the same script with A's Python and look for version `1.0.0`, value `2500`, and exit code 0. To observe a missing dependency separately, use `venv` to create a third empty environment in a new directory and rerun the command. Read its output before deciding what to fix. When you need a replacement, keep the failed environment for comparison, create a fresh one, and install from the local wheelhouse with `--no-index --require-hashes`. [Installing pinned local dependencies](reproducible-dependency-environments.en.md).

```mermaid
flowchart LR
    accTitle: Recovery in a fresh directory
    accDescr: Keep the failure, restore verified inputs, recreate the environment, and rerun the same scenario before handoff.
    A["Failure record"] --> B["Verified inputs and hashes"]
    B --> C["Fresh directory and environment"]
    C --> D["Replay with the same input"]
    D --> E["Check neighboring cases"]
```

## Inspect the data when the environment works

In variant C, run `python -B -m unittest -q test_training.py` with the verified interpreter. The starter has one expected failure among six tests. Read the expected and actual values. Run `python -B -m pdb debug_report.py` and trace the flag through normalization. Use the line number in your own working copy. In the starter, converting to lowercase changes the letters while the surrounding spaces remain on either side of `READY`. After you have made a fix, rerun all six tests. [Debugger commands](debugger-first-steps.en.md).

After fixing the flag, prepare a second implementation. In the starter `equipment_summary.py`, `summarize_once` delegates to `summarize_scan`. That control run verifies the shape of the report while both measurement labels still call the same algorithm. Keep `summarize_scan` as the control. In your working copy, implement `summarize_once` with a single pass through the records. Keep a total for every group you encounter, including groups with zero ready items, and increment it for each ready record. Return the groups in the original key order. Before measuring, check empty input and a group whose total is zero.

Run a small trial with `measure_equipment.py trial --sizes 4000 --repeats 3`. Check the six CSV rows and `same_result` in `report.json`. Then compare function profiles. With 80 groups, the repeated scan calls `is_ready_in_group` 320,000 times. The one-pass implementation does not call that function. If both profiles include it, inspect `summarize_once` and check which implementation ran. Timing depends on the machine and its load. [Checking equivalence before comparing time](verified-performance-improvements.en.md).

## Self-check

1. Which two observations distinguish a wrong working directory from a failing test inside the project?
2. How would you distinguish a missing package from an installed but incompatible version?
3. What should you keep before creating a replacement environment?
4. When is it meaningful to compare execution times?

<details>
<summary>Recall the theory</summary>

Establish the inputs, environment, and code that actually ran. Then compare the observation with what you expect under those conditions.

</details>

<details>
<summary>Compare after trying</summary>

1. Check the current directory and the actual diagnostic. An import error can occur before any test runs.
2. Examine the diagnostic, interpreter path, and installed package version.
3. Keep the failing command, conditions, output, and unchanged inputs. Create the replacement in a fresh directory.
4. First confirm the tests pass and both implementations return equal results under the same input.

</details>

## Practice

### Reproduce one failure

Choose a failure from variant A, B, or C. Predict the diagnostic first. Reproduce it in a training workspace or a copy, then record the observation and exit code.

### Correct one confirmed cause

Select the next check by using the symptom table. Make one corrective change and use the same input to repeat the run. Explain which observation confirms recovery.

### Test a neighboring case

For A, repeat the lookup and check the `payload` fields. For B, verify that both project versions still run in their own environments. For C, run the full suite and compare the output and function profiles of the original scan and the one-pass implementation you wrote.

<details>
<summary>Hint 1. Locate the boundary</summary>

Did the command stop before import, during the version check, or at a test assertion? Find the last state you can confirm.

</details>

<details>
<summary>Hint 2. Keep the control</summary>

Hold the input, requirement files, and command arguments steady. A single well-chosen change helps you connect the result to the correction.

</details>

<details>
<summary>Compare after trying</summary>

Variant A recovers in the correct project directory. Variant B recovers when you use the project's own Python. Variant C recovers when the flag normalization handles whitespace. Support the diagnosis with your own observations from the failing and recovered runs.

</details>
