# Verifying environment readiness and running an existing project

**Outcome.** You will read a release's README and related instructions, run Service Desk in a fresh teaching directory and demonstrate that it works using an independent read and the supplied tests.

A colleague hands you a ZIP and says to find a request by number after installation. Your job is to show that the intended release ran, that it stored the request and that a later process retrieved that same request. A command prompt or the Python version answers only one part of this problem.

First [prepare the working directory and check your versions](local-workspace-and-versions.en.md). You need the accepted Service Desk kit, the selected Python with its standard library and permission to write to an isolated teaching directory. Run the PowerShell commands below from `examples/nexus-service-desk` in a fresh extraction. All inputs are synthetic.

## Turn the README into a sequence of checks

A **README** is a project's entry point for instructions. Use it to identify the product, the intended release, where to run commands and where to look for environment requirements. Express the promised scenario as an observation. Here “find a request” means getting `found` with the assigned number and original fields from the same SQLite file after registration has finished.

The README in `packages/service-desk-1.1.2.zip` points to `INSTALL.md`. That document describes distinct install, activate and initialize steps. `DEPENDENCIES.md` lists Python 3.12+ and SQLite 3.37+ with no add-on packages, and `RELEASE.json` gives version 1.1.2. Inspect these files using your archive viewer or extract a reading copy. Keep the original ZIP unchanged for verification.

| What to read | Decision before launch | Evidence to keep |
| --- | --- | --- |
| `README.md` and `INSTALL.md` | Which command to run and from which directory | Working directory, selected release and step order |
| `DEPENDENCIES.md` | Which environment components are required | Actual Python and SQLite versions and the selected executable |
| `RELEASE.json` and `SHA256SUMS.txt` | Which exact package to verify | Archive name, version and matching SHA-256 |
| Registration and lookup example | What data will go through the full workflow | Input JSON, returned number and fields from a new process |
| `checks` | How to run tests and show that discovery found them | Test command, number of tests, outcome and exit code |

```mermaid
flowchart TD
    accTitle: A verifiable run of an existing project
    accDescr: The README identifies the release and prerequisites, then the learner checks the package, launches the software, reads from a new process and runs tests
    A["README and launch instructions"] --> B["Environment versions and SHA-256"]
    B --> C["Install, activate and create a separate SQLite file"]
    C --> D["Register with synthetic JSON"]
    D --> E["A new process reads the same record"]
    E --> F["Tests with count, result and exit code"]
```

Write the acceptance criteria before you start. Environment readiness requires the intended files, a suitable interpreter and a verified ZIP. Functional execution requires a registered request and a read from a new process. In the test run the number and outcomes matter as much as the command. Record which of these claims you have executed on your platform.

## Run the release using its instructions

