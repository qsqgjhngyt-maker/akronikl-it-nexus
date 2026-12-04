# Reproducibility, troubleshooting and documenting the environment

**Outcome.** You will isolate a failure by checking prerequisites in order, distinguish the wrong lab from a missing record, and document an environment another person can reproduce.

Two Service Desk runs exit with code 2. The first response is `version_not_installed` and the second is `not_found`. In the first run, lookup stopped before it began because the selected lab had no active release. In the second, a release ran and reached the lookup. Compare both explanations with a control run that retrieves the original record.

First complete [the launch using the README](existing-project-launch.en.md) and review [checks for the directory, versions and package](local-workspace-and-versions.en.md). Use a fresh copy of the accepted teaching kit with synthetic data. Run the commands from `examples/nexus-service-desk` with the same selected Python in `$workspaceInterpreter`.

## Start with the symptom and isolate a cause

A **symptom** is an observed discrepancy. A **hypothesis** explains which step may have caused it. A **control run** uses known working conditions for comparison. To identify a cause, keep the other conditions fixed and change one. This distinguishes an environment problem, an incorrect directory and an invalid lookup.

| Where your check stopped | Evidence to inspect | Next action supported by the evidence |
| --- | --- | --- |
| The command fails to start | Compare `Get-Command python -All` with `sys.executable` from the run | Choose a suitable available Python and repeat the short probe |
| Python starts, but the script or ZIP is missing | Check `Get-Location` and `Test-Path` for the files | Move the terminal to the kit's directory and repeat the command |
| The package exists but verification shows a different release | Compare SHA-256, filename and `verify` with the instructions | Select the intended release and verify it again |
| `version_not_installed` | `status` for the new lab prints `null` for its version | Restore the prepared lab name and retry the same lookup |
| `not_found` | The release is active and a control lookup finds a known number | Compare the requested and stored record numbers |
| `found` with differing fields | Compare the registration input, earlier record and independent response | Preserve the evidence and investigate the discrepancy |

```mermaid
flowchart TD
    accTitle: Isolate a failure in the development environment
    accDescr: Confirm interpreter execution and package choice, then check the lab and requested number before repeating the working run
    A["Did the command produce a response?"] -->|No| B["Check Python path, directory and file"]
    A -->|Yes| C["Is the selected package verified?"]
    C -->|No| D["Compare SHA-256 and release version"]
    C -->|Yes| E["Does status show an active release?"]
    E -->|No| F["Check the lab name"]
    E -->|Yes| G["Compare the number with a control lookup"]
    F --> H["Change one condition and rerun the check"]
    G --> H
```

An exit code records the process outcome. The response describes its reason from the program's point of view. For reliable diagnosis, keep both signals before starting the next command. [PowerShell LASTEXITCODE documentation](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_automatic_variables#lastexitcode).

## Walk through three observations of a request

In the verified reference run, `tools-m1` held the accepted teaching request R-101. Looking up that number with `--lab different-lab` returned `version_not_installed` and code 2. After restoring `tools-m1`, a separate run returned `found` with code 0, request R-101, equipment A-17 and description `Workspace exercise`. This was observed on Windows AMD64 with PowerShell 7.6.9, Python 3.12.16 and SQLite 3.53.1.

In the new experiment, investigate a second kind of refusal. Use two separate changes to the control run using a known number. Change only the lab first. Then restore the lab name and change only the number. In both cases expect exit code 2 with distinct statuses. With no active release, the command stops before the SQLite lookup. With an unknown number, the active release reaches the lookup and finds no match.

| Test condition | Expected response and code | What remains fixed |
| --- | --- | --- |
| Prepared lab, R-101 | `found` and 0 | Original number, equipment and description |
| Fresh lab with no active release, R-101 | `version_not_installed` and 2 | Same interpreter, kit, action and number |
| Prepared lab, R-999 | `not_found` and 2 | Same interpreter, kit, action and original data file |
| Return to the original conditions | `found` and 0, original fields | The original request is still readable from a new process |

In this isolated synthetic exercise, hashing the database file before and after the controlled reads helps compare its bytes. Compare the request's number, equipment and description as separate evidence that the specific record survived. The database and execution log are separate files. A new line in `events.jsonl` is possible even when the database stayed unchanged.

## Record the conditions so another person can repeat them

A **workspace environment record** is a short document that lets someone select the same release, repeat your commands and investigate a discrepancy. Keep measurements and assumptions distinct. “Python 3.12.16 and SQLite 3.53.1 verified in the stated Windows environment” is an observation. “POSIX commands adapted from documentation” identifies an alternative route that requires a separate run.

| Field | Record in your report |
| --- | --- |
| Conditions and date | OS and architecture, shell and version, date, local teaching mode |
| Selected process | Command or anonymized label for the Python path, Python version, SQLite version from that process |
| Inputs | Package name and version, SHA-256, source of the expected hash, working directory within the extraction |
| Mutable data | Main and comparison lab names, SQLite filename and synthetic input |
| Verification and diagnosis | Predictions, exact commands, responses and exit codes, initial state, observation after recovery |
| Test results and limits | Test command, count and outcome, platforms actually tested and remaining questions |

