# Set up Git and create a local repository

**Outcome.** Identify the Git executable in PowerShell, prepare a separate folder, and confirm the repository path and local author.

Your first useful result is a Git report that identifies your new training folder and an untracked file called `rules.txt`. The folder contains synthetic data. You can repeat the setup in a fresh copy.

## Check the installed command

Open PowerShell and run both commands.

```powershell
Get-Command git -CommandType Application
git --version
```

The first command looks for an executable in the current environment. The second asks Git to report its version. The verified run used `2.52.0.windows.1`. Your installation can report another version. If the command is missing, open the official Windows installation page. Choose the installer that matches the architecture shown under Windows Settings → System → About. Select the setup option that makes Git available from a command prompt. Open a new PowerShell window and repeat both checks. Installing the tool and verifying an installed tool are separate exercises. [Install Git for Windows](https://git-scm.com/install/windows) · [Git for Windows](https://gitforwindows.org/)

## Create the folder and verify its boundary

Download the M1 starter archive and its SHA-256 file from Documents and templates. In your downloads folder, run `Get-FileHash -LiteralPath './m1.en-starter.zip' -Algorithm SHA256` and compare the result with the value in the SHA-256 file. If they match, extract the ZIP into a fresh folder. [Open the course outline](../README.md)

Run this block from the extracted module kit that contains `starter\rules.txt`. Keep the kit outside your work repository. Save the path printed by `Get-Location` so you can return to the same training folder in a later PowerShell session.

```powershell
$m1Starter = Join-Path (Get-Location).Path 'starter/rules.txt'
if (-not (Test-Path -LiteralPath $m1Starter -PathType Leaf)) {
    throw 'Open the extracted M1 kit folder'
}
$m1Folder = Join-Path (Get-Location).Path ('m1-rules-' + [guid]::NewGuid().ToString('N'))
New-Item -Path $m1Folder -ItemType Directory
Copy-Item -LiteralPath $m1Starter -Destination $m1Folder
Set-Location -LiteralPath $m1Folder
Get-Location
git init -b main --template=
git rev-parse --show-toplevel
git status --short
```

The first steps make a uniquely named folder and copy in a single file. `git init` creates repository metadata. `-b main` sets the initial branch name, to be recorded with the first commit. An empty `--template=` skips copying templates, including template hook samples. Compare `rev-parse --show-toplevel` with the path of your fresh folder. Git may use forward slashes when it prints the path. `status --short` prints `?? rules.txt`, which identifies an untracked file. [git init manual](https://git-scm.com/docs/git-init) · [git status short format](https://git-scm.com/docs/git-status)

## Check where Git gets its hooks

A hook is a script Git can call during an operation such as a commit. A user or system setting can supply a hook directory even when the new repository was created without templates. Before your first commit, run this read-only check from the training folder.

```powershell
git config --show-origin --get core.hooksPath
$LASTEXITCODE
```

`--show-origin` identifies the source of a matching setting. For this exercise expect no setting line and exit code 1. A source line and exit code 0 mean a hook path is configured. If you get another result, read the command's message. In either case, pause before committing in this folder and continue in a training environment where the check gives the expected result. [git config manual](https://git-scm.com/docs/git-config)

## Set the training author

Stay in the training folder. Use a fictional author and an email on the reserved `example.invalid` domain for your exercise commits.

```powershell
git config --local user.name 'Nexus Learner'
git config --local user.email 'learner@example.invalid'
git config --local commit.gpgsign false
git config --local core.autocrlf input
git config --local --get user.name
git config --local --get user.email
git remote -v
```

`--local` writes to the repository's `.git/config`. The two queries should print the values you set. Signing is disabled for these synthetic commits in this folder. With `core.autocrlf input`, Git stages text with LF line endings. PowerShell may write CRLF in the working file, so normalizing on input helps isolate the line that actually changed. `git remote -v` should print nothing. [git config manual](https://git-scm.com/docs/git-config)

When you stage a file later, Git may print a warning about CRLF and LF. It describes line-ending normalization. An exit code of 0 and the expected `git status --short` line confirm that staging worked.

## Check your understanding

1. `rev-parse --show-toplevel` prints a neighboring project. Which step should you recheck?
2. How can `rules.txt` be present on disk while `git status` marks it with `??`?
3. Where does Git store the author details you set with `--local`?

<details>
<summary>Recall the checks</summary>

Identify the terminal folder, then the repository root. Verify those paths before acting on the files.

</details>


## Practice

### Record a short handoff

Record the Git version, path of your training folder, and status line. Open that exact folder in VS Code through File → Open Folder and locate `rules.txt`. An integrated terminal can start in a different location. Run `Get-Location` and `git rev-parse --show-toplevel` before continuing. If the editor is in Restricted Mode, use a separate PowerShell window in the training folder.

### Check the workspace boundary

<details>
<summary>First hint</summary>

If the two terminals show different paths, the commands are starting in different working directories. Compare the current directory with the training repository root first.

</details>

### Compare the record with the terminal

<details>
<summary>Next hint</summary>

Record the result of the `core.hooksPath` check before the first commit. The record should help a colleague distinguish your training folder from a neighbouring project.

</details>

<details>
<summary>Compare results after trying</summary>

The Git root and the new exercise folder agree. The short status contains one `?? rules.txt` entry. The local author is `Nexus Learner`. The remote list is empty.

</details>

[Next lesson. Working directory, index, and commit](worktree-index-commit.en.md)
