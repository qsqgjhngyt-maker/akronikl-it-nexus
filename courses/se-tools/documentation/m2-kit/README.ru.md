# М2. Терминал и проверка проекта

Распакуйте этот архив целиком в новую учебную папку с пробелом в названии. Откройте PowerShell в этой папке. `Get-Location` покажет путь, а `Get-ChildItem` — файлы комплекта. В корне находятся протокол, справочник и сценарий. Готовый Service Desk расположен в `examples/nexus-service-desk`.

Все операции выполняются с выделенными учебными копиями. Понадобится установленный Python 3.12+ с SQLite 3.37+. Для приведённой проверки сценария использовался PowerShell 7. В Windows PowerShell 5.1 проверены ручные действия. На проверочном ПК действующая политика 5.1 заблокировала штатный вызов отдельного файла `.ps1`. Если это происходит и у вас, зафиксируйте сообщение и выполните ручную часть.

## Ручной запуск

1. Запишите фактический путь к установленному Python в переменную `$workspaceInterpreter`. Введите `& $workspaceInterpreter --version` и убедитесь, что версия подходит. `&` запускает файл, путь к которому хранит переменная.
2. Откройте папку примера командой `Set-Location -LiteralPath './examples/nexus-service-desk'`. `-LiteralPath` использует указанный путь буквально. Сверьте `Get-Location`.
3. Проверьте вложенный архив 1.1.2. В [справочнике](terminal-commands.md) есть его полная контрольная сумма. Затем запускайте следующие команды по одной и записывайте ответы.

    ```powershell
    & $workspaceInterpreter -B release_lab.py --lab terminal-m2 verify packages/service-desk-1.1.2.zip
    & $workspaceInterpreter -B release_lab.py --lab terminal-m2 install packages/service-desk-1.1.2.zip
    & $workspaceInterpreter -B release_lab.py --lab terminal-m2 activate 1.1.2
    & $workspaceInterpreter -B release_lab.py --lab terminal-m2 run init
    ```

В новой папке ожидайте `verified`, `installed`, `active` и `initialized`. Если папка `terminal-m2` уже использовалась, выберите новое имя для всего прогона.

    ```powershell
    '{"equipmentCode":"A-17","description":"Terminal exercise"}' | & $workspaceInterpreter -X utf8 -B release_lab.py --lab terminal-m2 run register --employee staff-a --key M2-01
    ```

В свежей базе ожидаемый номер R-101. Подставьте свой фактический номер.

    ```powershell
    & $workspaceInterpreter -B release_lab.py --lab terminal-m2 run find R-101
    $LASTEXITCODE
    ```

Ожидайте `found` и код 0. Результат поиска взят из `terminal-m2/data.sqlite3` новым процессом. Зафиксируйте SHA этого файла перед проверками.

## Сценарий и проверка отказов

Вернитесь в корень распакованного комплекта. Откройте `check-workspace.ps1`. Выполните задачу по проверкам из [условия](lab-brief.md), затем вызовите сценарий.

    ```powershell
    & ./check-workspace.ps1 -ProjectRoot './examples/nexus-service-desk' -Python $workspaceInterpreter
    $LASTEXITCODE
    ```

Заготовка возвращает `todo` и 2. Выполненная работа должна вернуть `passed` и 0. Проверьте путь с пробелом, отсутствующую папку, отсутствующий файл, отличающийся архив и неуспешный тест. Для последнего случая в отдельной копии проекта перенесите `negative-cases/failing_test.py` в `checks/test_m2_intentional.py`. Ожидаемый итог правильно реализованного сценария — `tests_failed`, внутренний код 1 и внешний 3. Вернитесь к чистой рабочей копии и повторите поиск и проверку. Заполните [протокол](terminal-run-template.md).
