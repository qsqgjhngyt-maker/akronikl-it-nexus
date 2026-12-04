# Worked record after an attempt

In PowerShell 7.6.9, the teaching Service Desk 1.1.2 ran from a folder with a space. R-101 was recorded and found in a separate process. The check used Python 3.14.3 and SQLite 3.50.4. A separate manual Windows PowerShell 5.1 run returned the same registration and lookup statuses. The workstation's policy blocked direct script execution in 5.1.

| Condition | Status | Script exit | Test exit |
| --- | --- | --- | --- |
| Prepared workspace | passed | 0 | 0 |
| Unknown directory | project_directory_not_found | 2 | — |
| Required file missing | required_file_not_found | 2 | — |
| Teaching release archive changed | package_sha256_mismatch | 2 | — |
| An isolated test failed in its own copy | tests_failed | 3 | 1 |
| Returned to the clean teaching copy | passed | 0 | 0 |

The failed checks left the original working database intact. A separate lookup found R-101 and equipment A-17. The database SHA matched before and after verification. The student's report should contain their observations and explain the order of the checks.