Select an available Python as described in the previous lesson and store its executable path in `$workspaceInterpreter`. One way to obtain it is the output of `python -c "import sys; print(sys.executable)"` for the interpreter you already verified. In the next block, `-m zipfile -l` lists archive contents. Use this to check that the chosen package contains the expected instructions. [Python zipfile interface](https://docs.python.org/3.12/library/zipfile.html#command-line-interface).

```powershell
Get-Location
& $workspaceInterpreter -m zipfile -l packages/service-desk-1.1.2.zip
& $workspaceInterpreter release_lab.py --lab launch-m1 verify packages/service-desk-1.1.2.zip
```

Before running `verify`, compare the ZIP's SHA-256 with the 1.1.2 entry in `packages/SHA256SUMS.txt`. Expect `verified` and version 1.1.2. In the next block, `install` creates the local copy, `activate` selects it for the lab, and `run init` prepares the database file. Use the fresh name `launch-m1`. For a rerun, use a new name consistently in all related commands.

```powershell
& $workspaceInterpreter release_lab.py --lab launch-m1 install packages/service-desk-1.1.2.zip
& $workspaceInterpreter release_lab.py --lab launch-m1 activate 1.1.2
& $workspaceInterpreter release_lab.py --lab launch-m1 status
& $workspaceInterpreter release_lab.py --lab launch-m1 run init
```

Expect `status` to print version 1.1.2 and database name `data.sqlite3`. The database path in these conditions is `launch-m1/data.sqlite3`. Initialization should report `initialized`. Stop at the first unexpected output and record the command, response and exit code. This preserves the point where your investigation should resume.

## Prove that data survives process exit

Send one record as JSON. The pipe operator `|` connects the text on its left to the program's standard input. On a fresh SQLite database, registration returns `registered` and `R-101`. Use the number that your run actually returned. Then run the lookup as a separate command. PowerShell's `$LASTEXITCODE` records the external process's exit code. Read it immediately after the command. [PowerShell documentation](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_automatic_variables).

```powershell
'{"equipmentCode":"A-18","description":"Launch exercise"}' | & $workspaceInterpreter release_lab.py --lab launch-m1 run register --employee staff-a --key RUN-01
$LASTEXITCODE
& $workspaceInterpreter release_lab.py --lab launch-m1 run find R-101
$LASTEXITCODE
```

With the expected outcome, both exit codes are 0. The second run reports `found` with request R-101, equipment A-18 and description `Launch exercise`. Compare all three fields. An example of that JSON in your editor illustrates a response. The observation from a separate process establishes that the data was stored.

Run the supplied checks from the current working directory. The `discover` argument searches for tests, `-s checks` sets the starting directory and `-v` lists the tests by name. [Python unittest interface](https://docs.python.org/3.12/library/unittest.html#command-line-interface).

```powershell
& $workspaceInterpreter -m unittest discover -s checks -v
$LASTEXITCODE
```

With the accepted kit expect `Ran 8 tests`, `OK` and exit code 0. One check runs the earlier suite of 25 regression checks. Record the wrapper separately so you count each check once. The results apply to the package and the conditions of your run. On Linux and macOS, adapt the commands to the [documented alternative](local-workspace-and-versions.en.md) and record those results separately.

## Self-check

1. Which four details from the README and its companion files would you record before running a downloaded project?
2. Which step establishes that the archive passed verification, and what later step shows that release 1.1.2 is active?
3. Why run a new process after `registered`? Which fields should you compare?
4. The test command returns exit code 0, but it found zero checks. How should you record that observation and what would you check next?
5. Package verification passed but the request lookup failed. What fact still holds, and what evidence would establish persistence?

<details>
<summary>Recall the theory</summary>

The environment probe, package check, registration, independent read and tests answer different questions. Write down the expected outcome before you act, then compare it with your observation.
</details>

<details>
<summary>Hint. Find the furthest point you confirmed</summary>

Identify where you observed the fact: in the instructions, package verification response, write confirmation, separate read or test report.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Record the working directory, package name and version, environment requirements and initial command. Include the checksum for the exact edition.
2. `verify` compares package files against their internal hashes. Install locally, activate the release and check that `status` reports the intended version.
3. A new process reads persisted data. Compare the number, equipment code and description. Confirm that both commands operate on the same SQLite file.
4. Test discovery exited successfully without demonstrating any passed checks. Verify the working directory, `-s checks` and the files under that directory.
5. Verification of the specified package still holds. To establish persistence, register synthetic data and find that number from a new process in the prepared lab.
</details>

## Practice

### Create a launch plan

Open the README, install guide and dependency details of the accepted kit. Record the source, action and evidence for four checkpoints: the verified ZIP, active release, independent read and discovered tests.

### Run the scenario step by step

Use a fresh lab directory, one synthetic request and the same interpreter for each command. Keep the package verification status, the active 1.1.2 release, assigned request number and three fields from the independent read. Run tests and record their count, outcome and exit code separately.

### State a result another person can verify

List the environment and project claims supported by your observations. Cite an output or measurement for each. If something differs from your prediction, record the first unconfirmed checkpoint and keep the original setup. Use it in [diagnosis and documenting the workspace](environment-diagnosis-and-passport.en.md).

<details>
<summary>Hint 1. Check the last successful step</summary>

Before each action, confirm its prerequisite. For a read, keep the number returned by registration. For test verification, keep the number of tests that actually ran.
</details>

<details>
<summary>Hint 2. Match the exact record</summary>

Start with one equipment code and one description. Save both before executing the command. Compare the values and the returned number with the result from a new process.
</details>

<details>
<summary>Compare with the example after trying</summary>

On a clean teaching run expect this chain: `verified` → 1.1.2 active → SQLite initialized → `registered` with a number → `found` with the same fields → eight tests and `OK`. Put the actual commands and outcomes from your run into your report.
</details>

### Transfer

You receive an archive for a small catalog of books. List four steps in which the README identifies the executable and requirements and one catalog entry survives between processes. State what evidence would establish persistence if the catalog uses a different test runner from Service Desk.