Relative paths and a label for the interpreter are appropriate in a shared report. Keep the launch locations and target file understandable. Before sharing, remove personal portions of paths, private data, passwords and any complete environment-variable dump. [Python documentation for the active interpreter path](https://docs.python.org/3.12/library/sys.html#sys.executable).

## Self-check

1. Both processes exit with code 2. How do you distinguish `version_not_installed` from `not_found`?
2. Which conditions should you hold fixed when investigating only the `--lab` option?
3. The editor shows the right file but the terminal command cannot open it. What should you measure first?
4. The SQLite hash matched after diagnosis. What separate observation would verify that a particular request survived?
5. A colleague repeats the exercise on macOS and obtains different versions. What should the report record for a fair comparison?

<details>
<summary>Recall the theory</summary>

Start with a confirmed working run. The exit code and response together help locate the failure. Changing one condition and restoring the working configuration helps connect the difference to a cause.
</details>

<details>
<summary>Hint. Write down evidence for each layer</summary>

Ask whether the process started, the kit was found, the release was active and the lookup ran. For each explanation, choose an observation a colleague can repeat.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Compare the command response and the lab's `status`. `version_not_installed` indicates the lab lacks an active release. `not_found` comes from a completed lookup in an active release.
2. Keep the interpreter, working directory, kit, number and action fixed. Preserve the original successful response as the control.
3. Record the terminal's working directory and verify the relative path to the script.
4. Look up the original number in a new process and compare the equipment code and description with the pre-experiment record.
5. Keep the OS, architecture, shell, interpreter path and versions, package check, commands and observed results separately for each run.
</details>

## Lab

### Prepare and verify the workspace

Extract a copy of the kit. Check the working directory, versions and SHA-256 as described in [environment preparation](local-workspace-and-versions.en.md). Run `verify`, install and activate 1.1.2, then initialize SQLite in a fresh lab named `diagnosis-m1`. Use the steps from [running the project](existing-project-launch.en.md) with the selected lab name. Record your initial conditions.

```powershell
'{"equipmentCode":"A-17","description":"Diagnosis exercise"}' | & $workspaceInterpreter release_lab.py --lab diagnosis-m1 run register --employee staff-a --key DIAG-01
& $workspaceInterpreter release_lab.py --lab diagnosis-m1 run find R-101
$LASTEXITCODE
Get-FileHash -LiteralPath './diagnosis-m1/data.sqlite3' -Algorithm SHA256
```

Save the registration number. A fresh SQLite database should return R-101. The control lookup should confirm the equipment and description. Before running the next checks, predict each response using the table from the explanation. Use a fresh name `diagnosis-empty` for the lab with no installation. For a rerun, use two new names and the numbers actually assigned in your run.

### Test both hypotheses and restore the original run

Confirm the same interpreter is used and the first command selects the prepared lab. Capture each external command's exit code where indicated. Compare the final database hash with its initial value.

```powershell
& $workspaceInterpreter release_lab.py --lab diagnosis-m1 status
& $workspaceInterpreter release_lab.py --lab diagnosis-empty status
& $workspaceInterpreter release_lab.py --lab diagnosis-empty run find R-101
$LASTEXITCODE
& $workspaceInterpreter release_lab.py --lab diagnosis-m1 run find R-999
$LASTEXITCODE
& $workspaceInterpreter release_lab.py --lab diagnosis-m1 run find R-101
$LASTEXITCODE
Get-FileHash -LiteralPath './diagnosis-m1/data.sqlite3' -Algorithm SHA256
```

Record hypotheses, responses and exit codes. Compare the request fields after restoring the original setup. Run the supplied tests from the preceding lesson and record actual count and outcome. Use equivalent commands only after verifying your interpreter and shell. [Environment preparation](local-workspace-and-versions.en.md) documents Linux and macOS alternatives. Report evidence for any specific run separately.

### Complete and check the environment record

Open the [lab brief](../workshop-environment-case.en.md) and complete the [workspace passport](../artifacts/workspace-passport-template.en.md). After your own run, compare it with the [worked passport](../artifacts/workspace-passport-example.en.md).

Fill in all six fields from the template in the explanation. Add a table for the three lookup conditions, highlighting the single change, and one row for the final recovery run. Check that a colleague can tell where to run the commands, which data file is involved and what counts as a successful result.

Lab acceptance requires appropriate versions, a matching package checksum, a project that ran with data, two distinct refusals with exit code 2, a separate successful read of the original request and a test outcome. If a tool is unavailable, record the first specific symptom and what has been confirmed. After recovery, repeat the affected step.

<details>
<summary>Hint 1. Find the first difference</summary>

Compare both `status` responses before running a lookup. Return to the prepared lab and keep its path fixed while changing only the requested number.
</details>

<details>
<summary>Hint 2. Verify the stored state in two ways</summary>

Record the initial SQLite hash and the result of a read by a separate process. The hash describes the whole file, while the fields tie the evidence to a specific request.
</details>

<details>
<summary>Compare with the example after trying</summary>

For a prepared Windows copy, the sequence is: 1.1.2 active, `version: null` for the new lab, lookup there returns `version_not_installed` and 2, R-999 in the active lab returns `not_found` and 2, returning to R-101 gives `found` and 0. A matching database SHA-256 and the original R-101 fields connect the recovery to the original record. Use your actual observations in the environment record.
</details>

### Independent transfer

Imagine a book catalog utility that runs from two similar folders and reads same-named SQLite files. Prepare a brief environment record for a colleague. Describe two distinguishable cases: an empty catalog directory and the intended catalog with an unknown book number. Keep the release and input unchanged when testing only the database choice. Propose a separate successful lookup after recovery and fields you would compare to show that the original entry survived. Mark these as predictions until you run the new project.
