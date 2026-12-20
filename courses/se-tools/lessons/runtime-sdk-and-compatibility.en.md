# SDKs, runtimes, and development tools

**Outcome.** Read a downloaded project's requirements, identify the Python executable actually running, measure Python and SQLite versions separately, and decide which component to check when startup fails.

**What you need.** VS Code or a separate PowerShell window, the interpreter you verified in Module 1, and `DEPENDENCIES.md` from the approved Service Desk 1.1.2 archive. Read it in an archive viewer or extract it to a dedicated training copy. Your installed tools are enough for this lesson.

## Separate build tools from execution tools

Imagine the same training Service Desk archive starts on a colleague's computer but reports an error when you run it. Before editing its code, find out what runs it and which capabilities it expects. The word **version** can refer to the language standard, a particular tool, the project, or one of its libraries.

| What to identify | Why it matters | Example |
| --- | --- | --- |
| Language version or mode | Determines the syntax and language rules available | Python 3.12, the C++17 standard |
| Tool version | Identifies the implementation that runs or builds the code | The running CPython version, the GCC compiler version |
| Runtime | Provides the execution environment and components the program uses while running | The selected Python and its available SQLite library |
| Software development kit, or SDK | Provides tools and resources to develop for a particular platform | Windows SDK supplies headers, libraries, and build tools for Windows |
| Project or dependency version | Associates behavior with a particular release | Service Desk 1.1.2, the training package `nexus-lab-units` 1.0.0 or 2.0.0 |

