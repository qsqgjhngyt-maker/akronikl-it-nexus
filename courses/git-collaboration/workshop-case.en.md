# M1 lab. Two capacities for the same room

The training coordinator approved three seats for room 204. A proposal for four seats is already open in the editor. Build a history that lets another learner retrieve the approved version and locate the pending edit. Use synthetic material and hand over a record of the checks. [Find the starter archive](README.md) · [Record template](artifacts/portfolio-template.en.md)

## Set up

Start with `starter/booking.txt`, containing `room=204` and `slots=2`. Make a new folder for this lab, following lesson 2 with `booking.txt` instead of `rules.txt`. Choose a fresh folder name. Confirm that `git rev-parse --show-toplevel` identifies that folder and `git remote -v` prints nothing. Use the same fictional local author and text settings. [Local repository setup](lessons/setup-local-repository.en.md)

## Assignment

1. Create the first commit with a capacity of two. Record its identifier.
2. Change `slots` to 3 and stage that version. Immediately edit the working file again and enter 4. Predict the left and right columns in short status, then read both diffs. Record each pair of values.
3. Create a second commit from the staged content. Read `booking.txt` from the commit and from disk. Confirm that 4 remains in the draft.
4. Create synthetic files at `local-output/run.txt`, `scratch.tmp`, and `notes.txt`. The first is generated output, the second is a scratch file, and the third is a note for discussion. Add ignore rules for the first two paths while keeping the note visible as untracked.
5. Temporarily add the path for the tracked `booking.txt` to the ignore file and observe whether its edit still appears in status. Keep the observation, then return the ignore file to the intended two rules.
6. Make a third commit containing only `.gitignore`. Check the final status, history, `HEAD:booking.txt`, and the rule that matches `local-output/run.txt`.

Work in the separate local folder. Keep the note and the proposal for four seats available for the next decision.

<details>
<summary>Hint 1. Find the three states</summary>

Write down the committed, staged, and working capacities in that order. The staged diff includes the committed value. The ordinary diff includes the last working value.

</details>

<details>
<summary>Hint 2. Confirm which rule matched</summary>

Run `git status --short --ignored` and `git check-ignore -v -- local-output/run.txt`. The second command names the rule file and line responsible for that match.

</details>

## Check the result

| Evidence to collect | Observable result |
| --- | --- |
| Two diffs before the second commit | Staged 2 → 3 and working 3 → 4 |
| Recorded and working file after the second commit | `HEAD:booking.txt` contains 3, working file contains 4 |
| Ignore checks | `local-output/` and `scratch.tmp` show `!!`, `notes.txt` shows `??` |
| Tracked file check | The modified `booking.txt` remains visible even with a temporary matching rule |
| Final history and status | Three training commits. The working edit to `booking.txt` and the untracked note remain |

<details>
<summary>Worked solution after your attempt</summary>

After the first commit, set the file with `Set-Content -LiteralPath booking.txt -Encoding ascii -Value @('room=204','slots=3')` and run `git add -- booking.txt`. Put 4 in the working file. At `MM booking.txt`, the staged diff shows 2 → 3 and the plain diff shows 3 → 4. Run `git commit -m 'Обновить вместимость до трёх мест'` to record the selected change.

Create the output folder and the three synthetic files. Put `/local-output/` and `*.tmp` on separate lines in `.gitignore`. Use `git check-ignore -v -- local-output/run.txt` to identify the matching rule. A temporary `/booking.txt` rule leaves the tracked edit visible. Return to the intended two rules, stage only `.gitignore`, and make the third commit. In ordinary short status, look for ` M booking.txt` and `?? notes.txt`.

</details>
