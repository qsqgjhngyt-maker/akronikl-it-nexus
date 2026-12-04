# Краткий справочник терминала

Работайте в учебной папке. Сначала сверяйте приглашение и каталог. Выполняйте команды по одной. Текст команд вводится без приглашения `PS …>`.

| Действие | PowerShell | Что проверить |
| --- | --- | --- |
| Показать текущую папку | `Get-Location` | Путь заканчивается на выбранную учебную папку |
| Показать содержимое | `Get-ChildItem -LiteralPath '.'` | Видны ожидаемые папки и файлы |
| Открыть каталог с пробелом | `Set-Location -LiteralPath './My lab'` | Команда `Get-Location` подтверждает новую папку |
| Узнать смысл параметра | `Get-Help Get-ChildItem -Parameter LiteralPath` | Путь используется буквально |
| Уточнить команду | `Get-Command dir` | В PowerShell `dir` может быть псевдонимом |
| Скопировать синтетический вход | `Copy-Item -LiteralPath './request.json' -Destination './request-copy.json'` | Есть отдельный файл в той же учебной папке |
| Прочитать JSON целиком | `Get-Content -LiteralPath './request.json' -Raw` | Видны все поля синтетической записи |
| Найти файлы | `Get-ChildItem -LiteralPath '.' -Filter '*.json'` | Вывод ограничен файлами нужного типа в выбранной папке |
| Проверить SHA-256 | `Get-FileHash -LiteralPath './packages/service-desk-1.1.2.zip' -Algorithm SHA256` | Сравнивайте 64 символа, а не префикс |
| Узнать код внешней команды | `$LASTEXITCODE` | Снимите значение сразу после внешнего процесса |
| Переменная среды | `$env:NEXUS_M2_LAB` | В ней хранится текстовый путь текущего учебного процесса |

Если `Get-FileHash` недоступен, установленный Python может прочитать хэш потоком.

```powershell
& $workspaceInterpreter -c "import hashlib, pathlib, sys; f=pathlib.Path(sys.argv[1]).open('rb'); print(hashlib.file_digest(f, 'sha256').hexdigest()); f.close()" './packages/service-desk-1.1.2.zip'
```

Ожидаемый SHA-256 учебного выпуска:

```text
3cb8a9eff05833a11f3aa45d4ce93b942e6b11888ab614013c68dbd155513b84
```

В PowerShell `1>` сохраняет поток результата, `2>` сохраняет диагностику, а `|` передаёт результат следующему шагу. Выбирайте новые файлы для результата и диагностики. Команды CMD `cd`, `dir /b` и команды Bash `pwd`, `ls` относятся к своим оболочкам. В этом комплекте проверяемый сценарий автоматизации относится к PowerShell 7.
