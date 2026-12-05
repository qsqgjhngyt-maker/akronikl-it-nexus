# Working directory, index, and commit

**Outcome.** Compare one edit on disk, in the index, and in a commit. Record the agreed version while keeping the draft.

The team agreed to switch incoming requests to review. A separate proposal would increase the limit. How can you record the agreed version while keeping the proposal in your editor? Read the file from three places to find out.

## Commit the original rules

Continue in the training folder from the previous lesson. `git status --short` should show `?? rules.txt`. `Get-Content -LiteralPath rules.txt` should show `mode=manual` and `limit=3`. Use a fresh copy for this walkthrough if you already made a commit in that folder.

```powershell
git add -- rules.txt
git status --short
git commit -m 'Сохранить исходные правила'
```

`git add` stages the selected path. The `--` ends option parsing. The short status `A  rules.txt` indicates a new file in the index. `git commit -m` records a commit from the index, with the message after `-m`. Git now **tracks** the path and can compare its working contents with the index.

## Stage one version and keep editing

Predict which lines the next commit will contain. Then run the experiment.

```powershell
Set-Content -LiteralPath rules.txt -Encoding ascii -Value @('mode=review','limit=3')
git status --short
git add -- rules.txt
Set-Content -LiteralPath rules.txt -Encoding ascii -Value @('mode=review','limit=4')
git status --short
git --no-pager diff --no-ext-diff -- rules.txt
git --no-pager diff --no-ext-diff --staged -- rules.txt
```

Here `Set-Content` replaces the training file with two lines. After the first edit, status shows ` M rules.txt`. The leading space means the index agrees with the current commit and the working file differs. After the second edit, status shows `MM rules.txt`. The left column compares the index with the current commit. The right column compares the working file with the index.

| Source | Mode | Limit |
| --- | --- | --- |
| Current commit | manual | 3 |
| Index after `git add` | review | 3 |
| Working file after the next edit | review | 4 |

The index represents the proposed snapshot and refers to file content. Editing the working file again leaves the staged version in place until another operation updates the index. The first diff shows the proposed limit rising to four. The staged diff shows only the switch from manual handling to review. `--no-pager` prints directly to the terminal, and `--no-ext-diff` keeps the comparison inside Git. [git diff manual](https://git-scm.com/docs/git-diff)

```mermaid
flowchart TD
    accTitle: How the selected version reaches a commit
    accDescr: The old commit holds manual and a limit of 3. After the mode changes, git add copies review and a limit of 3 from the working file to the index. A later edit changes the limit on disk to 4. Git commit records review and a limit of 3 from the index, while the working file still has a limit of 4.
    W["Working file: review, 3"] -->|git add| I["Index: review, 3"]
    W -->|Edit the limit| D["Working file: review, 4"]
    I -->|git commit| C["New commit: review, 3"]
```

## Read the recorded snapshot

```powershell
git commit -m 'Сохранить режим проверки'
git --no-pager show HEAD:rules.txt
Get-Content -LiteralPath rules.txt
git status --short
```

Here `HEAD` points to the current branch, `main`. A new commit advances that branch. `HEAD:rules.txt` addresses the file in the current committed snapshot. It shows `limit=3`. PowerShell reads `limit=4` from disk. The right column in the short status still shows `M`. The two readbacks explain that status.

## Check your understanding

1. What would the next commit contain if you ran `git add -- rules.txt` again after setting the limit to four?
2. Why do the two diff commands show different lines when the status is `MM`?
3. Which two commands read the limit from the commit and from the working directory?

<details>
<summary>Hint</summary>

Draw three boxes. Update the index box when you add the file and the working box when you edit it.

</details>

<details>
<summary>Compare after trying</summary>

Staging again would put `limit=4` into the index. The ordinary diff compares the working file with the index. The staged diff compares the index with the current commit. Use `git show HEAD:rules.txt` for the recorded file and `Get-Content -LiteralPath rules.txt` for the working file.

</details>


## Practice

### Explain the edit that remains

Capture two sets of observations from your own run. First collect the two diffs at `MM`. Then collect the two limit values and short status after the commit. Explain why the draft survives and predict the index after the next `git add`. Leave the working file at four for the following lesson.

### Compare both diffs

<details>
<summary>First hint</summary>

With `MM`, list which two states each column compares. The left compares the commit with the index. The right compares the index with the working file.

</details>

### Check the recorded state

<details>
<summary>Next hint</summary>

Before predicting the effect of a second `git add`, write down the line from each state. Pick the one state that will change.

</details>

<details>
<summary>Compare results after trying</summary>

After the review-mode commit, `HEAD:rules.txt` still has `limit=3` and the working file has `limit=4`. `git diff --staged` is empty and `git diff` shows 3 → 4. The next `git add` would stage four. `HEAD` would stay as it is until a new commit.

</details>

[Next lesson. History, comparisons, and ignored files](history-diff-ignore.en.md)
