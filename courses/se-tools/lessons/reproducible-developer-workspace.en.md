# Preparing a reproducible development workspace

**Outcome.** Verify the downloaded kit, prepare an independent extraction, and record the environment so another developer can begin verifying Service Desk 1.1.2.

**What you need.** The downloaded Module 6 starter and its separate SHA-256 file from Documents and templates. Use PowerShell, VS Code, and a verified Python. The commands are for Windows. Report results for the environment that you actually checked.

## Decide what another person must reproduce

Two developers received the same ZIP. One sees Service Desk help, the other gets an import error. What would you ask them to check before changing the code? Start with the working directory and the selected Python. A workspace record lets a colleague verify the same inputs, prepare their own environment, and compare results.

| Task | Evidence to collect |
| --- | --- |
| Reproducible artifact build | Two independent builds with specified inputs, tools, and settings produce the same bytes. Matching SHA-256 values are a common check. |
| Reproducible workspace | A colleague uses the record to create a separate directory and environment. Tool versions and local dependencies meet the project requirements. |
| Reproducible execution result | Identical inputs produce outputs that match the verification criteria. The synthetic request number and fields might match. For elapsed time, agree in advance on how to compare repeated measurements. |

The accepted ZIP hash helps verify the received file against the published value. Reproducibility of the build requires the repeated builds themselves. Matching Python versions and pinned packages reduce differences in the environment. Results on other operating systems and architectures need separate checks.

```mermaid
flowchart TD
    accTitle: Three distinct questions about reproducibility
    accDescr: Compare bytes for builds, verify tool and dependency requirements for the environment, and repeat fixed inputs for execution results.
    R["What must a colleague repeat?"] --> A["Build: compare artifacts"]
    R --> B["Environment: check requirements"]
    R --> C["Execution: compare results"]
```

## Verify the archive before extracting

In Documents and templates, download the starter for your language and choose Download starter SHA-256. The first checksum-file line contains 64 hexadecimal characters, a space, and the archive name. Obtain both files from the known Academy section. A checksum establishes a match with the given value. Verify trust in the source separately.

Open PowerShell in a separate teaching directory where an extraction folder can be created. At the prompts, paste the two full download paths without surrounding quotes. The block compares the name and SHA-256, extracts into a new folder after the checks pass, and moves the terminal to that folder. A missing, blank, or invalid checksum line, a wrong name, or a hash mismatch stops preparation. For a repeat from the same parent directory, pick a different unused name in place of `m6 clean run`. [PowerShell file hashes](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/get-filehash) and [ZIP extraction](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.archive/expand-archive).

```powershell
$archive = Get-Item -LiteralPath (Read-Host 'Starter ZIP path') -ErrorAction Stop
$checksumPath = Read-Host 'Downloaded SHA-256 text file path'
$firstLine = Get-Content -LiteralPath $checksumPath -TotalCount 1 -ErrorAction Stop
if ([string]::IsNullOrWhiteSpace($firstLine)) { throw 'The checksum file is empty.' }
$row = $firstLine.Trim() -split '\s+', 2
if ($archive.PSIsContainer -or $row.Count -ne 2 -or
    $row[0] -notmatch '^[0-9a-fA-F]{64}$' -or $row[1] -ne $archive.Name) {
    throw 'Check the ZIP name and its companion checksum file.'
}
$zipHash = (Get-FileHash -LiteralPath $archive.FullName -Algorithm SHA256 -ErrorAction Stop).Hash
if ($zipHash -ne $row[0]) { throw 'Archive SHA-256 mismatch.' }
$destination = Join-Path (Get-Location).Path 'm6 clean run'
if (Test-Path -LiteralPath $destination) { throw 'Choose a new extraction folder name.' }
Expand-Archive -LiteralPath $archive.FullName -DestinationPath $destination -ErrorAction Stop
Set-Location -LiteralPath $destination
Get-ChildItem -Name
```

