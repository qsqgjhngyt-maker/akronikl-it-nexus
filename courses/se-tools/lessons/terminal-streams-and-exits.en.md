# Managing command execution

**Outcome.** You will send data to a program, save results and diagnostics separately, check the exit code, and verify a successful repeat run.

A program printed a useful line and exited with code 2. These observations are easy to conflate in a terminal. Imagine a colleague only receives the result file. What else would they need to tell whether the operation succeeded?

## Prepare the terminal and identify the signals

Open PowerShell from Windows or in VS Code through Terminal → New Terminal. Check that the prompt begins with `PS`. A prompt such as `PS C:\Teaching folder>` shows the shell and the current location. Type the command after the prompt and press Enter. Copy only the commands inside the blocks. Enter `Get-Location` to confirm that you are in a separate teaching folder. Use the names `m2-result.txt` and `m2-diagnostic.txt` in a new practice folder. To repeat the exercise, use a new folder or choose fresh names for both files.

A program has **standard input** `stdin`, **standard output** `stdout`, and **standard error** `stderr`. Input can arrive from the keyboard or from an earlier command. Standard output provides data to the user or another program. Diagnostic messages travel in a separate stream. An **exit code** is a number the program returns to the shell when it finishes. The program defines the number's meaning. For the programs in this lesson, a successful run means 0. Interpret other codes using the program's instructions and observed output.

```mermaid
flowchart TD
    accTitle: Signals from one run
    accDescr: Input reaches the program, result and diagnostic streams are saved separately, and the shell receives the exit code
    IN["Input: text or file"] --> APP["External program"]
    APP --> OUT["Result on stdout"]
    APP --> ERR["Diagnostics on stderr"]
    APP --> CODE["Exit code"]
    OUT --> LOG["Check the recorded results"]
    ERR --> LOG
    CODE --> LOG
```

| Signal in PowerShell | What it shows | What to do |
| --- | --- | --- |
| Text on the left of the pipeline | Data for the next command | Use synthetic JSON for the teaching CLI |
| `> file` | The command's redirected output | Read it separately |
| `2> file` | The redirected error stream | Find the diagnostic line |
| `$LASTEXITCODE` | Exit code from the last native program or invoked script | Save it immediately, before another run replaces it |

PowerShell also distinguishes its own warning and information streams. These examples focus on the two output streams of an **external Python process**. Use `$LASTEXITCODE` to record the native process's exit code. The variable `$?` describes execution status for the most recent command and serves a different purpose.

## Save two files and read the exit code

Use the verified `$workspaceInterpreter` path from the earlier exercise. If it is missing in this tab, obtain it using the same method that selected Python in M1. The call operator `&` invokes that path. Option `-B` asks Python to skip writing bytecode files. Option `-c` runs the short code string. This example prints a line to each stream and deliberately exits with 2.

```powershell
& $workspaceInterpreter -B -c "import sys; print('result'); print('diagnostic', file=sys.stderr); sys.exit(2)" > './m2-result.txt' 2> './m2-diagnostic.txt'
$probeExit = $LASTEXITCODE
```

The first line runs the experiment. The second saves its exit code. Now read the two files separately. The parameter `-LiteralPath` uses the path as written.

```powershell
Get-Content -LiteralPath './m2-result.txt'
Get-Content -LiteralPath './m2-diagnostic.txt'
$probeExit
```

In the recorded Windows PowerShell 5.1 and PowerShell 7 teaching runs, the first file contained `result`, the second included `diagnostic`, and the exit code was 2. Compare all three with your run. Windows PowerShell 5.1 may wrap native diagnostics in additional error details. Starting in PowerShell 7.4, redirecting a native command's `stdout` preserves its byte stream. Compare the text and code here. For example, successful `Get-Content` only shows that its own file read worked. That action is separate from the stored exit code of the earlier process. If the practice command hangs, try Ctrl+C in its tab, check for partial files, and repeat in a new folder. [PowerShell redirection](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_redirection). [PowerShell automatic variables](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_automatic_variables).

## Send input and inspect a process setting

