# Development automation basics

**Outcome.** You will build a small PowerShell script that verifies the training kit, gives a precise reason for a failure, and confirms readiness on a successful repeat run.

You found the extracted project manually, checked the teaching ZIP, and ran the tests. A colleague will need to repeat the check after the next extraction. A script makes the order of checks explicit and keeps a consistent report format when one check stops the run.

## Turn the manual steps into a clear plan

Open a separate teaching folder with the unpacked starter and a PowerShell terminal there. In VS Code, open that folder and choose Terminal → New Terminal. Enter `Get-Location` after the `PS` prompt and press Enter. Verify that the current folder holds `check-workspace.ps1` and `examples/nexus-service-desk`. Script execution must be allowed by the settings of your training environment. On the checked computer, policy blocked direct `.ps1` execution in Windows PowerShell 5.1. Follow the manual steps there and record the limitation. Use the available PowerShell 7 for a full run if script execution is permitted, and record its version.

A script is a text file containing commands and rules for running them. **Parameters** give it the project path and the selected Python interpreter. An `if` statement selects a branch based on a condition. A `foreach` loop repeats one check for every required file. The result is collected in JSON so that it can be saved and compared with another run.

| Stage | What to check | What a failure shows |
| --- | --- | --- |
| `project` | An existing teaching directory was supplied | `project_directory_not_found` and script exit code 2 |
| `files` | The required ZIP, launcher, source file and tests are present | `required_file_not_found` with the path and exit code 2 |
| `python` | The selected Python 3.12+ with SQLite 3.37+ runs | The reason for the environment failure and exit code 2 |
| `integrity` | The SHA-256 of the accepted 1.1.2 archive matches the reference value | `package_sha256_mismatch` and exit code 2 |
| `tests` | Teaching tests were discovered and ran successfully | `tests_failed` or a discovery issue and exit code 3 |

```mermaid
flowchart TD
    accTitle: Order of the project readiness checks
    accDescr: The folder, required files, version and archive hash come before tests, and the report identifies a failure stage or success
    A["Project and Python parameters"] --> B["Folder and required files"]
    B --> C["Python and SQLite versions"]
    C --> D["SHA-256 of the teaching ZIP"]
    D --> E["Tests in the project directory"]
    B --> F["Preparation failed: 2"]
    C --> F
    D --> F
    E --> G["Tests failed: 3"]
    E --> H["Ready: 0"]
    F --> R["One JSON report"]
    G --> R
    H --> R
```

The starter requires `packages/service-desk-1.1.2.zip`, `release_lab.py`, `checks/test_release_lab.py` and `source/service_desk/__main__.py`. Build paths with `Join-Path`. `Test-Path -LiteralPath ... -PathType Leaf` checks for a file. Pass a path with spaces as one parameter value. Enter the project folder temporarily for testing with `Push-Location`, and restore the original folder with `Pop-Location` in `finally`. Keep the original teaching archive available for repeat verification.

## Define success before writing the script

Open your copy of `check-workspace.ps1` in an editor. Find `param(...)` and the starter's reporting block. Run it once. `-ProjectRoot` receives a path relative to the current terminal directory. `-Python` receives the verified `$workspaceInterpreter` path from M1. Enter the two lines in order.

```powershell
& ./check-workspace.ps1 -ProjectRoot './examples/nexus-service-desk' -Python $workspaceInterpreter
$checkExit = $LASTEXITCODE
```

The initial starter should report `status: todo` and exit 2. Open the script and explain why it returns that result. An implemented check should report `status: passed`, `stage: complete`, `testExitCode: 0`, empty `issues`, and script exit code 0. A preparation failure should report `status: failed`, the current stage, `testExitCode: null`, and exit code 2. On a test failure `testExitCode` records Python's code and the script returns 3. A run with zero discovered tests cannot establish readiness even if Python exits with 0.

Run the following manual test command inside `examples/nexus-service-desk`. Run the script itself from the starter root. The `discover` command finds tests, `-s checks` names the folder, and `-q` shortens the report.

```powershell
& $workspaceInterpreter -B -m unittest discover -s checks -q
$testsExit = $LASTEXITCODE
```

The reference SHA-256 of the 1.1.2 archive is `3cb8a9eff05833a11f3aa45d4ce93b942e6b11888ab614013c68dbd155513b84`. Use the selected Python for a manual comparison from the project directory. `file_digest` reads a binary file in parts and computes SHA-256. Mode `rb` opens it for reading bytes.

```powershell
& $workspaceInterpreter -B -c "import hashlib,pathlib; print(hashlib.file_digest(pathlib.Path('packages/service-desk-1.1.2.zip').open('rb'),'sha256').hexdigest())"
```

In your script, save `$LASTEXITCODE` after the native command separately from its output. `try/catch` handles PowerShell execution errors of the appropriate kind. Use a direct comparison to detect a nonzero native exit code. Set the stage before each check so the JSON can identify where a failure occurred. To keep a report, redirect the script's result to a new teaching JSON file with `>`. [PowerShell error handling](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_try_catch_finally). [The unittest command-line interface](https://docs.python.org/3.12/library/unittest.html#command-line-interface).

## Verify that the script distinguishes failure causes

Check a clean extraction and a separate copy with spaces in the path. Record two executions of the same kit. For failure cases, use new separate copies. A bad directory argument should stop the directory check. A copy with a missing required file should report `files`. A copy with a pre-modified teaching ZIP should report `integrity`. Keep distinct paths for the clean and disposable copies.

For a controlled test failure, add `checks/test_m2_expected_failure.py` inside a copy. Write one deliberately false assertion. Keep the earlier successful report separately.

