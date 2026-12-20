# What makes up a professional development environment

**Outcome.** You will describe the role of each tool in a program run, identify the minimum required for the Service Desk exercise and verify which interpreter your command uses.

A colleague sends you the Service Desk teaching package. You can see `release_lab.py` in your editor, but the launch reports an error. First identify where progress stopped: command lookup, interpreter startup, opening the script, reading the package or accessing the SQLite file. Replacing the entire toolset at once would hide the original cause.

You need to be able to open a folder, read a filename and type a command. For the first exercise, use Python already available in the teaching environment and a local terminal. Installing applications is outside this exercise. The [next lesson](local-workspace-and-versions.en.md) covers the working directory and selecting a version.

## From source text to a stored result

A **development environment** comprises the tools and conditions needed to repeat a task. The operating system (OS) provides processes, files and access permissions. An editor changes source text. A terminal displays input and output, while a command shell such as PowerShell interprets the command and starts a process. To verify a run, identify the source file, executable, working directory, input and observable outcome.

```mermaid
flowchart TD
    accTitle: Tools involved in a local run
    accDescr: The editor prepares a file, the shell selects an interpreter and the operating system starts a process with access to the teaching SQLite database
    A["Editor saves release_lab.py"] --> C["Script is available in the folder"]
    B["Shell reads a command from the terminal"] --> D["OS starts the chosen Python"]
    C --> D
    D --> E["Script reads arguments and verifies the package"]
    E --> F["Service Desk uses local SQLite"]
    F --> G["Command reports a status and exit code"]
```

| Tool or layer | What it does | What to check in this exercise |
| --- | --- | --- |
| OS | Opens files, starts processes and grants access to directories | Verify directory access and confirm a new process can read a stored request |
| Editor | Lets you read and edit text | Open the instructions in the unpacked directory and leave the package source intact |
| Terminal and shell | Read the command, start the tool and show its output | Run a probe and record its result |
| Interpreter and runtime | Execute the program and supply the components it uses | Print the active Python path, Python version and SQLite version from one process |
| Compiler and build tools | Transform the source and coordinate the steps that produce an artifact | Read the instructions and check whether this launch requires a separate compile step |
| Software development kit (SDK) | Supplies tools, libraries or interfaces for a platform | Check the project instructions, since the SDK contents depend on the platform |
| Version control system | Keeps a history of changes | Git may be installed. The teaching package for this run is already available |
| Debugger and tests | Help investigate a hypothesis and gather repeatable observations | Record the execution of a specific scenario and what the process returned |

A **runtime** consists of components that a program needs while it runs. In this project Python runs the script and provides the `sqlite3` module in its standard library. The module uses the SQLite library, which executes queries and stores records in a local file. Check the SQLite version using the Python that will run the project. The version of a separate `sqlite3` command, when available, belongs to a different executable tool.

Compilers and build tools have distinct roles. For instance, a C++ compiler transforms source text into object code, while a build system chooses which steps to run and which files to link. A Python implementation also has an internal code transformation step. Running the supplied Service Desk needs the selected Python and its libraries. This project has no separate user-facing compiler command for this launch.

An integrated development environment, or IDE, can combine editing, a terminal, run controls and debugging. Verifying behavior still starts with the actual process and working directory. An IDE's terminal and a separate PowerShell window can select different Python installations.

## Walk through one command

Run this probe in a PowerShell terminal. It starts a short piece of Python and prints three values. The expressions read the properties of the interpreter and library.

```powershell
python -c "import sys, sqlite3; print(sys.executable); print(sys.version.split()[0]); print(sqlite3.sqlite_version)"
```

1. The shell resolves the name `python` to a command. PowerShell can find an application, a function or an alias. Inspect the available choices with `Get-Command python -All` and compare the selection with the path printed by the program.
2. The `-c` parameter passes a short Python program as an argument. Importing `sys` exposes details about the current process, and importing `sqlite3` checks whether the module loads.
3. `sys.executable` prints the active interpreter path. `sys.version.split()[0]` extracts the Python version. `sqlite3.sqlite_version` prints the version of the SQLite library in use.
4. When sharing results with a colleague, record the versions and a label for the selected interpreter. You can replace the personal part of an absolute path with a placeholder.

