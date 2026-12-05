# Deploying and verifying an existing project

**Outcome.** Run Service Desk 1.1.2 from a clean extraction, create a practice request, and record evidence that lets a colleague tell a working project from a working help screen.

**Before you start.** Use the Module 6 kit, its verified archive, PowerShell, Python 3.12+, and the `.venv-a` environment from [Preparing a reproducible workspace](reproducible-developer-workspace.en.md). Use synthetic data.

## What counts as a successful launch?

Your colleague reports that the help screen opens. Good: the shell found Python and Python loaded the entry point. You still need to find out what happens when the program opens a database, writes a request, and reads it in a fresh process. Those checks answer different questions. Keep separate observations for startup, writing, reading, and tests.

The SQLite database lives in a file. Each command starts a separate process, and its database argument tells that process which file to use. Run the same relative path from two directories and you may open two different files. This is why a reproducible run records the working directory alongside the interpreter and database name.

```mermaid
flowchart TD
    accTitle: Service Desk verification before handoff
    accDescr: Locate the project and interpreter, initialize a fresh database, write a request, and check reading and tests separately.
    A["Working directory and Python"] --> B["Initialize a fresh database"]
    B --> C["Write a synthetic request"]
    C --> D["Read in a new process"]
    D --> E["Check projection fields and file hash"]
    E --> F["Rerun the established tests"]
```

## Choose the interpreter and working directory

Open PowerShell in the extraction root. Resolve the interpreter while you are still next to `.venv-a`, then move into variant A. That directory contains the `service_desk` package that `-m service_desk` needs to load. [Working directories in the terminal](terminal-files-and-paths.en.md).

```powershell
$deskPython = (Resolve-Path -LiteralPath './.venv-a/Scripts/python.exe' -ErrorAction Stop).Path
Set-Location -LiteralPath './variant-a-service-desk' -ErrorAction Stop
Get-Location
& $deskPython -B -m service_desk --help
$LASTEXITCODE
```

Expect the variant A directory, command help, and exit code 0. If you see `No module named service_desk`, check the working directory and the presence of the `service_desk` folder. This project uses the standard library.

## Follow one request through the project

Choose a fresh database filename. The block stops if that name already exists. For another experiment, choose a new name. Starting with an empty database is a condition of the test and affects the first request number.

```powershell
$db = 'm6-training.sqlite3'
if (Test-Path -LiteralPath $db) { throw 'Choose an unused training database name.' }
& $deskPython -B -m service_desk --db $db init
if ($LASTEXITCODE -ne 0) { throw 'Initialization failed.' }
'{"equipmentCode":"A-17","description":"M6 training handoff"}' |
    & $deskPython -B -m service_desk --db $db register --employee staff-a --key M6-01
if ($LASTEXITCODE -ne 0) { throw 'Registration failed.' }
```

Record the `number` field. The accepted run with a fresh database produced `R-101`. Use the actual number from your run for the lookup. Take a file hash before the reads and again after both commands exit. [Separate processes and exit codes](terminal-streams-and-exits.en.md).

```powershell
$requestNumber = 'R-101'
$beforeRead = (Get-FileHash -LiteralPath $db -Algorithm SHA256).Hash
& $deskPython -B -m service_desk --db $db find $requestNumber
if ($LASTEXITCODE -ne 0) { throw 'Lookup failed.' }
& $deskPython -B -m service_desk --db $db payload $requestNumber
if ($LASTEXITCODE -ne 0) { throw 'Projection failed.' }
$afterRead = (Get-FileHash -LiteralPath $db -Algorithm SHA256).Hash
$beforeRead -eq $afterRead
```

Compare the lookup result with the original request number. The `payload` object should contain only `requestNumber`. Matching hashes establish that the database file has the same bytes before and after these two read operations in this experiment. Finish the verification with the existing test suite.

```powershell
& $deskPython -B -m unittest discover -s service_desk/tests -q
$LASTEXITCODE
```

