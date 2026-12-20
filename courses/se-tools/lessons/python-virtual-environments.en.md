# Isolated development environments

**Outcome.** Create two environments in a training folder, run each project with the correct Python, check the installed version and import location, and recover from an intentional interpreter mix-up.

**What you need.** The extracted Module 4 starter and a verified Python 3.12 or newer from the previous lesson. Run the commands in PowerShell from the teaching kit root. In a separate VS Code window, open the folder that contains `project-a`, `project-b`, and `wheelhouse`.

## Why projects need separate environments

Both projects receive `250`. Project A reads centimetres, so it expects `2500` mm. Project B receives millimetres and expects `250` mm. Both import `nexus_lab_units`, but A requires 1.0.0 while B requires 2.0.0. With only one version installed in a common Python, one program receives the other project's conversion rule.

A **virtual environment** is a folder with its own Python entry point and installed package directory. It is based on a selected Python installation. Two environments can share the same base and keep different versions of a dependency. For A the entry point is `.venv-a/Scripts/python.exe`, and for B it is `.venv-b/Scripts/python.exe`. [Python venv documentation](https://docs.python.org/3.12/library/venv.html)

```mermaid
flowchart TD
    accTitle: Two virtual environments based on one Python installation
    accDescr: Project A selects environment A with package version 1.0.0. Project B selects environment B with version 2.0.0.
    P["Verified base Python"] --> A["Environment .venv-a"]
    P --> B["Environment .venv-b"]
    A --> A1["Package 1.0.0"]
    B --> B1["Package 2.0.0"]
    X["Project A"] --> A
    Y["Project B"] --> B
```

The environment separates package locations and interpreter choice. The program still runs with your user permissions. Check the kit's origin before executing it, and work inside a dedicated exercise folder.

## Create two environments and verify their paths

In a new terminal, set `$workspaceInterpreter` to the full path confirmed in the preceding lesson. The commands below should show the kit root and `True` for each file. If the variable is blank or a file check fails, restore the path or move to the correct directory first.

```powershell
Get-Location
Test-Path -LiteralPath './project-a/app.py' -PathType Leaf
Test-Path -LiteralPath './project-b/app.py' -PathType Leaf
Test-Path -LiteralPath './wheelhouse/SHA256SUMS.txt' -PathType Leaf
$workspaceInterpreter
Test-Path -LiteralPath $workspaceInterpreter -PathType Leaf
```

Choose unused names for the environments. If either folder already exists, choose a new name and substitute it throughout the commands. `-m venv` runs the Python module that creates the environment directory. Check each exit code before proceeding.

```powershell
& $workspaceInterpreter -m venv './.venv-a'
$LASTEXITCODE
& $workspaceInterpreter -m venv './.venv-b'
$LASTEXITCODE
$a = (Resolve-Path -LiteralPath './.venv-a/Scripts/python.exe').Path
$b = (Resolve-Path -LiteralPath './.venv-b/Scripts/python.exe').Path
```

Expect two exit codes of 0 and two different paths. `Resolve-Path` returns the full path from the location inside the kit. Keep the variables in this terminal and invoke an executable with `&`. This operator accepts paths with spaces. Activation makes the short `python` command convenient, and the explicit path here already selects the environment. The PowerShell execution policy remains as set.

```mermaid
flowchart TD
    accTitle: Recognize an environment from three paths
    accDescr: sys.executable shows the selected Python file, sys.prefix shows the project environment, and sys.base_prefix shows the base installation.
    R["Run through Scripts/python.exe"] --> E["sys.executable — Python file"]
    R --> P["sys.prefix — environment folder"]
    R --> B["sys.base_prefix — base installation"]
    P --> C["The prefixes differ"]
    B --> C
```

```powershell
& $a -B -c 'import sys; print(sys.executable); print(sys.prefix); print(sys.base_prefix); print(sys.prefix != sys.base_prefix)'
& $b -B -c 'import sys; print(sys.executable); print(sys.prefix); print(sys.base_prefix); print(sys.prefix != sys.base_prefix)'
& $a -m pip --version
& $b -m pip --version
```

`sys.executable` reports the Python executable. `sys.prefix` points to the active environment, and `sys.base_prefix` points to the base installation. A `True` result confirms that the process runs in a virtual environment. `pip --version` also reports where pip loaded from. Its path should include the corresponding environment directory. [Python sys documentation](https://docs.python.org/3.12/library/sys.html)

Windows stores environment executables under `Scripts`, while Linux and macOS use `bin`. This exercise was checked on Windows. When moving to another computer, normally create a new environment and reproduce the dependencies from the project files.

## Observe the result before installing

Before installing the package, run project A with its new Python. Expect `missing_dependency` and exit code 2. This status comes from the teaching program. It lets you compare a missing package with a version mismatch after installation.

```powershell
& $a -B './project-a/app.py'
$LASTEXITCODE
```

If the expected package is already present, first check `sys.executable`, `sys.prefix`, and whether the chosen folder was created for this run. Create a fresh environment with a distinct name if the former one is already in use. Inspect the path in this process first. A package list from another terminal may describe a different environment.

If `venv` fails, first check that the base Python exists, meets the version requirement, and can write in the kit folder. Building the environment this way requires Python with `venv` and `ensurepip` available. Retain the precise error message. You can inspect the command and change the current directory using the tools you have.

## Install the versions and verify which one runs

Run the pip belonging to each environment. The command reads that project's requirements, searches the local wheel directory, and checks file hashes. The next lesson examines the options and sources in detail.

```powershell
& $a -m pip --isolated --disable-pip-version-check --require-virtualenv install --no-index --find-links './wheelhouse' --require-hashes -r './project-a/requirements.txt'
$LASTEXITCODE
& $b -m pip --isolated --disable-pip-version-check --require-virtualenv install --no-index --find-links './wheelhouse' --require-hashes -r './project-b/requirements.txt'
$LASTEXITCODE
```

Each app reports a version, status, input unit, millimetre result, and exit code. `importlib.metadata.version()` reads the installed distribution version and `__file__` shows where the imported module came from. Compare both lines. In a shared record, a relative path within the environment is sufficient. [Python distribution metadata documentation](https://docs.python.org/3.12/library/importlib.metadata.html)

```powershell
& $a -B './project-a/app.py'
$LASTEXITCODE
& $b -B './project-b/app.py'
$LASTEXITCODE
& $a -B -c 'import nexus_lab_units; from importlib.metadata import version; print(version("nexus-lab-units")); print(nexus_lab_units.__file__)'
& $b -B -c 'import nexus_lab_units; from importlib.metadata import version; print(version("nexus-lab-units")); print(nexus_lab_units.__file__)'
```

With the correct choice, A reports `ready`, 1.0.0, `cm`, `2500`, and code 0. B reports `ready`, 2.0.0, `mm`, `250`, and code 0. Each import path passes through its own `Lib/site-packages` directory. If it points to a different file, inspect the selected Python, the working folder, and any local file sharing the import name.

## Self-check

1. Why does a shared Python with version 2.0.0 installed cause trouble for A?
2. What do `sys.executable`, `sys.prefix`, and `sys.base_prefix` measure?
3. Is the Python version number enough to distinguish the two environments?
4. How can PowerShell run `Scripts/python.exe` without activation?
5. How do you distinguish a missing package from the other project's installed version in this exercise?

<details>
<summary>Recall the theory</summary>

The base installation provides the interpreter. An environment supplies the package directory used by that run. The version and import path connect a program result to a specific environment.
</details>

<details>
<summary>Hint. Connect the observation to a path</summary>

Name the executable path first. Then identify the line showing the package directory. Predict the input unit for the version you found.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Version 2.0.0 treats the value as millimetres. A receives 250 instead of 2500 and reports the wrong environment.
2. They report the Python executable, the environment prefix, and the base installation prefix.
3. Both environments can report the same Python version. Compare paths, dependency versions, and import locations.
4. The full path picks the executable explicitly. Activation is convenient when you want to use a short command for that environment.
5. Before installation the app reports `missing_dependency` and code 2. In the other project's environment it reports `wrong_environment` and code 3.
</details>

## Practice

### Prove the environments are distinct

Check the extracted kit contents, create both environments, and record the executable path, prefix, creation exit code, and pip location for each. Predict what happens before installation. Run the command from “Observe the result before installing” and write down the actual status.

### Record a clean run of both projects

Install each version in its environment. Record the project, Python path, package version, import location, input unit, result, and exit code in each row. Compare the two versions' handling of the same input, `250`.

### Reproduce an interpreter mix-up and recover

Predict A's result with environment B. Run both commands. The second command restores A's own interpreter. Confirm that the first experiment leaves the environments unchanged and their original behavior remains available.

```powershell
& $b -B './project-a/app.py'
$LASTEXITCODE
& $a -B './project-a/app.py'
$LASTEXITCODE
```

<details>
<summary>Hint 1. Check what launched the program</summary>

Compare `sys.executable` with the project's requirement. Then compare the version and import path you observed. Both environments have a module with the same name.
</details>

<details>
<summary>Hint 2. Return to the project's interpreter</summary>

For `wrong_environment`, select the explicit path in the project's own environment. Run the same app again and compare its exit status and output with the first successful run.
</details>

<details>
<summary>Compare with an example after trying</summary>

Before installation A reports `missing_dependency` and code 2. With B's environment A finds package 2.0.0, `mm`, and `250`, then reports `wrong_environment` and code 3. With its own environment A again reports 1.0.0, `cm`, `2500`, and `ready` with code 0. B still works in its own environment.
</details>

### Transfer

Use another small Python project with documented requirements. Make an environment check plan with two observations that distinguish a wrong interpreter from a missing package. Record where the executable and imported module should live and what observation would establish a successful run.
