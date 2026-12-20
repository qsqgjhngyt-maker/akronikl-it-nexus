# M2. Verify a project from the terminal

Extract the complete archive into a fresh training folder with a space in its name. Open PowerShell in that folder. Use `Get-Location` to see the path and `Get-ChildItem` to see the kit files. The report, reference sheet and script are in the root. The ready-to-run Service Desk is in `examples/nexus-service-desk`.

Work in dedicated teaching copies. The kit uses an installed Python 3.12+ with SQLite 3.37+. The script run was checked in PowerShell 7. Manual steps were checked in Windows PowerShell 5.1. The workstation's existing 5.1 policy blocked direct execution of a standalone `.ps1`. If this happens in your environment, record the message and continue with the manual route.

## Manual launch

1. Store the actual path to the installed Python in `$workspaceInterpreter`. Enter `& $workspaceInterpreter --version` and check the version. `&` invokes the file whose path is held in the variable.
2. Open the example directory with `Set-Location -LiteralPath './examples/nexus-service-desk'`. `-LiteralPath` takes the given path literally. Verify the result with `Get-Location`.
3. Check the embedded release 1.1.2 archive. The [reference sheet](terminal-commands.md) includes its full expected digest. Run the next commands individually and record each response.

    ```powershell
    & $workspaceInterpreter -B release_lab.py --lab terminal-m2 verify packages/service-desk-1.1.2.zip
    & $workspaceInterpreter -B release_lab.py --lab terminal-m2 install packages/service-desk-1.1.2.zip
    & $workspaceInterpreter -B release_lab.py --lab terminal-m2 activate 1.1.2
    & $workspaceInterpreter -B release_lab.py --lab terminal-m2 run init
    ```

In a fresh folder, expect `verified`, `installed`, `active` and `initialized`. Choose one new name for the entire exercise if you have already used the `terminal-m2` folder.

    ```powershell
    '{"equipmentCode":"A-17","description":"Terminal exercise"}' | & $workspaceInterpreter -X utf8 -B release_lab.py --lab terminal-m2 run register --employee staff-a --key M2-01
    ```

A fresh database should return R-101. Substitute the number from your actual result.

    ```powershell
    & $workspaceInterpreter -B release_lab.py --lab terminal-m2 run find R-101
    $LASTEXITCODE
    ```

Expect `found` and exit 0. A separate process retrieves the result from `terminal-m2/data.sqlite3`. Record the file's SHA before the checks.

## Script and failure cases

Return to the root of the extracted kit. Open `check-workspace.ps1`. Implement the checks in the [lab brief](lab-brief.md), then invoke the script.

    ```powershell
    & ./check-workspace.ps1 -ProjectRoot './examples/nexus-service-desk' -Python $workspaceInterpreter
    $LASTEXITCODE
    ```

The starter returns `todo` and 2. A completed check should return `passed` and 0. Check a path with a space, a missing directory, a missing file, a changed archive and unsuccessful tests. For the last case, copy `negative-cases/failing_test.py` to `checks/test_m2_intentional.py` in a separate project copy. A correct workspace checker should return `tests_failed`, underlying test exit 1 and script exit 3. Return to your clean copy, repeat the lookup and the check, and complete the [record](terminal-run-template.md).
