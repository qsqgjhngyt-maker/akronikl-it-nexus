# Worked Git M1 record

The room 204 lab recorded three approved seats and left the proposal for four in the working directory. These observations came from Windows with PowerShell 7.6.9 and Git 2.52.0.windows.1, run `run-ff88a28e`. Record your own identifiers when you repeat the lab.

| Checkpoint | `HEAD:booking.txt` | Index | Working file |
| --- | --- | --- | --- |
| After the first commit | 2 | 2 | 2 |
| Before the second commit | 2 | 3 | 4 |
| After the second commit | 3 | 3 | 4 |
| After the `.gitignore` commit | 3 | 3 | 4 |

Before the second commit, `git diff --staged` showed `slots=2` → `slots=3` and `git diff` showed `slots=3` → `slots=4`. After the commit, `git show HEAD:booking.txt` printed `room=204` and `slots=3`.

| Check | Observation |
| --- | --- |
| Repository boundary | The Git root matched the new training folder. No remotes appeared before or after the exercise. |
| History, from oldest to newest | `f36a8de` recorded the original two seats, `838081b` the approved three, and `1a44279` the ignore rules. |
| Exact ignore match | `git check-ignore -v -- local-output/run.txt` identified line 1 of `.gitignore` and the rule `/local-output/`. `scratch.tmp` matched `*.tmp`. |
| Previously tracked file | The edit remained visible when `/booking.txt` temporarily matched an ignore rule. |
| Final status | ` M booking.txt` and `?? notes.txt`. |

The second commit used the staged contents. The editor saved the subsequent edit to disk while the index still held three seats. The third commit added only `.gitignore`.
