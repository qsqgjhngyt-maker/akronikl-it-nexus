# Environment compatibility, safety, and reproducibility

**Outcome.** You will run two projects with different releases of one package, then distinguish a missing dependency, an incorrect environment, a requirements conflict, and a rejected hash. You will recover the chosen configuration and record enough information for a colleague to repeat the check.

**Prerequisites.** You need PowerShell, a verified Python 3.12 or later, and the M4 starter kit extracted into a new folder. The separate Service Desk check needs a Python build with the `sqlite3` module and SQLite 3.37 or later. VS Code helps you read the files. Install packages, run local processes, and check the SQLite file in the terminal of your training folder.

## Distinguish the release, artifact, and result

A **reproducible environment** can be rebuilt from known inputs and tested with the same scenario. Record the interpreter, requirements, installation artifact source, checksums, and observed result. The statement “package installed” leaves a colleague without the file, the location from which Python imported it, or the behavior that import produced.

| Check | Question it answers | How to observe it in this lab |
| --- | --- | --- |
| Python path and version | Which program runs these commands? | `sys.executable` and `sys.version` |
| Distribution version | Which release is installed in the selected environment? | `importlib.metadata.version` |
| Imported module path | Where did Python actually load the code from? | `nexus_lab_units.__file__` |
| File SHA-256 | Does the retrieved file match the verified reference? | The `Hash` column from `Get-FileHash` and the entry in `SHA256SUMS.txt` |
| Exit code and program output | Does the project meet its contract with this input? | `$LASTEXITCODE` and the `status` and `millimetres` fields |

In M4, our `nexus-lab-units` package accepts centimetres in release 1.0.0 and millimetres in 2.0.0. Each run uses input `250`. Project A expects `2500` mm and project B expects `250` mm. Both releases use the import name `nexus_lab_units`. A successful import and the expected output answer different questions.

A `==` requirement pins a distribution release. `--hash=sha256:…` identifies a verified installation artifact. A **wheel** is a built package that pip installs. `py3-none-any` in this wheel's name indicates that it has no binary parts tied to a particular platform or CPython interface. The `Requires-Python` metadata specifies eligible Python versions. Establish the artifact source separately by using the offline course kit or a verified copy from it. A hash match confirms integrity against the chosen reference. Trust in the publisher requires a trusted source for that reference. [pip hash-checking documentation](https://pip.pypa.io/en/stable/topics/secure-installs/), [wheel specification](https://packaging.python.org/en/latest/specifications/binary-distribution-format/)

## Identify the failing step

Begin with the first observed symptom. `missing_dependency` with exit 2 calls for checking the interpreter and package availability. `wrong_environment` with exit 3 means the application found a package release outside its contract. `ResolutionImpossible` describes a decision by the installer. A hash mismatch describes the bytes of one wheel. Record the message and real exit code before switching folders or interpreters.

```mermaid
flowchart TD
    accTitle: Diagnosing execution and installation failures
    accDescr: Application status distinguishes a missing package from the wrong environment. pip messages distinguish incompatible requirements from a damaged or substituted file.
    START["Keep the command, code and output"] --> SOURCE{"Which tool failed?"}
    SOURCE -->|"Application: exit 2"| ABSENT["Check the interpreter and package availability"]
    SOURCE -->|"Application: exit 3"| VERSION["Compare the active version and import path"]
    SOURCE -->|"pip: conflict"| LOCK["Check which requirements were passed together"]
    SOURCE -->|"pip: hash"| HASH["Check the file against the trusted manifest"]
    ABSENT --> RETEST["Repeat the original check"]
    VERSION --> RETEST
    LOCK --> RETEST
    HASH --> RETEST
```

