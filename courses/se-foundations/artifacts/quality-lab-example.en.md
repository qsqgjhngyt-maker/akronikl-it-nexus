# Worked report. Evidence for three defect fixes

Compare this example with your report after investigating the defects. The table presents the target results of the teaching editions. Record your own environment and archive versions, dates, commands and observed output.

## Compare buggy and corrected behaviour

| Check | RED on the starter | Smallest correction | GREEN and neighbouring control |
| --- | --- | --- | --- |
| M4-D01. Issued number in another process | The file contains `R-110` but `find R-110` exits 2 with `not_found` | Pass the exact number through to the lookup and match it to the row identifier | `found` for `R-110` with exit 0 and matching contents. `R-109` remains findable and an absent number yields `not_found` |
| M4-D02. Changed description with the same key | `"Panel noise"` and `"Panel noise "` are treated as exact replay with the earlier number | Compare the equipment and raw description without losing the significant space | `key_conflict` with exit 2, no new number and an unchanged original row. Identical input still yields `replay` |
| M4-D03. New unknown observation | The second `recorded` response echoes the earlier confirmed rejection in `observation`. The latest history row contains `UNKNOWN` | Form the response from the newly recorded observation | `observation` is `UNKNOWN` and `dispatchStatus` is `PENDING`. The request is still available and history contains both observations |

In M4-D01, assess severity by the impact on an operator unable to retrieve an already saved request. Give it high priority before a review requiring ten or more registrations. Reading the row independently rules out loss of the record. Comparing the search argument with the actual lookup key tests the cause.

In M4-D02, an incorrect replay already returns the existing number. A row count alone cannot diagnose the response status. In M4-D03, the `recorded` wrapper and exit code 0 are valid on their own. Read the selected response field and the latest history row, then confirm `PENDING` on the corresponding task.

## Tests and decision

| Claim | Evidence to attach |
| --- | --- |
| The targeted test detects the stated defect | Starter log with the intended assertion failure in each of the three cases |
| The expected behaviour stayed fixed during the correction | Corrected edition log passes the same tests with their original inputs and assertions |
| The accepted scope has no regression in the checked cases | Log of all 15 earlier M3 scenarios, including commits, rollbacks, replays, conflicts and the projection |
| Evidence limits are explicit | Each result in the matrix maps to R1–R4. CLI and test runs are listed separately and repeat executions are counted as repeats |

Local training acceptance is possible after reproducing these results and reviewing the change log. Duplicate fixture setup can be a separate debt entry, with the first mismatch or a third copy prompting review. D01–D03 fix traced violations. Permissions, external delivery and load require independent evidence. The decision records Q1/Q2 and CR-01/CR-02 as outstanding.

## Transfer example

A laboratory loans meters and labels its tenth entry `L-110`. A reviewer saves ten synthetic rows, reads the last one from another process and compares the number and equipment type. The control uses the existing `L-109` and absent `L-111`. If the stored row exists but the lookup substituted another identifier, forward the original identifier unchanged. Repeat the same checks after the fix and attach the log from a separate file.
