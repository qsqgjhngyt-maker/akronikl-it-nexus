# Контроль Service Desk 1.1.2

Выполните этот контроль после экспериментов с двумя версиями `nexus-lab-units`. Исходники Service Desk в этой папке совпадают с принятой заготовкой М2. Требования к Python и SQLite указаны в `DEPENDENCIES.md`. Подлинный учебный ZIP находится в `packages`. Контроль выполняется непосредственно из выделенной копии исходников.

Откройте PowerShell в корне распакованного комплекта. Используйте `$workspaceInterpreter` из М1 и новую учебную папку. Проверьте, что базы `service-desk/m4-teaching.sqlite3` ещё нет. Если файл уже есть, распакуйте заготовку в другую папку или выберите новое учебное имя базы во всех командах. Выполняйте команды последовательно и проверяйте вывод. Для чистой базы используйте номер, который напечатала команда `register`. В примере это `R-101`.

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

Ожидается пустой список установленных внешних дистрибутивов. `find` возвращает сохранённые номер, оборудование и описание. В `payload` одно поле `requestNumber`. Сравнение хэшей даёт `True`. Отдельный набор проверок заканчивается `Ran 15 tests` и `OK`.