Expect 15 tests, `OK`, and exit code 0. Record all three observations. [Running unittest from the command line](https://docs.python.org/3.12/library/unittest.html#command-line-interface).

## Verify the dependencies that apply

Use variant B to examine project isolation. The kit contains two versions of a teaching package, requirements with hashes, and local wheels. Both versions have the same import name. The projects make the consequences of choosing an interpreter visible. [Reproducible dependency environments](reproducible-dependency-environments.en.md).

From the extraction root, move into `variant-b-packages`. Create `.venv-project-a` and `.venv-project-b` using the same verified base Python. Invoke pip through each environment's `Scripts/python.exe` and use its project's requirements file. The commands for A assume that `$workspaceInterpreter` points to the verified base interpreter.

```powershell
& $workspaceInterpreter -m venv './.venv-project-a'
if ($LASTEXITCODE -ne 0) { throw 'Virtual environment creation failed.' }
$projectAPython = (Resolve-Path -LiteralPath './.venv-project-a/Scripts/python.exe' -ErrorAction Stop).Path
& $projectAPython -m pip --isolated --disable-pip-version-check --require-virtualenv install --no-index --no-cache-dir --require-hashes --find-links wheelhouse -r project-a/requirements.txt
if ($LASTEXITCODE -ne 0) { throw 'Local installation failed.' }
& $projectAPython -B 'project-a/app.py'
$LASTEXITCODE
```

Project A reports `2500` mm with version `1.0.0`. Project B reports `250` mm with `2.0.0`. Record the actual JSON fields. `--no-index` limits pip's search to the supplied local candidates in this exercise. Testing with the network disconnected is a separate check. [Hash checking for package installation](https://pip.pypa.io/en/stable/topics/secure-installs/).

```mermaid
flowchart LR
    accTitle: Two projects with distinct interpreters
    accDescr: Each project runs with its own Python environment and a pinned package version from the local wheelhouse.
    W["Local wheels"] --> A["Environment A and version 1.0.0"]
    W --> B["Environment B and version 2.0.0"]
    A --> RA["2500 mm"]
    B --> RB["250 mm"]
```

## Self-check

1. What other evidence do you need after the help command succeeds?
2. Where does one relative database name point when launched from two different directories?
3. Why check the fields in `payload` separately from the lookup result?
4. What should you compare if the two projects in variant B produce the same output?

<details>
<summary>Recall the theory</summary>

Tie each check to a question. Python and the working directory affect imports, the database filename selects the data, and the installed wheel version affects package behavior.

</details>

<details>
<summary>Compare your reasoning after trying</summary>

1. Check a write and a read in separate processes, the one-field projection, the database hash, and the test results.
2. Each relative path is resolved from the current working directory and may name a different file.
3. A lookup verifies the stored request. The projection verifies the fields a provider receives.
4. Compare the interpreter, installed package version, requirements file, and working directory.

</details>

## Practice

### Verify a deployment with a new request

Work from a fresh extraction. Choose a new database name and invented equipment and description values. Record the directory, interpreter path relative to the kit, returned request number, projection fields, and test exit code.

### Predict the readback

Before running `find`, note the number you expect and predict whether the file hashes will match. Record the commands and actual observations afterward. Explain what a colleague could repeat on a separate copy.

### Transfer the verification to two projects

Prepare both isolated environments from variant B. Verify the versions and different outputs. Connect each result to one row in your dependency record.

<details>
<summary>Hint 1. Start with the conditions</summary>

Record the working directory, interpreter, and database filename for variant A. For variant B, add the requirements file. Verify each condition with a separate observation.

</details>

<details>
<summary>Hint 2. Compare observable results</summary>

A new process should find the number returned by registration. For variant B, compare complete interpreter paths and the `packageVersion` and `millimetres` fields.

</details>

<details>
<summary>Compare after trying</summary>

The accepted fresh database run created `R-101`, found the same request in a separate process, restricted `payload` to `requestNumber`, and preserved the database file hash across the reads. The existing suite passed all 15 tests. The two independent installs produced `2500` and `250` mm respectively. Report your own command outputs, versions, and exit codes.

</details>
