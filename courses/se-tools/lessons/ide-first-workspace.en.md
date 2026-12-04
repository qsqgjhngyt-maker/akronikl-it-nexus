# Getting to know a professional IDE

**Outcome.** Open the training project as a folder in VS Code, put two files into separate editor groups, and use the terminal to confirm that Python can see the project from the selected directory.

**What you need.** VS Code, PowerShell, the Python interpreter you checked in Module 1, and the Module 3 starter based on Service Desk 1.1.2. Extract the starter into a dedicated training directory. For the exercises, use the `workspace/` folder inside the kit.

## Open the training folder

A text editor lets you read and change a file. An integrated development environment, or IDE, connects those actions with project search, checks, and program execution. VS Code provides tools for working with folders and text. Language extensions add operations that require insight into the code.

1. In VS Code, select **File → Open Folder…**. The default Windows shortcut is **Ctrl+K**, then **Ctrl+O**.
2. Select the `workspace` folder. With the correct folder open, you can see `intake` alongside `service_desk`. Check this before running a command.
3. If VS Code prompts for Workspace Trust, first confirm that you opened your own extracted Academy training copy. Keep unfamiliar folders in Restricted Mode and browse the files there. When running the trusted kit, scope trust to the intended folder.

Opening a single file shows its contents. Opening a folder also sets the scope for Explorer and project search. Layout, language, and keybindings can differ, so the lesson also identifies the commands by their menu names. [VS Code interface](https://code.visualstudio.com/docs/editing/getting-started/userinterface), [Workspace Trust](https://code.visualstudio.com/docs/editing/workspaces/workspace-trust), [Keyboard shortcuts](https://code.visualstudio.com/docs/reference/default-keybindings)

## Read the VS Code interface

**Explorer** sits in the side bar. Open it through **View → Explorer** or **Ctrl+Shift+E**. The arrow next to a folder expands its contents. Begin by expanding `service_desk` and then `tests`.

```text
workspace/
  service_desk/
    __main__.py
    store.py
    tests/
      test_file_storage.py
  intake/
    main.py
```

The **editor** displays a selected file. Double-click `__main__.py` and `store.py` in Explorer so both tabs stay open. If a single click opens a preview tab, the next file may reuse that tab. To view both files together, select `__main__.py` on the left. In Explorer, right-click `store.py` and select **Open to the Side**. With the keyboard, press **Ctrl** and the backslash key to split the editor, then select the intended tabs in the two columns.

The **status bar** at the bottom shows information about the active file, including its language mode. The lower **panel** can show the terminal, output, and problems. To create a terminal, select **Terminal → New Terminal**. To show or hide the terminal panel, press **Ctrl** and the backtick key. Check that the active profile is PowerShell before typing. [Editor groups and tabs](https://code.visualstudio.com/docs/editing/getting-started/userinterface), [Terminal basics](https://code.visualstudio.com/docs/terminal/basics)

```mermaid
flowchart TD
    accTitle: Three ways to work with one training folder
    accDescr: Explorer shows the workspace tree, the editor displays open files, and the terminal runs a command from its actual working directory.
    W["The workspace folder"] --> E["Explorer displays the tree"]
    W --> R["Editor displays open tabs"]
    W --> T["Terminal has a working directory"]
    E --> F["Source and tests"]
    R --> G["Two editor groups"]
    T --> H["Get-Location and project help"]
```

## Separate the editor, extension, and Python

Standard VS Code provides Explorer, tabs, text search, a terminal, and basic Python syntax highlighting. Highlighting distinguishes elements such as strings and keywords. For Python definitions, references, type hints, and analysis, use the available **Python** and **Pylance** extensions from Microsoft. Check **Extensions** in the side bar or press **Ctrl+Shift+X**. The opening file exercises require no extension installation. [Python extension](https://marketplace.visualstudio.com/items?itemName=ms-python.python), [Pylance language support](https://marketplace.visualstudio.com/items?itemName=ms-python.vscode-pylance)

The interpreter runs the program. If the Python extension is available, open **View → Command Palette…** or **Ctrl+Shift+P**, select **Python: Select Interpreter**, and pick the Python installation you checked in Module 1. In the terminal use the full path to the same interpreter through `$workspaceInterpreter`. The palette lets you find a command by name even if the shortcut has changed. Selecting the interpreter in the editor alone does not identify the executable a short command will find in an already-open terminal. [Python in VS Code and environment selection](https://code.visualstudio.com/docs/languages/python)

## Check the project root and run help

Confirm that `$workspaceInterpreter` contains the chosen path from Module 1. If you opened a new terminal tab, set the variable again to your full Python path. Run the first two lines first. Continue once the working directory is your `workspace` copy and the file check returns `True`.

```powershell
Get-Location
Test-Path -LiteralPath './service_desk/__main__.py' -PathType Leaf
& $workspaceInterpreter -B -m service_desk --help
$LASTEXITCODE
```

`-B` stops Python from writing bytecode files. `-m service_desk` launches the training package from the project directory. `--help` displays usage. Look for `usage:`, the `init`, `register`, and `find` commands, and exit code 0. Running help does not create a SQLite database. If the module cannot be found, compare `Get-Location` with the expected file tree and check the Python path before retrying. The executed check covers the command and its output. The window and keybinding steps follow the VS Code guides.

The built-in Nexus environment can be used to open supported files and inspect their text. The external route in this lesson uses a folder on disk, PowerShell, and the selected Python. Pylance navigation in this module refers to external VS Code.

## Self-check

1. Someone opened only `__main__.py` for you. How do you check whether the project folder is open?
2. The second file reused the first file's tab. How can you keep both open and see them side by side?
3. A terminal opened in a different directory. What fact should you confirm before running `--help`?
4. Python has syntax highlighting, but Go to Definition is unavailable. Which part of the environment should you check?
5. Help lists commands and exits with code 0. What does this prove about startup, and what else would you need to check that a request was saved?

<details>
<summary>Recall the theory</summary>

Explorer shows the selected folder tree. The editor displays files and the terminal runs commands from its working directory. Understanding references in code depends on language support.
</details>

<details>
<summary>Hint. Find an observation for each part of the IDE</summary>

A tab name identifies one file. Explorer shows the root name. `Get-Location` reports the terminal directory. Program output and exit code tell you whether that command succeeded.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Explorer should show `workspace` with both `service_desk` and `intake`.
2. Double-click both files and split the active editor to the right.
3. `Get-Location` should show your `workspace` copy and the file check should return `True`.
4. Check Python language mode, the Python and Pylance extensions, Workspace Trust, and whether the extensions are active.
5. The result shows that Python could run the package help. Saving a request requires a separate write and read-back scenario.
</details>

## Practice

### Identify the root from its contents

Open your practice copy. Record the relative paths of the entry point, the storage file, and a test. Confirm that all three come from the same `workspace` folder.

### Tell tabs and groups apart

Open the entry point and the storage file side by side. Close one tab and reopen the same file from Explorer. Explain why closing the tab left the file on disk.

### Prove the project starts

Open the terminal and run the checks. Record the working folder label, the file-presence result, and the exit code of help. Include one command listed by help. The shared log only needs the training folder label, without your full personal path.

<details>
<summary>Hint 1. Compare two locations</summary>

Find `workspace` in VS Code Explorer, then check what `Get-Location` prints in the active PowerShell tab.
</details>

<details>
<summary>Hint 2. Find the file before trying to run the project</summary>

If `Test-Path` returns `False`, locate `service_desk/__main__.py` in Explorer and compare its path with the directory the terminal is using.
</details>

<details>
<summary>Compare with an example after trying</summary>

Example log. Explorer shows `workspace`. The left editor has `service_desk/__main__.py` and the right editor has `service_desk/store.py`. The tree includes `service_desk/tests/test_file_storage.py`. The terminal reports `True` for the file, help lists `find`, and the exit code is 0.
</details>

### Transfer

Open another small training project with a program and a check. Identify its root and two related files. Record what the tree proves and name one safe command that would separately verify startup. Take that command from the project's own documentation.

Next, trace a registration command through the source and tests. [Editing and navigating source code](ide-code-navigation.en.md)