In VS Code choose File → Open Folder and select the new extraction root. Open `START.en.md` in Explorer and locate the three variant folders. The example below uses A. B has the Module 4 teaching wheels. C has the initial Module 5 program for diagnosis and measurement. Compare the improved implementation with the worked reference after trying it yourself. Leave Restricted Mode active if it is already on. The terminal route only needs PowerShell and Python. [Opening a workspace in the IDE](ide-first-workspace.en.md).

```mermaid
flowchart TD
    accTitle: Clean extraction and a separate Service Desk environment
    accDescr: The verified ZIP and checksum stay outside the extracted directory. Inside are a start guide and three variants. Environment A is created alongside the variants.
    Z["Downloaded ZIP and SHA-256"] --> C["New m6 clean run folder"]
    C --> S["START.en.md and SHA256.json"]
    C --> A["A: Service Desk"]
    C --> B["B: packages and versions"]
    C --> D["C: diagnosis and measurements"]
    C --> V[".venv-a: separate environment for A"]
```

## Confirm requirements and select the correct Python

From the extraction root, verify one nested artifact and read its requirements. `SHA256.json` contains relative paths and file checksums. This block checks variant A's `packages/service-desk-1.1.2.zip`. The complete manifest is useful when handing over the kit. Verification of a nested ZIP is separate from verification of the outer archive.

```powershell
$manifest = Get-Content -LiteralPath './SHA256.json' -Raw -Encoding UTF8 | ConvertFrom-Json
$file = './variant-a-service-desk/packages/service-desk-1.1.2.zip'
$entry = @($manifest.files | Where-Object path -eq $file.Substring(2))
if ($entry.Count -ne 1) { throw 'Expected one manifest record for Service Desk 1.1.2.' }
$deskHash = (Get-FileHash -LiteralPath $file -Algorithm SHA256 -ErrorAction Stop).Hash
if ($deskHash -ne $entry[0].sha256) { throw 'Nested ZIP SHA-256 mismatch.' }
$deskHash
Get-Content -LiteralPath './variant-a-service-desk/DEPENDENCIES.md' -Encoding UTF8
```

Service Desk 1.1.2 requires Python 3.12+ and SQLite 3.37+. Read the SQLite version through the chosen Python's `sqlite3` module so that the probe reports the library used by that process. If you opened a new PowerShell instance, set `$workspaceInterpreter` to the full path of the verified interpreter from Module 1. Record the observed output and working directory separately in the passport. [Selecting the interpreter](local-workspace-and-versions.en.md) and [SQLite version in Python](https://docs.python.org/3.12/library/sqlite3.html#sqlite3.sqlite_version).

```powershell
$PSVersionTable.PSVersion.ToString()
& $workspaceInterpreter -B -c 'import platform, sqlite3, sys; print(sys.executable); print(platform.system(), platform.machine()); print(platform.python_version()); print(sqlite3.sqlite_version); print(sys.version_info >= (3, 12) and sqlite3.sqlite_version_info >= (3, 37))'
$LASTEXITCODE
```

Expect `True` on the line checking both minimum versions and exit code 0. If the interpreter path is unexpected, the version check fails, or Python cannot import `sqlite3`, first compare the observed path and versions with `DEPENDENCIES.md`. Locate a suitable available Python or record what is missing. Use the evidence to select the next check.

## Prepare isolation and the environment record

