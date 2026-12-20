# Локальная практика с двумя версиями зависимости

В учебном комплекте два проекта обрабатывают одно число `250`. Проект A получает показание в сантиметрах и ожидает `2500` мм. Проект B получает показание уже в миллиметрах и ожидает `250` мм. Изменение единицы входа в версии 2.0.0 влияет на прежний вызов, поэтому проекты закрепляют разные версии.

`nexus-lab-units` — имя дистрибутива в `requirements.txt` и pip. `nexus_lab_units` — имя импорта. Оба wheel универсальные для поддерживаемых версий Python начиная с 3.12. У собственной библиотеки нет сторонних зависимостей. Лицензия учебных исходников MIT находится в `LICENSE` и в каждом wheel.

## Две отдельные среды Windows

Откройте PowerShell в корне этой учебной папки. Укажите в `$basePython` путь уже проверенного Python 3.12 или новее. Создайте новые папки окружений. Если учебное имя уже использовалось, выберите другое имя и подставьте его в последующую команду.

```powershell
& $basePython -m venv './.venv-a'
& $basePython -m venv './.venv-b'
$a = './.venv-a/Scripts/python.exe'
$b = './.venv-b/Scripts/python.exe'
```

Вызовите pip каждым интерпретатором. `--no-index` отключает поиск по индексам. `--find-links` указывает местную папку с wheel. `--require-hashes` требует совпадения с хэшами в файле требований. `--require-virtualenv` проверяет, что установка направлена в виртуальное окружение. Активация среды для вызова её полного пути не нужна.

```powershell
& $a -m pip --isolated --disable-pip-version-check --require-virtualenv install --no-index --find-links './wheelhouse' --require-hashes -r './project-a/requirements.txt'
& $b -m pip --isolated --disable-pip-version-check --require-virtualenv install --no-index --find-links './wheelhouse' --require-hashes -r './project-b/requirements.txt'
```

```powershell
& $a -B './project-a/app.py'
$LASTEXITCODE
& $b -B './project-b/app.py'
$LASTEXITCODE
```

| Прогон | Версия | Единица входа | Миллиметры | Итог |
| --- | --- | --- | --- | --- |
| A в своей среде | 1.0.0 | cm | 2500 | `ready`, код 0 |
| B в своей среде | 2.0.0 | mm | 250 | `ready`, код 0 |
| A в среде B | 2.0.0 | mm | 250 | `wrong_environment`, код 3 |
| B в среде без пакета | — | — | — | `missing_dependency`, код 2 |

Для конфликта создайте третью чистую среду и передайте оба файла требований в одном вызове. Ожидается ненулевой код установщика и сообщение о несовместимых требованиях. Затем запуск проекта B из этой среды должен показать отсутствие зависимости. Сравните с отдельными установками.

```powershell
& $basePython -m venv './.venv-conflict'
$trial = './.venv-conflict/Scripts/python.exe'
& $trial -m pip --isolated --disable-pip-version-check --require-virtualenv install --no-index --find-links './wheelhouse' --require-hashes -r './project-a/requirements.txt' -r './project-b/requirements.txt'
$LASTEXITCODE
& $trial -B './project-b/app.py'
$LASTEXITCODE
```

## Пересборка и контроль

Исходники каждой редакции и её декларация `pyproject.toml` находятся в `source/<версия>`. Поля дистрибутива находятся в `[project]`, имя импорта для учебного сборщика — в `[tool.nexus-academy-wheel]`. Собирайте исходники через `build_wheels.py` на стандартной библиотеке Python и устанавливайте готовые wheel командами выше. Команда `pip install .` из каталога исходников может попытаться загрузить сборочные зависимости и для автономного упражнения не применяется. Имена, порядок файлов, времена ZIP и атрибуты заданы явно. Манифест `wheelhouse/SHA256SUMS.txt` содержит SHA-256 готовых wheel. Внутренний `RECORD` содержит хэши и размеры записей самого архива.

```powershell
& $basePython -B './build_wheels.py' --out './rebuilt'
Get-Content -LiteralPath './rebuilt/wheelhouse/SHA256SUMS.txt'
Get-Content -LiteralPath './wheelhouse/SHA256SUMS.txt'
```

Сравните хэши и байты двух колёс. `--out` помещает результаты в новый каталог, оставляя поставленные файлы для сравнения. Версия, SHA и совпадение результата программы отвечают на разные вопросы. Одинаковая контрольная сумма не подтверждает происхождение автора.

# Local practice with two dependency versions

Both teaching projects receive `250`. Project A reads centimetres and expects `2500` mm. Project B reads millimetres and expects `250` mm. Version 2.0.0 changes interpretation of the same call, so the projects pin different versions.

`nexus-lab-units` is the distribution name for pip and the requirements files. `nexus_lab_units` is the import name. The two pure-Python wheels support Python 3.12 and later, and the package has no external dependencies. `LICENSE` gives the MIT terms for the teaching sources and is included in both wheels.

Run the PowerShell blocks above from the kit root, with `$basePython` set to your verified executable. `venv` creates independent installations. Set `$a` and `$b` to their executable paths and install with their own requirements. `--no-index` and the local `--find-links` limit the lookup to the kit. `--require-hashes` checks the artifact pin, and `--require-virtualenv` requires a virtual environment for the install. Each app prints its detected version, input unit, outcome and status as JSON.

Run project A with `$b` for the wrong-environment example. The exit code is 3 and the JSON reports the actual millimetre-based result. Run the conflicting requirements in a fresh third environment. The pip resolver should return nonzero. Running project B there should report `missing_dependency` and exit 2.

Rebuild into a fresh `rebuilt` directory. Compare both wheel files and each `SHA256SUMS.txt` line with the delivered kit. In `source/<version>/pyproject.toml`, `[project]` describes the distribution and `[tool.nexus-academy-wheel]` gives the import name to the teaching builder. Use `build_wheels.py` to build from source and install the resulting wheels with the commands above. Running `pip install .` in the source directory can fetch build dependencies and falls outside this offline exercise. The builder fixes archive member order, timestamps and attributes. The wheel's own `RECORD` records member hashes and sizes. A matching checksum establishes file consistency against the chosen reference. Publisher identity needs separate evidence.

[venv documentation](https://docs.python.org/3.12/library/venv.html) · [pip install documentation](https://pip.pypa.io/en/stable/cli/pip_install/) · [pip hash checking](https://pip.pypa.io/en/stable/topics/secure-installs/) · [Wheel specification](https://packaging.python.org/en/latest/specifications/binary-distribution-format/).