An **interpreter** executes a program in its environment. In CPython, source is first translated into internal bytecode, which the interpreter executes. A **compiler** translates code from one representation to another. In a typical C++ build, the compiler produces object files and the linker combines them with the required libraries to make a program. Runtime libraries can also affect whether that program starts. Selecting C++17 and identifying the GCC version answer different questions. [Python 3.12 glossary](https://docs.python.org/3.12/glossary.html), [Language standards in GCC](https://gcc.gnu.org/onlinedocs/gcc/Standards.html), [Windows SDK overview](https://learn.microsoft.com/en-us/windows/apps/windows-sdk/)

```mermaid
flowchart TD
    accTitle: How project requirements relate to development tools
    accDescr: The project documents specify versions. A command or explicit path selects the executable. The run exposes language and library versions to compare with the requirements.
    R["Project requirements"] --> A["Python and SQLite minima"]
    C["Command name or path"] --> P["Python executable"]
    P --> V["Language version"]
    P --> S["SQLite version through sqlite3"]
    A --> K["Compatibility check"]
    V --> K
    S --> K
```

## Identify the project's libraries

The **standard library** is the collection of modules documented with the language or implementation. In Python, `sys`, `json`, `pathlib`, and `sqlite3` are standard library modules. The `sqlite3` module exposes the SQLite database library to Python. You can observe that library's version separately. Some Python builds omit SQLite support, so the interpreter's presence alone does not establish that the import works.

**Project modules** live in the project source. `service_desk` belongs to the project. A **third-party package** ships separately from the standard library and application source. In Module 4 two independent projects use different releases of the training package `nexus-lab-units`. The approved Service Desk 1.1.2 uses no additional package. Its `DEPENDENCIES.md` specifies Python 3.12 or newer and SQLite 3.37 or newer. Check the two versions independently. [Python standard library modules](https://docs.python.org/3.12/tutorial/stdlib.html), [Python sqlite3 and the SQLite version](https://docs.python.org/3.12/library/sqlite3.html)

## Check which Python PowerShell runs

In VS Code, open **Terminal → New Terminal** and use the PowerShell profile. First see what the shell finds for the short command `python`. To get your bearings, the second line prints the first five entries in `PATH`, the list of directories used to locate programs. It uses the separator supplied by the operating system. These commands read settings from the active process.

```powershell
Get-Command python -All -ErrorAction SilentlyContinue | Select-Object CommandType, Name, Source
$env:Path -split [IO.Path]::PathSeparator | Select-Object -First 5
```

If the first line shows nothing, the shell found no command by that name. If you get several matches, inspect `CommandType` and `Source`. A result may be an alias, an executable, or a launcher that selects an installation. A row shows that a command was found. Confirm a working Python by running it separately. [Get-Command](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/get-command), [PowerShell environment variables](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_environment_variables)

Use the full path you confirmed in Module 1. In a new tab, set `$workspaceInterpreter` again to the full path to your chosen Python executable. Quote the path if you enter it in an assignment. Run the first line below. If the variable is empty, restore the path before running the file check. Confirm that it returns `True`.

```powershell
$workspaceInterpreter
Test-Path -LiteralPath $workspaceInterpreter -PathType Leaf
```

The `&` operator runs the program at the path stored in the variable, including paths with spaces. `-B` stops Python from writing bytecode files. `-c` passes a short Python snippet. The output shows the actual process path, implementation name, and language version. PowerShell then prints the exit code.

```powershell
& $workspaceInterpreter -B -c 'import sys; print(sys.executable); print(sys.implementation.name); print(sys.version.split()[0])'
$LASTEXITCODE
```

If a file exists but fails to run, compare the shell message with what `Get-Command` found. If Python starts but its path differs from the expected installation, use `sys.executable` to check which installation you selected. For a shared report, record the environment label, implementation, and version. Keep the full personal path in your own notes. [Python command-line options](https://docs.python.org/3.12/using/cmdline.html), [Python process information](https://docs.python.org/3.12/library/sys.html)

## Compare both versions with the requirements

In the same PowerShell tab, run a separate `sqlite3` import. The `sqlite_version` attribute reports the SQLite library version used by this Python executable. Reading the attribute creates no database.

```powershell
& $workspaceInterpreter -B -c 'import sqlite3; print(sqlite3.sqlite_version)'
$LASTEXITCODE
```

If a number appears and the exit code is 0, the import worked. If the import fails, record the Python path and the error. Check whether your build includes SQLite support. If a separate approved installation is available, test it with the same commands. There is no need to edit `PATH` or install a package based only on a matching name.

Now compare the versions numerically. In the first result, `sys.version_info[:2]` takes two numbers, such as 3 and 12. In the second, `sqlite_version_info` contains the SQLite version as numbers. The `>=` compares a version against the minimum. Python 3.12 is newer than 3.9, even though alphabetic sorting can put those strings in a different order.

```powershell
& $workspaceInterpreter -B -c 'import sys, sqlite3; print(sys.version_info[:2] >= (3, 12)); print(sqlite3.sqlite_version_info >= (3, 37, 0))'
```

Two `True` results confirm both lower bounds on this computer. `False` on the first line identifies the Python version and on the second identifies SQLite. Passing the comparison is a reason to proceed to actual project startup and regression checks in later lessons. For example, you can separately confirm that the Service Desk provider payload still contains only `requestNumber`.

## Map the roles to JavaScript and C++

In JavaScript, Node.js can run programs outside the browser. npm uses the dependency declarations in `package.json`. In an applicable workflow, `package-lock.json` records the resolved dependency tree. In C++, a compiler builds source in the selected mode. CMake describes and configures the build. Its `find_package` command helps locate a package, while tools such as vcpkg manage C++ dependencies. For this lesson, you can check these roles in the documentation and work with your existing Python installation. [Node.js](https://nodejs.org/en/learn/getting-started/introduction-to-nodejs), [npm manifest](https://docs.npmjs.com/cli/v11/configuring-npm/package-json), [npm lockfile](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/), [CMake find_package](https://cmake.org/cmake/help/latest/command/find_package.html), [vcpkg versioning](https://learn.microsoft.com/vcpkg/users/versioning)

```mermaid
flowchart LR
    accTitle: Dependencies and execution in Python, JavaScript, and C++
    accDescr: Python imports modules from its selected environment. Node.js uses installed dependencies. C++ runs a separately built program.
    PY["Python: import"] --> V["Modules in the environment"]
    JS["Node.js: import"] --> N["Project dependencies"]
    CC["C++: build"] --> R["Program execution"]
```

## Self-check

1. The project documentation mentions C++17 and a GCC compiler version. What does each version identify?
2. You have an SDK, but the built program reports a missing component at startup. Which part of the environment should you inspect?
3. What are the sources of `json`, `service_desk`, and `nexus-lab-units`?
4. `Get-Command` found two entries for `python`. How do you measure the path and versions of the interpreter chosen for the project?
5. The project requires Python 3.12+ and SQLite 3.37+. You measure Python 3.12.4 and SQLite 3.36.0. Which minimum is met, which is missed, and what would you check next?

<details>
<summary>Recall the theory</summary>

The project, the language, and the executable have their own versions. Search settings influence which file a command name resolves to. The running process can report its own path and the version of an imported library.
</details>

<details>
<summary>Hint. Check two independent values</summary>

Identify what is executing the program. Then find a component that reports its own version. Compare both values with the stated requirements.
</details>

<details>
<summary>Check your answers after trying</summary>

1. C++17 identifies the language standard. The GCC version identifies a release of the compiler.
2. Check runtime requirements and the availability of the component. Having a development kit confirms availability of its tools.
3. `json` comes from the standard library. `service_desk` ships with the project source. `nexus-lab-units` is a separate package used in the other training projects.
4. Invoke the full path with `& $workspaceInterpreter`, read `sys.executable` and the Python version, and import SQLite separately to read its version.
5. Python meets the minimum. SQLite falls below its minimum. Check the SQLite library in the Python build that actually ran. If an appropriate installation is available, repeat both measurements with it.
</details>

## Practice

### Draft a compatibility record

Read the requirements for the Service Desk 1.1.2 training package. Record the source and both lower bounds. Leave room for the measured value, outcome, and next action. Explain the Service Desk, Python, and SQLite versions in your own words.

### Collect two observations on your computer

Find the short-command candidates, run the chosen Python by full path, and measure SQLite separately. Record the actual value and comparison result for each minimum. If you cannot obtain a version, write down why and choose one next diagnostic step. Use the installation label in shared notes.

### Simulate a missed requirement without reinstalling anything

Ask Python whether the first version component is 99. This is an intentionally unsuitable training condition. Predict the Boolean result and then the exit code. Explain both outputs.

```powershell
& $workspaceInterpreter -B -c 'import sys; print(sys.version_info[0] == 99)'
$LASTEXITCODE
```

<details>
<summary>Hint 1. Distinguish command completion from requirement satisfaction</summary>

The exit code 0 says the program evaluated the expression. The word `False` says the condition inside that expression was false.
</details>

<details>
<summary>Hint 2. Start from a known path</summary>

Reuse the selected `$workspaceInterpreter`. If `Get-Command` points elsewhere, check the actual `sys.executable`. Read the SQLite version separately with the same Python executable.
</details>

<details>
<summary>Compare with an example after trying</summary>

On the Windows test computer, the selected CPython reported version 3.12.16 and SQLite 3.53.1. Both comparisons returned `True`. The check for major version 99 printed `False` and exited with 0. Record the requirement source, your observations, and your decision. The next step is to test the project itself.
</details>

### Transfer

Choose another small training project with documentation you can read. Find where it states a tool version and requirements for one library. Write two commands or two verifiable actions to confirm the actual versions, and explain which observation would lead you to change the runtime. If the tool is unavailable on your computer, record that fact and keep the verification plan.