When a single command requests both `nexus-lab-units==1.0.0` and `nexus-lab-units==2.0.0`, no release can satisfy both. The conflict applies to that one installation. A and B can each work in their own `.venv` with their respective package releases. [pip dependency resolution documentation](https://pip.pypa.io/en/stable/topics/dependency-resolution/)

## Plan the recovery

Select the requirements for the project you are recovering. Locate the original archive and verify its source and checksums. Create a fresh environment, install from the local kit, and repeat the same run. Keep the old environment and the original evidence so you can explain the discrepancy.

```mermaid
flowchart TD
    accTitle: Recovering an environment from the dependency record
    accDescr: The record ties together the interpreter, verified kit and expected behavior. After local installation, repeat the original check and retain both observations.
    P["Record for project A or B"] --> I["Verified Python and a fresh environment"]
    P --> W["Trusted wheel and exact requirements"]
    I --> LOAD["Local installation with SHA-256 checking"]
    W --> LOAD
    LOAD --> OBS["Repeat the earlier command and compare the result"]
    OBS --> NOTE["Record the first failure and recovery result"]
```

In this lab, `--no-index` disables package indexes and `--find-links` points at the local `wheelhouse`. The supplied requirements contain only package names, exact releases, and hashes. `--require-hashes` checks the selected wheel against the requirement. `--require-virtualenv` requires pip to run in a virtual environment. `--isolated` ignores pip's user configuration and environment variables. Python's `-B` flag prevents automatic bytecode file writes when source modules are imported. [Installing from local packages](https://pip.pypa.io/en/stable/cli/pip_install/#install-from-local-packages), [Python venv documentation](https://docs.python.org/3.12/library/venv.html)

## Self-check

1. The console shows `missing_dependency` and exit code 2. What should you check first if a colleague just installed the required wheel?
2. Predict the release, input unit, and output when project A runs with the B interpreter. Which exit code do you expect?
3. The installer received two requirements files and reported `ResolutionImpossible`. What does that mean if both wheels are available?
4. A separate training copy of the wheel keeps the same name and version, but its SHA-256 changes. Which decision should you record and where would you get a file for the retry?
5. A colleague reproduced `R-101` and got another field inside `payload`. Does their result match the Service Desk contract? How would you check?

<details>
<summary>Recall the theory</summary>

The application reports what it finds at runtime. The installer reports what can be resolved from the requirements. The version, import path, SHA-256, and final output provide four different kinds of evidence.
</details>

<details>
<summary>Hint. Identify the source of the message</summary>

For the first two cases, check the Python command and `__file__`. For the next two, inspect version constraints and the wheel SHA-256. For the last question, compare the keys inside `payload`.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Compare `sys.executable` for the install and run, then inspect the distribution in the selected environment.
2. Expect 2.0.0, `mm`, `250`, and `wrong_environment` with exit 3.
3. A single installation cannot satisfy two exact releases of one distribution. Use each project's own requirements and interpreter.
4. Set aside the mismatched copy. Use the wheel from the verified kit and repeat installation with the original hash pin.
5. The contract requires `requestNumber` as the only key inside `payload`. Compare the set of keys, then show that the value matches the registered request number.
</details>

## Lab

Prepare an isolated and reproducible environment for a software project. From the current directory, confirm that you can see `project-a/app.py`, `project-b/app.py`, `wheelhouse/SHA256SUMS.txt`, and `service-desk/DEPENDENCIES.md`. Download the starter kit and read the task before opening the worked example.

[Open the lab scenario](../workshop-dependencies-case.en.md)

[Open the editable dependency record](../artifacts/dependency-passport-template.en.md)

### Record the original RED

Set `$workspaceInterpreter` to the full path you checked in the first M4 lesson. Check its version and availability of `venv`. Create three environments in a new training copy. If the chosen folder already contains these environment names, extract the starter to a different folder before starting. Save absolute paths so they still work from inside `service-desk`.

```powershell
Get-Location
& $workspaceInterpreter -B -c "import sys; print(sys.executable); print(sys.version.split()[0])"
& $workspaceInterpreter -B -m venv './.venv-a'
& $workspaceInterpreter -B -m venv './.venv-b'
& $workspaceInterpreter -B -m venv './.venv-trial'
$a = (Resolve-Path -LiteralPath './.venv-a/Scripts/python.exe').Path
$b = (Resolve-Path -LiteralPath './.venv-b/Scripts/python.exe').Path
$trial = (Resolve-Path -LiteralPath './.venv-trial/Scripts/python.exe').Path
& $a -B './project-a/app.py'
$red = $LASTEXITCODE
$red
```

The clean A environment should report `missing_dependency` and exit 2. Save that message and code. This expected RED is your baseline. If you get `ready`, first determine which interpreter ran the command and whether the environment began empty.

### Install the dependencies and demonstrate isolation

Compare both wheel hashes with `SHA256SUMS.txt`. Read the two requirements files and find which artifact each allows. `$pipOptions` contains the common installer arguments. `@pipOptions` passes each element as a separate argument. Read the exit code immediately after each install.

```powershell
Get-ChildItem -LiteralPath './wheelhouse' -Filter '*.whl' | Get-FileHash -Algorithm SHA256
Get-Content -LiteralPath './wheelhouse/SHA256SUMS.txt'
$pipOptions = @('-m', 'pip', '--isolated', '--disable-pip-version-check', '--require-virtualenv', 'install', '--no-index', '--no-cache-dir', '--require-hashes')
& $a -B @pipOptions --find-links './wheelhouse' -r './project-a/requirements.txt'
$LASTEXITCODE
& $b -B @pipOptions --find-links './wheelhouse' -r './project-b/requirements.txt'
$LASTEXITCODE
```

Demonstrate which environments you used by observing `sys.executable`, the distribution release, and the imported module path. Compare `status`, `defaultInputUnit`, and `millimetres` for the normal runs and for A with Python B. Predict which import path will contain `.venv-b`.

```powershell
$inspect = "import sys, nexus_lab_units as u; from importlib.metadata import version; print(sys.executable, version('nexus-lab-units'), u.__file__, sep=' | ')"
& $a -B -c $inspect
& $b -B -c $inspect
& $a -B './project-a/app.py'
$LASTEXITCODE
& $b -B './project-b/app.py'
$LASTEXITCODE
& $b -B './project-a/app.py'
$LASTEXITCODE
```

Each project should report `ready` and exit 0 in its own environment. A with Python B should report `wrong_environment` and exit 3. Record why a successful import did not resolve the configuration error.

### Distinguish a conflict from an integrity failure

Request both requirements files in a single command in the clean test environment. Record the installer exit code separately from the application exit code. After the rejection, run A in that environment. It should still report a missing package.

```powershell
& $trial -B @pipOptions --find-links './wheelhouse' -r './project-a/requirements.txt' -r './project-b/requirements.txt'
$conflict = $LASTEXITCODE
$conflict
& $trial -B './project-a/app.py'
$LASTEXITCODE
```

Make a **copy** of the 1.0.0 wheel in a new `hash-control` directory. The next Python command appends bytes to that copy. Compare the two hashes and point the installer at `hash-control` while keeping A's original requirements. A hash rejection is expected. Keep the original wheel, `SHA256SUMS.txt`, and the requirements files intact.

```powershell
New-Item -ItemType Directory -Path './hash-control'
$wheel = 'nexus_lab_units-1.0.0-py3-none-any.whl'
Copy-Item -LiteralPath "./wheelhouse/$wheel" -Destination './hash-control/'
$sample = "./hash-control/$wheel"
& $trial -B -c "from pathlib import Path; import sys; p = Path(sys.argv[1]); p.write_bytes(p.read_bytes() + b'controlled-check')" $sample
Get-FileHash -Algorithm SHA256 -LiteralPath "./wheelhouse/$wheel", $sample
& $trial -B @pipOptions --find-links './hash-control' -r './project-a/requirements.txt'
$badHash = $LASTEXITCODE
$badHash
```

Record the two causes of failure. Then select only A's requirements and the original `wheelhouse`. Verify that the test environment now works for A. Repeat B's run in its own environment.

```powershell
& $trial -B @pipOptions --find-links './wheelhouse' -r './project-a/requirements.txt'
$LASTEXITCODE
& $trial -B './project-a/app.py'
$LASTEXITCODE
& $b -B './project-b/app.py'
$LASTEXITCODE
```

### Check Service Desk in a separate clean environment

Read `service-desk/DEPENDENCIES.md`. `service_desk` and `intake` are first-party project modules. `sqlite3` is a standard-library module. The chosen interpreter reports the active SQLite version. Create the environment with `--without-pip`, record both versions, and confirm that there are no third-party distributions.

```powershell
Get-Content -Encoding UTF8 -LiteralPath './service-desk/DEPENDENCIES.md'
& $workspaceInterpreter -B -m venv --without-pip './.venv-sd'
$sd = (Resolve-Path -LiteralPath './.venv-sd/Scripts/python.exe').Path
& $sd -B -c "import sys, sqlite3, importlib.metadata as m; print(sys.version.split()[0], sqlite3.sqlite_version, sys.prefix != sys.base_prefix, sorted(d.metadata['Name'] for d in m.distributions()))"
Push-Location -LiteralPath './service-desk'
```

Confirm that the versions meet the requirements and the last printed list is empty. The next commands must run from the Service Desk root with an unused `m4-teaching.sqlite3` filename. If a database remains from an earlier run, use another copy of the starter. Pass `--db` before the subcommand. If your registration JSON returns a different number, substitute it for `R-101`.

```powershell
Test-Path -LiteralPath './m4-teaching.sqlite3'
& $sd -B -m service_desk --db './m4-teaching.sqlite3' init
$LASTEXITCODE
'{"equipmentCode":"A-17","description":"M4 environment check"}' | & $sd -B -m service_desk --db './m4-teaching.sqlite3' register --employee staff-a --key M4-01
$LASTEXITCODE
$beforeRead = (Get-FileHash -Algorithm SHA256 -LiteralPath './m4-teaching.sqlite3').Hash
& $sd -B -m service_desk --db './m4-teaching.sqlite3' find R-101
$LASTEXITCODE
& $sd -B -m service_desk --db './m4-teaching.sqlite3' payload R-101
$LASTEXITCODE
$afterRead = (Get-FileHash -Algorithm SHA256 -LiteralPath './m4-teaching.sqlite3').Hash
$beforeRead -eq $afterRead
Pop-Location
```

Expect `initialized`, `registered`, `found`, and `projected` with exit 0. The first record in the fresh database is `R-101`. Inside `payload`, the only key is `requestNumber`. A matching hash confirms that the SQLite file was unchanged in this before-and-after read comparison.

### Record the environment and repeat from clean inputs

Fill in separate records for A, B, and Service Desk. For A and B, record the requirements file, wheel, SHA-256, import path, and result. For Service Desk, record release 1.1.2, Python, SQLite, and read results. Record the incompatible requirements and bad hash as separate causes of failure. For an extra check, rebuild the teaching wheels into a new directory and compare the manifests and actual file hashes. The packages under `wheelhouse` are the original reference.

```powershell
& $workspaceInterpreter -B './build_wheels.py' --out './rebuilt'
Compare-Object (Get-Content -LiteralPath './wheelhouse/SHA256SUMS.txt') (Get-Content -LiteralPath './rebuilt/wheelhouse/SHA256SUMS.txt')
Get-ChildItem -LiteralPath './rebuilt/wheelhouse' -Filter '*.whl' | Get-FileHash -Algorithm SHA256
```

| Criterion | Evidence to include |
| --- | --- |
| Releases and isolation | Each environment has its own Python, expected release, and own import path |
| Reproducible execution | A yields 2500 mm, B yields 250 mm, and the recovered test environment for A yields 2500 mm |
| Controlled failures | Exit 2 before installation, exit 3 in the other environment, a separate resolver rejection and SHA-256 mismatch |
| Evidence of compatibility | Service Desk with no third-party distributions preserves the request and emits only `requestNumber` inside `payload` |
| Dependency record | A colleague can repeat the commands, compare observations, and explain which part of the environment was recovered |

<details>
<summary>Hint 1. Compare the Python paths first</summary>

Match `sys.executable` and the imported module path to the project you are running. The same `app.py` takes its package from the environment of the Python executable you passed it to.
</details>

<details>
<summary>Hint 2. Separate the installer's two failure causes</summary>

Compare the requirement lines before you inspect the hashes. A + B conflicts even with valid artifacts. The hash check requests a single release, but the copied file differs from the reference.
</details>

<details>
<summary>Check the worked example after trying</summary>

In fresh environments the baseline failure exits 2 and the wrong interpreter exits 3. The routine installations and recovery run exit 0. In the observed run, pip rejected both the conflict and the altered wheel with exit 1. SHA-256 checking demonstrates a match to the trusted reference. The application runs demonstrate compatibility for the given scenario.

[Open the worked dependency record after trying](../artifacts/dependency-passport-example.en.md)
</details>

### Transfer

Take a separate small project that reads synthetic measurements and generates a report. Find its runtime requirement and dependency declaration. Pick one dependency you can verify, then record the version, artifact source, and one observable result. Predict a symptom in the wrong environment, reproduce it in a training copy, and recover that environment. Show the initial failure and recovered result from the same command.
