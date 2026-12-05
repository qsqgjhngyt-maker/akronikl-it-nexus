# Read history and keep temporary files out of Git

**Outcome.** Find a decision in Git history, check what an ignore rule does, and reproduce the three file states in a separate lab.

A colleague opens the workshop folder and reads a limit of four in the working file. The team last agreed to three. To answer which rule was agreed, point to the commit and account for the edit that is still being discussed.

## Read the agreed snapshots

Start in the same training folder with the two commits from the previous lesson.

```powershell
git --no-pager log -2 --oneline
git --no-pager show HEAD:rules.txt
git --no-pager diff --no-ext-diff HEAD~1 HEAD -- rules.txt
git --no-pager diff --no-ext-diff -- rules.txt
```

`log -2` limits the result to two entries. `--oneline` prints an abbreviated commit identifier followed by the subject. Use `git rev-parse HEAD` to see the full identifier. Git hashes the commit object, which includes a reference to the snapshot, parent references, and metadata. Two learners can produce the same file content with different commit identifiers. Compare the snapshots to see which change each captured.

In this linear history `HEAD~1` names the parent of the current commit. The comparison of two commits shows `-mode=manual` and `+mode=review`. The plain diff after the second commit shows `-limit=3` and `+limit=4`. Within a diff hunk, `-` marks the old line and `+` marks the new line. The `---` and `+++` headers identify the two sides of the comparison. [git log manual](https://git-scm.com/docs/git-log) · [git diff manual](https://git-scm.com/docs/git-diff)

## Decide which new files belong in the record

The experiment produces `cache/run.txt` and a scratch file, `session.tmp`. The source and the repeatable procedure are useful to your colleague. The temporary files can be generated during another run.

```powershell
New-Item -ItemType Directory -Path cache
Set-Content -LiteralPath cache/run.txt -Encoding ascii -Value 'synthetic output'
Set-Content -LiteralPath session.tmp -Encoding ascii -Value 'synthetic scratch'
Set-Content -LiteralPath .gitignore -Encoding ascii -Value @('/cache/','*.tmp')
git status --short --ignored
git check-ignore -v -- cache/run.txt
```

The leading slash in `/cache/` anchors that rule to the directory containing this `.gitignore`. The pattern `*.tmp` matches that extension at any depth in this part of the tree. With `--ignored` the short status includes `!! cache/` and `!! session.tmp`. `check-ignore -v` prints the rule file, line number, matching pattern, and path. The temporary files still exist on disk.

An ignore rule affects paths Git has yet to track. To see this, you can temporarily add `/rules.txt` to this exercise's `.gitignore` and check that the edited tracked file still shows as ` M rules.txt`. Keep the original two rules when you stage the file.

```powershell
git add -- .gitignore
git commit -m 'Исключить сохранённый вывод'
git status --short --ignored
```

The third commit records the ignore rules. The status still shows ` M rules.txt` because the suggestion to change the limit remains in the working directory. [gitignore documentation](https://git-scm.com/docs/gitignore) · [git check-ignore manual](https://git-scm.com/docs/git-check-ignore)

## Check your understanding

1. How can you prove that the review mode is committed and the limit of four is still a working edit?
2. How can you identify the exact rule that hides `cache/run.txt` from ordinary status?
3. What happens to an edited tracked file if you add its path to `.gitignore`?

<details>
<summary>Hint</summary>

For the first question, choose two pairs of states to compare. For the third, start by asking whether the path already appears in a commit.

</details>

<details>
<summary>Compare after trying</summary>

Compare the first two committed snapshots, then compare the index with the working file. Run `git check-ignore -v -- cache/run.txt` to see the rule `/cache/`. An edited tracked path remains visible in status even when it matches an ignore pattern.

</details>


## Lab

### Connect the decision to the file

Save the first two commit identifiers and the diff between those commits. Save the working diff next to them. Identify one generated path that matches an exact ignore rule and a file your colleague still needs to see. Apply the workflow to a separate training folder in the independent lab.

### Solve the room 204 scenario

Start a fresh folder with `booking.txt` from the M1 pack. Complete the independent room 204 scenario. The offline pack includes the starter lines and hints. [Read the lab brief](../workshop-case.en.md)

<details>
<summary>First hint</summary>

When you see `MM booking.txt`, write down the three values. Take the relevant pair for the working diff, then the pair for the staged diff.

</details>

### Collect the evidence

Record the results from your own run. Compare the tracked and working versions, the exact ignore rule, and the three commits. [Record template](../artifacts/portfolio-template.en.md)

<details>
<summary>Next hint</summary>

The status alone does not name an ignore rule. Read `git check-ignore -v -- local-output/run.txt`, then verify that `notes.txt` is still visible.

</details>

<details>
<summary>Compare results after trying</summary>

`HEAD:booking.txt` contains three seats and the working file contains four. The third commit records the ignore rules. `notes.txt` remains visible as `??`, and the edit to the tracked `booking.txt` still appears. Compare your observations and explanation with the [worked record](../artifacts/portfolio-example.en.md).

</details>
