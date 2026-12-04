# Workshop case. Quality of the first Service Desk increment

The workshop is accepting a local training request log. M3 agreed on registration and lookup, replay and conflict, preservation of a request during a simulated notification failure and minimal provider projection. After the successful path, the workshop checks the numbering boundary, exact comparison and the order of observations.

## Test conditions

Use a separate copy from the M4 starter archive. Open `examples/nexus-service-desk/` in the extracted archive and select fresh database files for manual scenarios. The accepted M3 sources and live Nexus do not use these teaching changes. The commands run local Python and SQLite operations. Use the synthetic values `staff-a`, `staff-b`, `A-17`, `A-18` and your own teaching inputs.

| Requirement | What the operator expects | What to check |
| --- | --- | --- |
| R1 | Once committed, a request can be found in a new process | Same SQLite file, issued number, exact contents and safe behaviour on write failure |
| R2 | Same employee and key with exact input yields the prior number, changed input yields a conflict | Exact equipment and description equality and preservation of the original row |
| R3 | A simulated refusal or unknown dispatch outcome leaves the request intact | Independent request lookup, observation history and `PENDING` task state |
| R4 | Provider projection contains only the number | Exactly one key, `requestNumber`, inside `payload` |

## Investigation signals

| Defect | Trigger the signal | Compare |
| --- | --- | --- |
| M4-D01 | Register ten requests with distinct keys in a fresh file, then run `find` for the tenth number in another process | `R-109` and `R-110` were issued and stored. Verify the rows independently of search. An absent number should yield `not_found` |
| M4-D02 | Register `"Panel noise"`, then send `"Panel noise "` with the same employee and key | Check the required `key_conflict`, earlier number and description in the file. Compare with an unchanged replay |
| M4-D03 | On an existing request, run `observe` with `REJECTED_BEFORE_ACCEPTANCE`, then `UNKNOWN` | Compare `observation` in the second `recorded` response with the latest history row. Verify `dispatchStatus` and the request separately |

For a manual scenario, create a separate database first. Initialisation refuses to overwrite an existing file.

```sh
python -B -m service_desk --db ./quality-lab.db init
```

In PowerShell, use a sequence of registrations for M4-D01. Use the issued number in the next run.

```powershell
1..10 | ForEach-Object {
  Get-Content -Raw -Encoding UTF8 service_desk/examples/valid.json |
    python -X utf8 -B -m service_desk --db ./quality-lab.db register --employee staff-a --key "boundary-$_"
}
python -B -m service_desk --db ./quality-lab.db find R-110
```

In Bash, provide the same teaching JSON through input redirection.

```sh
for number in {1..10}; do
  python -X utf8 -B -m service_desk --db ./quality-lab.db register --employee staff-a --key "boundary-$number" < service_desk/examples/valid.json
done
python -B -m service_desk --db ./quality-lab.db find R-110
```

For M4-D02, start with a different file or use a new key. Prepare two JSON files with identical `equipmentCode` values and descriptions that differ by one space before the closing quote. For M4-D03, use an existing request number in the teaching file. Preserve the distinction between an observation outcome and a dispatch task state.

```sh
python -B -m service_desk --db ./quality-lab.db observe R-101 REJECTED_BEFORE_ACCEPTANCE
python -B -m service_desk --db ./quality-lab.db observe R-101 UNKNOWN
python -B -m service_desk --db ./quality-lab.db find R-101
```

## Evidence to submit

Record each command, separate database path, expected and actual results, cause and corrected version. Preserve red and green runs with the same checks. Run the M3 regression suite and explain why a passing suite alone leaves untested cases. Q1/Q2 and CR-01/CR-02 remain outside this step.
