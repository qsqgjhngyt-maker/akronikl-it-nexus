# Preparing a local environment, tool versions and directory structure

**Outcome.** You will prepare a separate workspace, record the selected Python and package SHA-256, then reproduce and explain a failure caused by selecting a different lab directory.

A request was registered successfully. A later run cannot retrieve it. First determine which interpreter ran, where the program reads files and which lab name it received. Change one option, predict the response and restore the original run without editing the program.

Start with [the roles of the tools](developer-tool-roles.en.md). Use Python already available to you, a terminal and the accepted Service Desk kit provided as the lab starter. The exercise changes only synthetic data. Extract a copy into a fresh directory where you can create files.

## Prepare your workspace on Windows

For the first run you need **Python** and **PowerShell**. Use **Visual Studio Code** as the editor so you can open a folder and terminal alongside the code. If you already have the editor and a suitable Python, go straight to opening the folder and trying the probe. Install only missing tools and do so manually.

1. In Windows open **Settings → System → About**. Check **System type**. On the [VS Code download page](https://code.visualstudio.com/Download), select **Windows → User Installer → x64** for an x64 processor or **Arm64** for Windows on ARM. Open the installer, read the terms, keep the default location for your account and select **Install**.
2. On the [official Python downloads page for Windows](https://www.python.org/downloads/windows/), select **Latest Python install manager**, then **Download Installer (MSIX)**. Open the downloaded MSIX and select **Install**. Open a new PowerShell window and enter the command below manually. It installs standard CPython 3.14, which meets the teaching kit's Python 3.12+ requirement.

```powershell
pymanager install 3.14
```

3. In File Explorer create a separate folder, such as `nexus-tools-m1` in Documents. Start VS Code, select **File → Open Folder…**, choose the new folder and confirm. Its name appears in the VS Code Explorer.
4. Select **Terminal → New Terminal**. If another shell opens, use the menu next to the terminal's **+** button and choose **PowerShell**. Enter these lines one at a time.

```powershell
Get-Location
py -V:3.14 --version
py -V:3.14 -c "print('Environment ready')"
```

The first command should print your teaching directory. The next two print the selected Python version and `Environment ready`. If you already had a suitable Python and skipped the manager install, use `python` in place of `py -V:3.14` in the two probes. If Windows opens the Store or the command fails with Python already installed, use the next interpreter check to select the actual executable. Then keep the path that produced the expected output.

The manual installation steps were checked against official instructions. The Windows reference run used an environment that had already been set up. [Python install manager](https://docs.python.org/3/using/windows.html#python-install-manager) · [Installing VS Code](https://code.visualstudio.com/docs/setup/windows) · [Opening a folder in VS Code](https://code.visualstudio.com/docs/editing/getting-started/editor-tutorial#open-a-folder-in-vs-code) · [Integrated terminal](https://code.visualstudio.com/docs/terminal/getting-started).

## Separate the extracted kit, current directory and data

The **current working directory** is where a process starts resolving relative paths. In PowerShell, `Get-Location` prints it. The file open in your editor may be somewhere else. A **lab** is a directory selected by the program for the local installation and database. The `--lab` option selects it. One kit can use several isolated labs.

| Location | Contents | How to check it |
| --- | --- | --- |
| Fresh extraction directory | A copy of the teaching materials | Locate the `examples/nexus-service-desk` subdirectory |
| `examples/nexus-service-desk` | `release_lab.py`, the `packages` directory and instructions | Run `Get-Location` and check the paths to the script and ZIP |
| `packages` | Original release `service-desk-1.1.2.zip` and `SHA256SUMS.txt` | Compare the file's hash with the entry for that exact name |
| `tools-m1` inside the working directory | A local installation, active version and `data.sqlite3` after setup | Record the lab name, actual version and exit code |
| `different-lab` inside the working directory | A separate empty teaching case for diagnosis | Start with a fresh directory containing no active release |

```mermaid
flowchart TD
    accTitle: Working directory and two separate labs
    accDescr: The current directory contains the script and archive, while the lab argument selects an installed copy or a fresh lab with no active release
    A["Current directory: examples/nexus-service-desk"] --> B["release_lab.py and packages"]
    B --> C["--lab tools-m1: release 1.1.2 is active"]
    B --> D["--lab different-lab: no release is active yet"]
    C --> E["data.sqlite3 and request lookup"]
    D --> F["version_not_installed, code 2"]
```

Use your operating system to extract the kit. Inside it, open a terminal in `examples/nexus-service-desk` and run these three read-only probes. Two `True` values confirm that the relative paths in the launch commands point to existing files.

```powershell
Get-Location
Test-Path -LiteralPath './release_lab.py' -PathType Leaf
Test-Path -LiteralPath './packages/service-desk-1.1.2.zip' -PathType Leaf
```

## Verify the selected Python and package

PowerShell can find several commands named `python`. Record the candidates, run the available Python and store the process path in a session variable. Later commands use that same interpreter. If the short command fails to run, set `$workspaceInterpreter` to the full path of an available Python, then repeat the probe. See the [PowerShell command lookup documentation](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_command_precedence).

If you installed Python through the manager using this route, replace only the assignment below with `$workspaceInterpreter = py -V:3.14 -c "import sys; print(sys.executable)"`.

```powershell
Get-Command python -All | Select-Object CommandType, Name, Source
$workspaceInterpreter = python -c "import sys; print(sys.executable)"
& $workspaceInterpreter -c "import sys, sqlite3; print(sys.executable); print(sys.version.split()[0]); print(sqlite3.sqlite_version)"
```

The kit requires Python 3.12+ with its standard library and SQLite 3.37+ to support `STRICT` tables. The Python version and the SQLite version it uses belong in separate fields of the environment record. [Python sqlite3 documentation](https://docs.python.org/3.12/library/sqlite3.html#sqlite3.sqlite_version) · [SQLite documentation on STRICT tables](https://sqlite.org/stricttables.html).

SHA-256 is a digital fingerprint of the file contents. Find the entry for `service-desk-1.1.2.zip` and compare it to the measured value. Then have the lab script verify the ZIP. A checksum connects a file to a chosen reference. Proving its origin requires a checksum delivered by a trusted channel or a signature.

```powershell
Get-FileHash -LiteralPath './packages/service-desk-1.1.2.zip' -Algorithm SHA256
Get-Content -LiteralPath './packages/SHA256SUMS.txt'
& $workspaceInterpreter release_lab.py --lab tools-m1 verify packages/service-desk-1.1.2.zip
```

A matching checksum and `{"status":"verified","version":"1.1.2"}` establish package verification. A separate run will show how the program works with stored data.

## Reproduce a failure by changing one condition

Connect environment setup to a real run. In the fresh copy use the name `tools-m1`, then install and activate the release, initialize SQLite and register one synthetic request. To rerun the exercise, select two new lab names and substitute them consistently. On a fresh database, the expected number of the first request is `R-101`.

```powershell
& $workspaceInterpreter release_lab.py --lab tools-m1 install packages/service-desk-1.1.2.zip
& $workspaceInterpreter release_lab.py --lab tools-m1 activate 1.1.2
& $workspaceInterpreter release_lab.py --lab tools-m1 run init
'{"equipmentCode":"A-17","description":"Workspace exercise"}' | & $workspaceInterpreter release_lab.py --lab tools-m1 run register --employee staff-a --key ENV-01
```

Before the next run, write down your prediction. Keep the interpreter, working directory, script, operation and request number the same. Change only the `--lab` argument. Capture the JSON and exit code immediately. For the second run, restore the name of the prepared lab.

```powershell
& $workspaceInterpreter release_lab.py --lab different-lab run find R-101
$LASTEXITCODE
& $workspaceInterpreter release_lab.py --lab tools-m1 run find R-101
$LASTEXITCODE
```

In the reference run, the first command returned `version_not_installed` and exit code 2. The new lab did not yet have an active release. After restoring `tools-m1`, the `found` response contained R-101, A-17 and description `Workspace exercise`, with exit code 0. Changing the selected lab stopped the command before request lookup. The separate successful lookup confirms that the original record survived.

## Adapt the diagnosis to Linux and macOS

These commands are documented alternatives for a POSIX shell. The reference Service Desk run took place on Windows. Record any execution on Linux or macOS separately. From `examples/nexus-service-desk`, find the interpreter path and versions. If you have several interpreters, select one that meets the requirements and use its explicit path consistently.

```sh
pwd
command -v python3
python3 -c "import sys, sqlite3; print(sys.executable); print(sys.version.split()[0]); print(sqlite3.sqlite_version)"
python3 -c "from hashlib import sha256; from pathlib import Path; print(sha256(Path('packages/service-desk-1.1.2.zip').read_bytes()).hexdigest())"
cat packages/SHA256SUMS.txt
```

After verifying the package, use the selected `python3` instead of `& $workspaceInterpreter` in commands from the earlier section. To register, send the same JSON using `printf '%s\n' '{"equipmentCode":"A-17","description":"Workspace exercise"}'` and the pipe operator `|`. Immediately after `find`, run `printf '%s\n' "$?"` to capture the exit code. [Python on Unix](https://docs.python.org/3.12/using/unix.html) · [Python on macOS](https://docs.python.org/3.12/using/mac.html).

For the environment record include the OS and architecture, shell, path or label of the selected Python, Python and SQLite versions, project directory, lab name and package SHA-256. Attach predicted and observed results of the two runs. Remove personal portions of absolute paths before sharing the record.

## Self-check

1. Why does seeing `release_lab.py` in the editor leave open the question of whether a relative command will find it?
2. PowerShell shows several `python` commands. How would you identify the process that actually loaded SQLite?
3. Two ZIP files have the same name and different hashes. What evidence would you need before running one of them?
4. You get `version_not_installed` when searching in a fresh lab. What should you inspect before reading database tables?
5. Which fields would help a colleague repeat the diagnosis and verify that the original request survived?

<details>
<summary>Recall the theory</summary>

The current directory controls relative paths. The process can report its own interpreter. The `--lab` option selects the local data and release. A reproducible diagnosis changes one condition and records both the response and the exit code.
</details>

<details>
<summary>Hint. Separate observations by layer</summary>

Compare the command name, active Python path, current directory and argument values. Identify the earliest confirmed step in the launch sequence.
</details>

<details>
<summary>Check your answers after trying</summary>

1. The editor and terminal may use different directories. Run `Get-Location` and `Test-Path` in the same terminal you will use for the launch.
2. Run a short program that prints `sys.executable` and `sqlite3.sqlite_version` from that process.
3. Look up the checksum for the exact trusted release, select the file with the matching SHA-256, and verify the package.
4. Check the selected `--lab`, the local installation and active version. Restore the initial lab name and repeat the same lookup.
5. Record the OS, shell, selected interpreter, Python and SQLite versions, project directory, checksum, both lab names, commands and observed results with exit codes.
</details>

## Practice

### Prepare your workspace

Extract the teaching kit into a fresh folder. Confirm the current directory, pick an available interpreter and compare the ZIP checksum. Record these conditions before launching. If an observation differs from the instructions, identify the exact step that still needs evidence.

### Predict and test the failure

After registering one request, decide which settings will remain fixed. Select another lab and write down the expected status. Repeat the lookup with the original lab name. Record actual responses and exit codes. Write a three-line diagnosis with the symptom, confirmed cause and evidence that the original run recovered.

### Write a brief environment record

Give a colleague the environment probe and the two observation commands with the directories identified. Add the full package checksum, verification time and result from a new process to your report. You have enough evidence when your colleague can repeat the reasoning with their own synthetic kit and see which parts of the environment differ.

<details>
<summary>Hint 1. Record what stays constant</summary>

Record the interpreter, working directory, script path and request number. Beside them, record the single field you changed. That lets you link the change in the output to a particular argument.
</details>

<details>
<summary>Hint 2. Verify success in a separate process</summary>

When returning to the original lab finds the previous number, also compare the equipment and description. This links the response to the data written earlier.
</details>

<details>
<summary>Compare with the example after trying</summary>

In the verified Windows setup with Python 3.12.16 and SQLite 3.53.1, changing to a new lab name returned `version_not_installed` and 2. Returning to the original name returned `found` and 0 with request R-101 still available. The version numbers describe the test setting. The returned fields and exit codes establish the behavior.
</details>

### Transfer

Another utility uses two directories that contain identically named inventory files. Design a test that changes only the data path and keeps the interpreter, command and test record number fixed. Describe the read operation from a new process that shows the original file remains unchanged. These observations will help in the next lesson on verifying environment readiness.