```python
import unittest

class TeachingFailure(unittest.TestCase):
    def test_observation_differs(self):
        self.assertEqual("actual", "expected")
```

Expect `tests_failed`, `testExitCode: 1` and wrapper exit code 3. Check the stage in the JSON. Return to the unchanged clean extraction and repeat the successful run. That gives you checkable recovery evidence. The script checks the kit's readiness. Separate registration and readback show the state of a specific teaching database.

## Self-check

1. Which parameters let you check a project whose path contains spaces?
2. Why loop through the required paths before starting Python?
3. How does `testExitCode` differ from the script's exit code?
4. The archive hash matches the reference value. What else do you need to check before claiming readiness?
5. What outcome would confirm recovery from a controlled failure?

<details>
<summary>Recall the theory</summary>

A script repeats small, observable checks. `param` receives inputs, `foreach` checks a list of paths, and `if` selects what happens next. JSON preserves the final observations.
</details>

<details>
<summary>Hint. Mark the boundary of each stage</summary>

Decide what must be true before the environment, archive and test checks begin. Record the stage and expected codes for each kind of failure.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Pass one quoted path to `-ProjectRoot` and the verified executable to `-Python`.
2. One loop applies the same check to every file, and an incomplete kit stops before tests run.
3. `testExitCode` reports the test process outcome. The wrapper's code distinguishes success, preparation failure and a test-check failure.
4. Verify the files, environment versions, discovery and outcome of the tests. Examine the run report.
5. Repeat the same working scenario after returning to the clean kit. Look for `passed`, `complete` and both zero codes.
</details>

## Lab

Automating verification and launch of a software project. Build the Service Desk 1.1.2 kit checker, complete a manual working launch, and document both success and failure.

### Prepare the archive and synthetic data

Extract the starter into a new folder. Enter `examples/nexus-service-desk`. Check the 1.1.2 archive and the interpreter and SQLite versions. Use `observe-m2` as a new lab name. To repeat, choose a new name and use it in all commands for that run. `verify` checks the package, and `install` extracts the teaching application into your lab folder.

```powershell
& $workspaceInterpreter -B release_lab.py --lab observe-m2 verify packages/service-desk-1.1.2.zip
& $workspaceInterpreter -B release_lab.py --lab observe-m2 install packages/service-desk-1.1.2.zip
```

After `verified` and a successful installation, use `activate` to select the release and `run init` to create an empty SQLite file. Expect `initialized`. Stop on the first unexpected result.

```powershell
& $workspaceInterpreter -B release_lab.py --lab observe-m2 activate 1.1.2
& $workspaceInterpreter -B release_lab.py --lab observe-m2 run init
```

Send a teaching JSON object on standard input. Save the normal response, diagnostics and code separately. The local file names are for the new training extraction.

```powershell
'{"equipmentCode":"A-17","description":"M2 control"}' | & $workspaceInterpreter -B release_lab.py --lab observe-m2 run register --employee staff-a --key M2-01 > './m2-register.json' 2> './m2-register-diagnostic.txt'
$registerExit = $LASTEXITCODE
Get-Content -LiteralPath './m2-register.json'
```

Expect `registered` and exit code 0. The sample uses `R-101`, the expected first number in a clean database. Use the number from your own confirmation. `find` starts a fresh process that reads the same database. Check the number, equipment code `A-17`, and description `M2 control` in the `found` response. On rejection, read the code and reason before registering again.

```powershell
& $workspaceInterpreter -B release_lab.py --lab observe-m2 run find R-101
$findExit = $LASTEXITCODE
```

### Implement checks and distinguish failures

In your copy of the script, check the required paths, versions and SHA-256 before running tests. Return in the terminal to the starter root containing `check-workspace.ps1`. Record the stage and reason when checks fail. Show a pass from a path with spaces. Prepare controlled cases for a missing directory, a missing file, a changed archive and failed tests. After each run, record the script code and check that the JSON explains the outcome.

### Repeat the pass and finish the record

Read the [lab brief](../workshop-terminal-case.en.md). Save your observations in the [editable record](../artifacts/terminal-run-template.en.md), then open the [worked example](../artifacts/terminal-run-example.en.md) after your own attempt.

Return to the clean extraction and rerun the check. Record its path and command, PowerShell, Python and SQLite versions, SHA-256, how many tests were discovered, and both codes. Read the previous teaching record in a new process. Submit your completed script, passing JSON report, actual evidence for the four failures, and proof of repeat readback.

| Criterion | Evidence |
| --- | --- |
| Repeatable launch | Two passing runs, including a copy with spaces in the path |
| Distinct failure causes | Four inputs, distinct stages and codes, and actual JSON reports |
| Tests ran | Discovered tests and the saved Python exit code |
| Saved state survived | The same number and fields read by a new process |

<details>
<summary>Hint 1. Start with a small predictable check</summary>

Check `ProjectRoot` and a single file. State the expected result and run the script with a missing directory. Add the other paths before moving on to Python.
</details>

<details>
<summary>Hint 2. Read the code together with the stage</summary>

For code 2, read `stage` and the first entry in `issues`. For code 3, compare this with `testExitCode` and the discovered-test count. Recovery requires a new run.
</details>

<details>
<summary>Compare with the reference after trying</summary>

Open the separate worked archive. Compare the order of failure checks, the discovery check, and restoration of the original location. Use the same teaching copies to verify `passed` and exit 0, preparation failure and exit 2, and test failure and exit 3.
</details>

### Transfer

Adapt the plan to local teaching bookings. Select three required files, state an interpreter requirement, and hash one synthetic fixture. Build a small copy of the script with checks for one good case and a missing file. Save both JSON results and explain how someone could repeat the experiment. A complete booking product belongs to a separate task.
