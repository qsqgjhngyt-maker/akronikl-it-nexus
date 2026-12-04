# Organizing a developer workspace

**Outcome.** You will open the precise folder for your teaching copy, match it to the terminal, verify the selected Python, and record the working setup.

The editor displays `__main__.py`, but the terminal command cannot find the project. A visible file can still belong to a directory different from the directory used for execution. Check the project root and interpreter path first to distinguish a setup issue from a program error.

## Open the project folder

Extract the starter to a separate teaching directory. In VS Code, choose File → Open Folder, select the nested `workspace` folder, and confirm. In Explorer on the left, find `service_desk`, `intake` and `checks`. Expand `service_desk` and open `__main__.py`. The tab title shows the file name, and the top of the tree shows the project root. VS Code calls the open folder a **workspace**.

Check the origin and contents of the teaching archive before running code. When Workspace Trust flags an unfamiliar folder, keep it in Restricted Mode and inspect the files. Parts of the terminal and extension features may be unavailable. Verify the origin of the teaching copy and observe the existing policy for your environment. [Workspace Trust](https://code.visualstudio.com/docs/editing/workspaces/workspace-trust).

```mermaid
flowchart TD
    accTitle: Workspace and project execution
    accDescr: Explorer and the editor open the project folder, while the terminal directory and the selected interpreter are checked separately
    A["Extracted workspace copy"] --> B["Explorer: files and tests"]
    A --> C["Editor: open source file"]
    A --> D["Terminal: working directory"]
    E["Selected Python"] --> F["Module launch and check"]
    D --> F
```

| Inside `workspace` | What it does |
| --- | --- |
| `service_desk/__main__.py` | Entry point, parameters and operation dispatch |
| `service_desk/store.py` | SQLite connection, persistence and readback |
| `intake/main.py` | Validation of the incoming request |
| `service_desk/tests` | Accepted file-backed database checks |
| `checks` | Check for the small M3 change |

## Verify the terminal and interpreter

Choose Terminal → New Terminal. In PowerShell, enter the commands after the `PS` prompt and press Enter. `Get-Location` shows the current directory. `-LiteralPath` uses the path as written, and `-PathType Leaf` checks for a file.

```powershell
Get-Location
Test-Path -LiteralPath './service_desk/__main__.py' -PathType Leaf
```

Expect the teaching `workspace` path and `True`. If you see the outer extraction folder or `False`, verify the opened folder and terminal path. An existing terminal tab can retain its earlier directory. [Integrated terminal](https://code.visualstudio.com/docs/terminal/basics).

An **interpreter** runs Python code. If the Python extension is already installed, use View → Command Palette or Ctrl+Shift+P to find `Python: Select Interpreter`. Select the verified path from M1. The extension adds interpreter selection for editor features. Verify the executable used by the terminal separately. Here `$workspaceInterpreter` contains the full path to the selected interpreter.

```powershell
& $workspaceInterpreter -B -c "import sqlite3,sys; print(sys.version.split()[0]); print(sqlite3.sqlite_version)"
```

Read the two lines with Python and SQLite versions. The exercise requires Python 3.12 or later and SQLite 3.37 or later. Record the versions and a short identifier for the interpreter. If the command cannot find the file, check the variable in this tab. [Python environments in VS Code](https://code.visualstudio.com/docs/python/environments).

## Identify the settings scope and select a route

Open File → Preferences → Settings or press Ctrl+,. The User tab shows personal editor settings. The Workspace tab applies to the open folder. Find word wrap and identify the tab where it is configured. A project `.vscode/settings.json` file holds folder settings when present. Reading the settings is enough for this lab. [VS Code settings](https://code.visualstudio.com/docs/configure/settings).

Nexus Project Studio and Code Studio support appropriate file exercises and short teaching examples in Python. The full Service Desk lab uses external Python in VS Code and PowerShell. Persistence across processes is demonstrated by reading a separate SQLite file. The built-in route is documented for the limited exercise. Record which operations you actually performed and in which environment.

## Self-check

1. How can you tell the name of the open file apart from the project root?
2. What should you check if the tree shows `service_desk` and the terminal path check says `False`?
3. Why record the SQLite version along with Python?
4. How do User and Workspace settings differ?
5. What evidence establishes that a Service Desk record persisted across processes?

<details>
<summary>Recall the theory</summary>

The workspace supplies the visible file tree. The terminal has its own current directory. External Python and the SQLite library define the execution environment. Verify each separately.
</details>

<details>
<summary>Hint. Separate three observations</summary>

Record the Explorer root name, the path shown by `Get-Location`, and the interpreter version on separate lines. Identify the command or interface element for each observation.
</details>

<details>
<summary>Check your answers after trying</summary>

1. The tab title names a file. The top of Explorer names the open folder.
2. Match `Get-Location` against `workspace`, then run `Test-Path` in the correct terminal.
3. The SQLite version establishes support for the teaching schema, and the Python version relates to code execution.
4. User settings customize the editor for a person. Workspace settings apply to the open project folder.
5. A separate command reading the same record number and original fields from the same SQLite file establishes persistence and readback.
</details>

## Practice

Open the teaching `workspace` and document the setup. Verify the root, integrated terminal and external Python before editing source files.

### Identify four roles in the tree

Open the entry point, request validator, storage module and tests folder. Write one short purpose for each. Record the folder you selected with Open Folder.

### Check the help launch

From the verified `workspace`, run the module with global help. The `-m` option locates a package by name and runs it as a program. `--help` displays parameters and commands.

```powershell
& $workspaceInterpreter -B -m service_desk --help
$LASTEXITCODE
```

Expect a list of commands including `find` and exit code 0. Save a short excerpt without personal paths. If the module is missing, verify the working directory before changing interpreters.

### Record what the result covers

Write down which steps ran in the editor, which ran in the terminal, and which are documented for the built-in environment. Preserve both version numbers and the help result. Flag interpreter selection through the extension if it was only documented.

<details>
<summary>Hint 1. Match the directories</summary>

Check that `service_desk` sits directly inside the current terminal directory. An open file tab alone cannot establish that the paths match.
</details>

<details>
<summary>Hint 2. Verify external Python selection</summary>

Run the command that reports both versions through the explicit path first. Then run global help in the same terminal and record the exit code.
</details>

<details>
<summary>Compare with the example after trying</summary>

A good record shows `workspace`, `True` for the entry point, two environment versions and exit code 0 for help. The map identifies validation, storage and tests separately. The result belongs to the selected teaching copy.
</details>

### Transfer

Take a small local book inventory project. Identify the root, entry file, tests folder, and a safe help command. Describe how to diagnose a mismatch between the open file and the terminal's current directory.