The `|` operator passes a command's output onward. PowerShell commands can send objects, such as files with names and sizes. The next example uses plain text on the left and an external Python process receiving the line on `stdin` on the right.

```powershell
'A-17' | & $workspaceInterpreter -B -c "import sys; print(sys.stdin.readline().strip())"
$inputExit = $LASTEXITCODE
```

Expect the word `A-17` and exit code 0. The function `readline()` reads a line and `strip()` removes whitespace from its edges. This exercise checks transfer of input. Service Desk receives a synthetic JSON request through `stdin` in a similar way. You will return to registration and separate readback in the next lab.

An **environment variable** holds text that a child process can inherit from its shell. An ordinary PowerShell variable such as `$probeExit` belongs to the current script scope. The experiment changes a temporary teaching setting for this PowerShell process. To finish the experiment, close the separate practice tab or use the last assignment to restore its original value. The example uses its own variable name. Global environment paths and system settings play no part in this exercise.

```powershell
$oldMode = $env:NEXUS_TRAINING_MODE
$env:NEXUS_TRAINING_MODE = 'sandbox'
& $workspaceInterpreter -B -c "import os; print(os.environ.get('NEXUS_TRAINING_MODE', 'unset'))"
$modeExit = $LASTEXITCODE
$env:NEXUS_TRAINING_MODE = $oldMode
```

Python reads the value through `os.environ` and should print `sandbox`. Compare that with `$modeExit`. If it prints `unset`, verify that the assignment and the program ran in the same tab. Record only the teaching value in your log. [PowerShell environment variables](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_environment_variables).

## Self-check

1. A process prints `result` and exits with 2. What would you preserve to decide whether to use the result?
2. Which operator sends diagnostics to a separate file?
3. Why should you save the exit code immediately after running the program?
4. How does passing a line through a pipeline differ from an environment variable?
5. PowerShell reads a log successfully after Python failed. How do you distinguish the two events?

<details>
<summary>Recall the theory</summary>

An external program has input, two output streams, and an exit code. Save results and diagnostics to separate files. The code belongs to its own run and helps you interpret both files.
</details>

<details>
<summary>Hint. Tie each observation to the run</summary>

Put three cells side by side for normal output, diagnostics and the stored code. Record which command created those observations and when you read them.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Preserve both output files, code 2, the command, and the selected program's success rules.
2. The operator `2> file` redirects errors separately from normal output.
3. A later native process can replace `$LASTEXITCODE`.
4. The pipeline sends data into the program. The environment setting is inherited at launch and read by name.
5. Compare Python's stored code with the result of reading the log. Each observation describes its own action.
</details>

## Practice

Show that you can identify a failure and preserve the signals from one run. Use a new teaching directory and record the PowerShell version. Keep your notes with the experiment files.

### Predict standard output and diagnostics

Write down which file should contain each line and predict exit code 2. Run the redirection example. Record the diagnostic message and the run that produced it.

### Compare with a successful repeat run

Use a new folder. Change only `sys.exit(2)` to `sys.exit(0)` and repeat the experiment. Save the code and compare the two logs. Explain why a message on stderr alone does not determine the exit code.

### Send a teaching value

Repeat the pipeline example with a new synthetic code. Confirm that the line was read and the code matches your expectation. Change the temporary mode, start a new process, and restore the tab's original state. Record where the program got its input and where it read its setting.

<details>
<summary>Hint 1. Check one command</summary>

Open both files after saving `$LASTEXITCODE`. If an outcome differs, check the current folder and the selected Python path first.
</details>

<details>
<summary>Hint 2. Compare two codes with the same output</summary>

When you change only `sys.exit`, both files contain the same text. The stored code shows the difference. Record it as an observation from your run.
</details>

<details>
<summary>Compare with the example after trying</summary>

The expected record contains two commands, separate result and diagnostic files, and codes 2 and 0. The pipeline output contains your new synthetic code. In the environment example the next process sees the temporary mode from the current tab.
</details>

### Transfer

Imagine a teaching CLI for library loans. Supply a synthetic number, define different signals for a found and missing record, and show how you would save the result, the reason for rejection, and the code from each run.
