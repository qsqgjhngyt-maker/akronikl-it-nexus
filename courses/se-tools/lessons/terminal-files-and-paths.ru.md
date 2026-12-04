# Работа с файлами и каталогами

**Результат.** Вы найдёте точную версию учебного пакета, сравните SHA-256 исходного файла и его копии с опубликованным значением, распакуете проверенную копию и прочитаете README.

**Что пригодится.** В PowerShell открыта папка `examples/nexus-service-desk` из предыдущего урока. Для варианта с Python понадобится проверенный в М1 интерпретатор. [Первое знакомство с терминалом](terminal-first-commands.ru.md)

## Прочитайте адрес до запуска команды

Относительный путь `./packages/service-desk-1.1.2.zip` начинается в текущей папке. Абсолютный путь начинается от корня диска, например `C:\Nexus labs\m2\examples\nexus-service-desk\packages\service-desk-1.1.2.zip`. Папки `.` и `..` обозначают текущее место и уровень выше. Если имя содержит пробел, заключите путь целиком в кавычки. В PowerShell `-LiteralPath` уточняет, что адрес нужно взять как написан, даже если имя включает символы шаблона, например квадратные скобки.

```powershell
Get-Location
Get-ChildItem -LiteralPath './packages' -File
Test-Path -LiteralPath './packages/service-desk-1.1.2.zip' -PathType Leaf
```

