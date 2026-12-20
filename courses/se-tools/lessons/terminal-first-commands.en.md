# Getting started with the terminal

**Outcome.** Open PowerShell, identify the working directory, read help for a command, and check how a separate program reports success or failure.

**What you need.** The extracted starter kit with `examples/nexus-service-desk` and the Service Desk 1.1.2 package. If you have yet to download the kit, try the first commands and the exit-code exercise in your own training folder.

## Open the terminal and find the input prompt

In VS Code, select **File → Open Folder…** and open the extracted starter root, where `examples` is visible. Then select **Terminal → New Terminal**. The input area opens at the bottom. If the tab runs CMD or Bash, use the arrow next to the plus sign in the terminal panel and select **PowerShell** or **Windows PowerShell** from the available profiles. [VS Code terminal guide](https://code.visualstudio.com/docs/terminal/basics)

The terminal displays input and results. The shell, such as PowerShell, interprets the line and runs a built-in command or starts a separate program. Each shell tracks its working directory. Two tabs in the same terminal can therefore be in different directories.

```mermaid
flowchart LR
    accTitle: How a command becomes a result
    accDescr: The terminal sends input to the shell, which runs a built-in command or an external program and returns a result.
    A["Learner types a line"] --> B["Terminal"]
    B --> C["Shell interprets the command"]
    C --> D["PowerShell command"]
    C --> E["External program"]
    D --> F["Terminal displays the result"]
    E --> F
```

A typical prompt looks like `PS C:\Nexus labs\m2>`. It signals that the shell is ready for input and, by default, includes the current path. Yours can look different. Type only the command after the prompt and press **Enter** once per line.

```powershell
$PSVersionTable.PSVersion
Get-Location
```

The first line reports the shell version. Windows PowerShell 5.1 and PowerShell 7 can coexist. The second command shows the directory from which this shell will resolve the file paths that follow. If it differs from the folder you opened in the editor, open a new terminal tab in the intended folder or go there with `Set-Location`.

## Read a command from left to right

Predict what the next two lines will do. The first stays in the working directory. The second asks the shell to move to the specified directory.

```powershell
Test-Path -LiteralPath './examples/nexus-service-desk' -PathType Container
Set-Location -LiteralPath './examples/nexus-service-desk'
```

`Test-Path` checks an address and prints `True` or `False`. The `-LiteralPath` parameter takes the path as written, `'./examples/nexus-service-desk'` is its value, and `-PathType Container` asks for a directory. If the output is `False`, stop after the first line. Use `Get-Location` and look for `examples` in File Explorer. `Set-Location` usually produces no output when successful. Run `Get-Location` again and look for `nexus-service-desk` at the end.

```powershell
Get-ChildItem -LiteralPath './packages' -Name
Get-Help Get-ChildItem -Examples
Get-Command Get-ChildItem -Syntax
```

`Get-ChildItem` lists directory contents. Here `-Name` switches the result to names only, so it takes no following value. Find `SHA256SUMS.txt` and `service-desk-1.1.2.zip`. `Get-Help` requests examples for the named command. When local examples are unavailable, `Get-Command ... -Syntax` shows the parameters in your current shell. Consult the official help for an example of the parameter you need. [Getting help](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/get-help), [Get-ChildItem syntax](https://learn.microsoft.com/powershell/module/microsoft.powershell.management/get-childitem)

If an open quote changes the prompt to `>>`, the shell is waiting for the rest of the line. Press **Ctrl+C** to cancel the unfinished entry and type the complete command again. You can also use **Ctrl+C** to interrupt a running practice command. If it was writing files, check what had been saved before the interruption.

## Check the exit code of an external program

A PowerShell command may return objects or an error message. An external program also returns an integer exit code. On Windows the following example starts a child CMD process that immediately exits with the specified code. It leaves the practice directory and files untouched. Run the lines in order.

```powershell
cmd.exe /d /c "exit /b 0"
$LASTEXITCODE
cmd.exe /d /c "exit /b 3"
$LASTEXITCODE
```

`/d` disables AutoRun commands for this CMD process. `/c` runs the quoted command and closes the child shell. `exit /b` sets its exit code. You will see `0`, then `3`. Zero usually indicates success, and each program defines what its other codes mean. Read `$LASTEXITCODE` immediately after the external call you want to check. It holds the most recent exit code of that kind, so an older value tells you nothing about whether `Get-Location` worked. PowerShell has a separate `$?` status for checking its own commands. [PowerShell automatic variables](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_automatic_variables), [CMD options](https://learn.microsoft.com/windows-server/administration/windows-commands/cmd), [Exit command](https://learn.microsoft.com/windows-server/administration/windows-commands/exit)

## Tell the shells apart

**CMD on Windows**, in the corresponding terminal profile. The first command prints the current directory, the second prints bare names, and the third opens help. `cd` in CMD can also change directory when given a path. [Windows cd command](https://learn.microsoft.com/windows-server/administration/windows-commands/cd), [Windows dir command](https://learn.microsoft.com/windows-server/administration/windows-commands/dir)

```cmd
cd
```

```cmd
dir /b
```

```cmd
cd /?
```

**Bash on Linux or macOS**, when Bash is the active shell. This is a documented route, with execution on those systems still unverified. In the standard macOS terminal, check the shell profile before using the Bash `help` command. [GNU Bash manual](https://www.gnu.org/software/bash/manual/bash.html#Bash-Builtins)

```sh
pwd
ls
help cd
```

## Self-check

1. The editor has the starter kit open, but `Get-Location` shows a different directory. Where does the shell start looking for `./examples`?
2. Read `Get-ChildItem -LiteralPath './packages' -Name`. Which parameter takes a value and which enables an option?
3. `Set-Location` printed nothing. How do you check that it worked?
4. The command has no local examples. How do you discover its available parameters without installing help?
5. `cmd.exe` returned 3. You then ran `Get-Location`, and `$LASTEXITCODE` still shows 3. Which operation does that number describe?

<details>
<summary>Recall the theory</summary>

The prompt marks the input position. The shell decides what to run and uses the working directory to resolve relative paths. The success signal depends on what ran.
</details>

<details>
<summary>Hint. Look for an observation for each action</summary>

Keep the path, open editor tabs, syntax, examples, the program exit code, and the shell command result separate.
</details>

<details>
<summary>Check your answers after trying</summary>

1. It starts in the directory reported by `Get-Location` in this shell.
2. `-LiteralPath` takes `'./packages'`. `-Name` enables names-only output.
3. Run `Get-Location` again and inspect the path.
4. Run `Get-Command command-name -Syntax` and consult the official help if needed.
5. The child CMD process returned 3. `Get-Location` has a separate result.
</details>

## Practice

### Establish your own working directory

Open PowerShell in the starter kit. Record its version and current directory. From there find `examples/nexus-service-desk`, move to it, and show that the names inside `packages` include version 1.1.2.

### Predict a missing path without changing files

In `nexus-service-desk`, check what `Test-Path` returns for `./packages` and `./packages-training-missing`. Record both predictions first. If the second directory exists in your copy, choose another name that is absent. Return to the working path and confirm that the original files are still available.

### Record the result of an external program

Repeat the child CMD runs with codes 0 and 3. In your notes, describe what `Get-Location` reports, what CMD returns, and why each result confirms a different action.

<details>
<summary>Hint 1. Test one hypothesis</summary>

If the path is missing, first compare the current directory with the expected location. Then change only the path in the command.
</details>

<details>
<summary>Hint 2. Ask for the syntax</summary>

Checking a directory requires `-LiteralPath` and `-PathType Container`. If the form slips your mind, start with `Get-Command Test-Path -Syntax`.
</details>

<details>
<summary>Compare with an example after trying</summary>

Your log needs four observations. The path ends in `nexus-service-desk`. The 1.1.2 ZIP appears under `packages`. The present and missing directories return `True` and `False` respectively. The external programs return 0 and 3.
</details>

### Transfer

Ask a colleague for a different training folder. Use three short actions to confirm your shell, directory, and the presence of an agreed file. If it is missing, report the expected name, actual directory, and observed result.

Next, learn to read, copy, and verify the practice package. [Working with files and directories](terminal-files-and-paths.en.md)