If the command opens an application store or exits before printing its first line, interpreter execution remains unverified. Record the symptom and check whether you can select already available Python by its explicit path. See [PowerShell command precedence](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_command_precedence) and [Python on Windows](https://docs.python.org/3.12/using/windows.html). When you select a different interpreter, repeat the same short probe before running the project.

## Distinguish discovery from execution

Finding a tool on disk gives you one observation. Starting it, printing a version and loading a library give you another. Verifying the teaching package and finding a request from a new process verify the project itself. If `git --version` works, you have confirmed Git is available. That is a separate observation from running Service Desk.

The engineering team verified the reference run on Windows AMD64, PowerShell 7.6.9, Python 3.12.16 and SQLite 3.53.1. They installed the teaching package in a fresh lab directory. Git 2.52.0.windows.1 was present, and the project can run without it. These version values describe that particular run. Record the values from your own process and compare them with the requirements of the package you received.

## Self-check

1. What roles do the terminal, shell and Python play when you run a script?
2. PowerShell found the `python` command. What would show that the interpreter actually ran?
3. The editor's terminal and a separate window show the same Python version. How would you check whether both launched the same executable?
4. Git is available but importing `sqlite3` fails. Which tool or component should you investigate first for Service Desk?
5. The project comes as an existing package. Which observations would demonstrate a run with stored data as well as interpreter readiness?

<details>
<summary>Recall the theory</summary>

The shell resolves and launches the command, Python executes the script, and SQLite works with the file. A version is most useful together with the executable path, launch conditions and observable result.
</details>

<details>
<summary>Hint. Ask which operation is involved</summary>

Write a verb beside each tool in the table. Then identify separate evidence for finding it, running it and executing the project.
</details>

<details>
<summary>Check your answers after trying</summary>

1. The terminal provides input and output. The shell reads the input and selects the command. Python runs the script.
2. Run a short probe that prints a version or a path. Record its output and exit code.
3. Print `sys.executable` in both terminals. If several commands are available, compare the result with the shell's selection.
4. Determine which Python ran and whether it can import `sqlite3`. Git's version describes a version control tool.
5. Verify the package, launch the project in a separate directory, create a synthetic request and find it from a new process using the same database.
</details>

## Practice

### Identify the minimum tools

Read the instructions from the lab kit. Record the job of each tool and connect it to one step of the exercise. Identify what the terminal, selected Python and SQLite each do. Write down optional tools separately with their purposes.

### Record your first run

Run the short command from the explanation. Record the operating system, shell, a label for the Python path, the Python version and the SQLite version. If a second terminal is available, predict which values would match before running the same command there. Use the available environment for this run.

### Diagnose a difference

Pick an observation you have yet to confirm. Identify the layer involved and one command to check it. If both runs matched, consider a hypothetical discrepancy: the integrated terminal printed a different Python path. Describe how you would identify the cause and repeat the comparison.

<details>
<summary>Hint 1. Start with the process</summary>

Check what the shell resolves for `python`, then run it and compare with `sys.executable`. Write down the three fields you expect before executing the command.
</details>

<details>
<summary>Hint 2. Check the selected interpreter's library</summary>

If one terminal imports SQLite and another gives an error, compare the actual Python paths before checking the project package. Choose the same interpreter for the next run.
</details>

<details>
<summary>Compare with the example after trying</summary>

In the reference Windows run, PowerShell ran Python 3.12.16, which reported SQLite 3.53.1. The log records package verification separately from environment versions. If your values differ, describe what was verified on your machine and what still needs evidence.
</details>

### Transfer

A colleague sends you a tool inventory utility with written instructions. Identify two ways to learn which executable the shell will run, and propose one observation to check a record after one process exits and another starts. Bring those ideas to [preparing a separate working directory](local-workspace-and-versions.en.md).