`-File` ограничивает список файлами. `-PathType Leaf` проверяет, что по адресу находится файл. Если последняя строка вернула `False`, сравните рабочую папку с ожидаемой и проверьте имена в списке. Продолжайте, когда получено `True`. [Кавычки в PowerShell](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_quoting_rules), [Получение списка файлов](https://learn.microsoft.com/powershell/module/microsoft.powershell.management/get-childitem)

```mermaid
flowchart TD
    accTitle: От исходного архива до чтения README
    accDescr: Ученик находит файл и контрольную сумму, проверяет исходник и копию. При несовпадении он останавливается. Совпавшая копия распаковывается в пустое место.
    A["Рабочая папка и точное имя ZIP"] --> B["SHA-256 из доверенного списка"]
    B --> C["Копия в отдельном каталоге"]
    C --> D{"Оба SHA-256 совпали со списком?"}
    D -->|Да| E["Распаковать копию в новый каталог"]
    D -->|Нет| F["Остановиться и проверить файл"]
    E --> G["Найти и прочитать README"]
```

## Найдите нужную строку и сделайте копию

Сначала найдите эталонную строку в списке контрольных сумм из доверенной учебной заготовки. Знак `$` отмечает переменную. Присваивание имени `$sumList` сохраняет путь для следующих действий в этой вкладке.

```powershell
$sumList = './packages/SHA256SUMS.txt'
Get-Content -LiteralPath $sumList
Select-String -LiteralPath $sumList -SimpleMatch 'service-desk-1.1.2.zip'
```

`Get-Content` показывает содержимое файла. `Select-String` выводит только строки, содержащие введённый текст. Параметр `-SimpleMatch` заставляет искать точки и другие знаки буквально. Посмотрите, что после длинной строки символов стоит именно `service-desk-1.1.2.zip`. Если найдено несколько строк, выберите точное имя перед сравнением. [Чтение файлов](https://learn.microsoft.com/powershell/module/microsoft.powershell.management/get-content), [Поиск текста](https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/select-string)

Подготовьте отдельную папку для копии. Запускайте команды по порядку в той же вкладке. Если сработала проверка на существование, остановитесь и повторите весь блок с новым именем `$practiceDir`, например `'./terminal evidence second'`.

```powershell
$practiceDir = './terminal evidence'
if (Test-Path -LiteralPath $practiceDir) {
    throw 'Choose a new practice directory.'
}
New-Item -ItemType Directory -Path $practiceDir
$sourceZip = './packages/service-desk-1.1.2.zip'
$copyZip = Join-Path $practiceDir 'service desk copy.zip'
Copy-Item -LiteralPath $sourceZip -Destination $copyZip
```

`Join-Path` составляет адрес файла из папки и имени. Кавычки в `'service desk copy.zip'` сохраняют имя целиком. В `Copy-Item` первый адрес указывает исходный ZIP, а `-Destination` задаёт место и имя копии. [Копирование файлов](https://learn.microsoft.com/powershell/module/microsoft.powershell.management/copy-item)

## Сравните контрольные суммы исходника и копии

SHA-256 вычисляет 64 шестнадцатеричных символа по байтам файла. Одинаковые имена ничего не говорят о содержимом. При совпадении с хэшем из доверенного списка можно продолжить разбор принятого учебного пакета. Хэш сам по себе не удостоверяет автора файла.

**PowerShell с доступным Get-FileHash.** `-Algorithm SHA256` задаёт способ подсчёта, а `.Hash` извлекает только строку хэша из результата. [Get-FileHash](https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/get-filehash)

```powershell
$sourceHash = (Get-FileHash -LiteralPath $sourceZip -Algorithm SHA256).Hash
$copyHash = (Get-FileHash -LiteralPath $copyZip -Algorithm SHA256).Hash
```

**Windows PowerShell 5.1, если команды Get-FileHash нет.** Используйте `$workspaceInterpreter` с полным путём к Python из М1. Если вы открыли новую вкладку, заново задайте переменную по записанному пути. Сначала убедитесь, что `--version` показывает Python, и продолжайте лишь после успешного запуска. Передаваемый Python фрагмент читает байты файла по первому аргументу и печатает его SHA-256. Он подходит для этого небольшого учебного ZIP. [Python hashlib](https://docs.python.org/3.12/library/hashlib.html)

```powershell
& $workspaceInterpreter --version
$hashFile = 'import hashlib, sys; from pathlib import Path; print(hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest())'
$sourceHash = & $workspaceInterpreter -c $hashFile $sourceZip
$copyHash = & $workspaceInterpreter -c $hashFile $copyZip
```

После одного из вариантов сравните оба результата. Значение ниже соответствует строке о ZIP 1.1.2 в утверждённом списке. PowerShell в таком сравнении допускает разный регистр букв.

```powershell
$expectedHash = '3cb8a9eff05833a11f3aa45d4ce93b942e6b11888ab614013c68dbd155513b84'
$sourceHash
$copyHash
$sourceHash -eq $expectedHash
$copyHash -eq $expectedHash
```

Оба сравнения должны вернуть `True`. Если хотя бы одно вернуло `False` или команда показала ошибку, не распаковывайте файл. Сверьте имя и версию, источник скачивания и выбранную строку списка. После исправления повторите проверку.

## Распакуйте проверенную копию и откройте инструкцию

Сначала убедитесь, что новый каталог ещё отсутствует. Результат проверки должен быть `False`. Если он уже существует, задайте другое имя, например `'unpacked package second'`, и снова проверьте путь.

```powershell
$extractDir = Join-Path $practiceDir 'unpacked package'
Test-Path -LiteralPath $extractDir
```

**PowerShell с доступным Expand-Archive.** Эта строка распаковывает ZIP по адресу `-DestinationPath`. [Expand-Archive](https://learn.microsoft.com/powershell/module/microsoft.powershell.archive/expand-archive)

```powershell
Expand-Archive -LiteralPath $copyZip -DestinationPath $extractDir
```

**Windows PowerShell 5.1, если Expand-Archive недоступна.** Сначала можно посмотреть список элементов через `-l`, затем распаковать через `-e`. Используйте тот же выбранный Python. Альтернатива через Проводник — открыть меню учебной копии ZIP и выбрать **Извлечь всё…**, указав адрес `$extractDir`. Эту строку пути можно предварительно вывести в терминале. [Команды Python zipfile](https://docs.python.org/3.12/library/zipfile.html#command-line-interface)

```powershell
& $workspaceInterpreter -m zipfile -l $copyZip
& $workspaceInterpreter -m zipfile -e $copyZip $extractDir
```

После одного способа извлечения найдите README и прочитайте первые восемь строк. `-Filter` использует шаблон для поиска имени, а `-LiteralPath` продолжает принимать путь буквально. Параметр `-Encoding UTF8` нужен для корректного чтения исходного текста на русском.

```powershell
Get-ChildItem -LiteralPath $extractDir -Filter '*README*' -File
$readme = Join-Path $extractDir 'README.md'
Get-Content -LiteralPath $readme -Encoding UTF8 -TotalCount 8
```

В проверенном учебном архиве README лежит в корне распаковки и называет пакет версии 1.1.2. Прежде чем запускать что-либо из архива, определите, какой файл описывает установку или запуск. Этого чтения достаточно для текущего урока.

## Самопроверка

1. Почему относительный путь к ZIP сработал в одной вкладке, а во второй вернул `False`?
2. Что именно защищают кавычки в имени `'service desk copy.zip'`? Где действует `-LiteralPath`?
3. Для какой части проверки пригодится `Select-String` и почему здесь выбран `-SimpleMatch`?
4. У исходника и копии одинаковый SHA-256, но он отличается от строки доверенного списка. Как действовать?
5. Целевая папка уже существует. Как выполнить извлечение и проверить, что README относится к новому результату?

<details>
<summary>Вспомнить теорию</summary>

Относительный путь зависит от текущей папки. Отдельная папка сохраняет исходник. Сверка хэша сравнивает байты с выбранным доверенным значением.
</details>

<details>
<summary>Подсказка. Разделите три проверки</summary>

Путь отвечает за то, что вы нашли файл. Хэш отвечает за содержимое. Прочитанный README подтверждает, что извлечение в новый каталог дало нужный комплект.
</details>

<details>
<summary>Сверить ответы после попытки</summary>

1. Рабочие папки окон могут отличаться. Сначала проверьте `Get-Location`.
2. Кавычки передают имя с пробелами одним значением. `-LiteralPath` управляет тем, как команда читает это значение.
3. Он находит строку с точным текстом версии. `-SimpleMatch` не интерпретирует точки в версии как шаблон поиска.
4. Остановить извлечение, подтвердить ожидаемую версию и сверить доверенный источник. Затем повторить проверку.
5. Выбрать новый адрес, подтвердить, что его ещё нет, извлечь туда и прочитать README именно из этого каталога.
</details>

## Практика

### Найдите версию и объясните путь

Из папки `nexus-service-desk` найдите точный ZIP и его строку в доверенном списке. Запишите рабочую папку, относительный путь и имя пакета. Своими словами объясните, почему одного имени версии мало.

### Сверьте копию в каталоге с пробелами

Выберите своё новое имя учебной папки с пробелом. Сделайте одну копию ZIP. Перед вычислением запишите прогноз для двух сравнений. Повторите одно сравнение с учебным ошибочным значением `'wrong-training-hash'` и запишите, почему получили `False`. После этой проверки убедитесь, что сравнение с правильным значением снова возвращает `True`.

### Распакуйте копию и проверьте результат

Распакуйте её в новый каталог. Найдите README, зафиксируйте его путь и строку о версии. Запишите, какой файл следует прочитать дальше. Подтвердите, что исходный ZIP всё ещё доступен и его хэш совпадает со списком.

<details>
<summary>Подсказка 1. Выбирайте имя точно</summary>

Используйте строку списка, где имя заканчивается на `service-desk-1.1.2.zip`. Если вы повторяете работу, смените имя каталога копии и оставьте прежние файлы на месте.
</details>

<details>
<summary>Подсказка 2. Решите до извлечения</summary>

Отметьте три значения в одном журнале. Запишите результат списка, SHA-256 исходника и SHA-256 копии. Сверьте и только после этого открывайте архив.
</details>

<details>
<summary>Свериться с примером после попытки</summary>

Успешный результат содержит два совпадения с доверенным хэшем и отказ при сравнении с учебной неверной строкой. Копия и извлечённый README находятся в отдельной папке. Исходный ZIP остаётся на месте. README называет 1.1.2 и указывает `INSTALL.md` для установки.
</details>

### Перенос

Получив новый учебный ZIP с отдельным доверенным списком, сформулируйте тот же план без готовых имён. Покажите, где остановитесь при отсутствии файла, несовпадении хэша или уже занятом каталоге. Запишите результат одной успешной и одной неуспешной проверки.