Variant A uses the standard library for Service Desk. Create `.venv-a` at the kit root alongside the variant folder, without installing pip. Use the full path of its interpreter from PowerShell. Direct invocation does not require activation or a PowerShell policy change. [Virtual environments in Module 4](python-virtual-environments.en.md) and [venv options](https://docs.python.org/3.12/library/venv.html).

```powershell
if (Test-Path -LiteralPath './.venv-a') { throw 'Use a fresh extracted workspace.' }
& $workspaceInterpreter -m venv --without-pip './.venv-a'
if ($LASTEXITCODE -ne 0) { throw 'Check the Python interpreter and destination permissions.' }
$deskPython = (Resolve-Path -LiteralPath './.venv-a/Scripts/python.exe' -ErrorAction Stop).Path
& $deskPython -B -c 'import importlib.metadata as m, sqlite3, sys; print(sys.executable); print(sys.prefix != sys.base_prefix); print(sqlite3.sqlite_version); print([dist.name for dist in m.distributions()])'
$LASTEXITCODE
```

Expect a path to `.venv-a/Scripts/python.exe`, the isolation flag `True`, a SQLite version meeting requirements, the empty external distribution list `[]`, and exit code 0. In the next lesson you will run Service Desk with this interpreter. Keep the extracted root separate from the downloads. Record the commands to create and check a virtual environment so that a colleague can recreate it in their own extraction.

| Record field | What to record |
| --- | --- |
| Kit | Outer ZIP name and SHA-256, variant A, Service Desk version, and verified nested ZIP SHA-256 |
| Environment | OS, architecture, PowerShell, Python, SQLite, and the confirmed interpreter path relative to the workspace |
| Preparation | Name of the clean extraction, `.venv-a` creation command, isolation result, and exit code |
| Scope | Checks already performed, conditions to repeat on another machine, and results still to be confirmed |

Exclude logins, tokens, contents of other people's files, and personal absolute paths from a shared record. A relative path, an environment label, and interpreter selection instructions are sufficient. For automating the record, revisit [the Module 2 checks](terminal-automation.en.md). To interpret failures, use [diagnosis in Module 5](python-error-diagnostics.en.md).

## Self-check

1. What does a match between the downloaded ZIP hash and the published value demonstrate?
2. Why does verifying an archive alone tell you nothing about whether its build can be repeated?
3. Which output shows that the SQLite version came from the chosen Python?
4. Where is `.venv-a` and why create it anew for an independent check?
5. What record fields help a colleague investigate when workspace preparation passes but the execution result differs?

<details>
<summary>Recall the theory</summary>

Artifact verification, environment confirmation, and repeatable execution answer different questions. Tie each conclusion in the record to its observation.
</details>

<details>
<summary>Hint. Separate inputs from results</summary>

Lay out the record as “archive → requirements → interpreter → observation.” Does each entry have a specific check?
</details>

<details>
<summary>Check your answers after trying</summary>

1. The received ZIP checksum matches the published value for the named artifact.
2. To check a build, independently create the artifacts under the same conditions and compare their bytes.
3. Check `sys.executable` and `sqlite3.sqlite_version` printed by the same process.
4. It sits in the extraction root alongside the variant. Creating a new environment from a verified Python lets a colleague repeat the step on their own computer.
5. Record the exact command, working directory, version, interpreter, input, expected and observed outputs, and exit code.
</details>

## Practice

### Make a clean extraction and folder map

Use the separate SHA-256 file to check the downloaded ZIP and its name. Extract after verification. Open the new root in VS Code. In the record, mark the start guide, A/B/C folders, manifest file, and location for the separate environment.

### Check variant A's requirements

Confirm the nested artifact SHA-256, locate the requirements in `DEPENDENCIES.md`, and check the running Python and SQLite versions. Create `.venv-a` and record all five observations from the environment probe. To repeat, return to the parent directory and make a separate extraction. Compare the input file hashes and the evidence of isolation.

### Hand off the record for an initial check

Give a colleague the record and a link to the source kit. They should be able to verify the download, locate the extraction root, and confirm tool versions. Mark the functional Service Desk run for the next lesson.

<details>
<summary>Hint 1. Start with observations</summary>

Check the extraction root's file list and confirm that `sys.executable` names the Python that printed the SQLite version. Record the working directory and the command that produced your observations.
</details>

<details>
<summary>Hint 2. Scope your conclusion</summary>

Matching the download hash and versions verifies the input artifact and environment conditions. To establish an execution result, use a fixed input, run the program, and compare its observed output.
</details>

<details>
<summary>Compare with an example after trying</summary>

The baseline record contains a verified download, version 1.1.2, two matching checksum pairs, OS and architecture, tool versions, and isolation of `.venv-a` without external packages. A functional Service Desk run and data checks require separate evidence.
</details>

### Transfer

Choose a small teaching project without external services. Split its record into kit provenance, environment preparation, and execution result. Propose one independent check for each section and name an observation that would make it pass.
