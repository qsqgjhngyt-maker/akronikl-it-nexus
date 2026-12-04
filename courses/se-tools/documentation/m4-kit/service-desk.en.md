# Service Desk 1.1.2 check

Run this control after experimenting with two versions of `nexus-lab-units`. The Service Desk sources in this folder match the accepted M2 starter. Review `DEPENDENCIES.md` for the Python and SQLite requirements. The approved training archive is in `packages`. This check runs from the separate source copy.

Open PowerShell at the extracted kit root. Use the `$workspaceInterpreter` from Module 1 and a fresh teaching folder. Confirm that `service-desk/m4-teaching.sqlite3` is absent. If it already exists, extract the starter again or choose a new teaching database name in every command. Run the commands in order and check each result. Use the request number printed by `register`. The example uses `R-101` for a clean database.

```powershell
& $workspaceInterpreter -m venv --without-pip './.venv-desk'
$deskPython = (Resolve-Path -LiteralPath './.venv-desk/Scripts/python.exe').Path
Push-Location -LiteralPath './service-desk'
try {
    & $deskPython -B -c 'import importlib.metadata as m, sqlite3; print(sqlite3.sqlite_version); print(list(m.distributions()))'
    & $deskPython -B -m service_desk --db './m4-teaching.sqlite3' init
    '{"equipmentCode":"A-17","description":"M4 environment check"}' | & $deskPython -B -m service_desk --db './m4-teaching.sqlite3' register --employee staff-a --key M4-01
    $before = (Get-FileHash -LiteralPath './m4-teaching.sqlite3' -Algorithm SHA256).Hash
    & $deskPython -B -m service_desk --db './m4-teaching.sqlite3' find R-101
    & $deskPython -B -m service_desk --db './m4-teaching.sqlite3' payload R-101
    $before -eq (Get-FileHash -LiteralPath './m4-teaching.sqlite3' -Algorithm SHA256).Hash
    & $deskPython -B -m unittest discover -s './service_desk/tests' -q
} finally {
    Pop-Location
}
```

Expect an empty list of installed external distributions. The `find` command returns the saved number, equipment and description. The `payload` command returns one field, `requestNumber`. The hash comparison gives `True`. The existing suite reports `Ran 15 tests` and `OK`.
