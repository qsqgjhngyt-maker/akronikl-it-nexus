# Кейс мастерской. Выпуск и сопровождение Nexus Service Desk

Мастерская будет поддерживать локальный журнал учебных заявок. Выпустите базовую версию, сохраните старые данные при обновлении и проверьте откат программы. Затем в отдельной лаборатории расследуйте ошибку сводки и допустите проверенный исправляющий выпуск.

## Подготовьте среду

Распакуйте скачанную заготовку из «Документы и шаблоны» в новый каталог. Откройте терминал в `examples/nexus-service-desk/`, где находятся `release_lab.py` и `packages`. Требуются Python 3.12 или новее со стандартной библиотекой и SQLite 3.37 или новее для таблиц `STRICT`. Команды ниже используют отдельные каталоги `lab` и `incident-lab` и синтетические значения. Для повторения выберите новые каталоги и сохраните прошлый отчёт.

| Версия | Где взять | Назначение |
| --- | --- | --- |
| 1.0.0 | `packages/service-desk-1.0.0.zip` | Базовый рабочий выпуск с CLI и файловой SQLite |
| 1.1.0 | `packages/service-desk-1.1.0.zip` | Совместимое обновление с командой `inspect` |
| 1.1.1-lab.1 | `packages/diagnostic/service-desk-1.1.1-lab.1.zip` | Намеренно дефектная учебная редакция для отдельного инцидента |
| 1.1.2 | `packages/service-desk-1.1.2.zip` | Исправляющий выпуск |

Сверьте внешнюю сумму одного ZIP с `packages/SHA256SUMS.txt`. Первый запуск печатает SHA-256 файла. Команда `verify` проверяет содержимое архива по внутреннему манифесту. Сохранённый заранее эталон суммы подтверждает целостность относительно него. Подтверждение источника требует отдельного доверенного канала или проверки подписи. В выполненном локальном эксперименте не нужно подписывать пакет или публиковать его.

```sh
python -c "import hashlib,pathlib; print(hashlib.sha256(pathlib.Path('packages/service-desk-1.0.0.zip').read_bytes()).hexdigest())"
python release_lab.py --lab lab verify packages/service-desk-1.0.0.zip
```

Соберите свой комплект из приложенных неизменных исходников в новой папке `rebuilt`. Сравните суммы вновь собранных ZIP с эталонными. Просмотрите `SHA256.json` внутри выбранного ZIP и отметьте, какие файлы он описывает. В отчёте объясните разницу между внешней суммой ZIP и внутренними суммами его содержимого.

```sh
python build_releases.py --source source --out rebuilt
```

## Прогон A. Установка, совместимое обновление и возврат

В командах `echo` используется только ASCII. Это работает и в Bash, и в PowerShell. После каждого шага читайте JSON и код завершения. Если стартовая база уже существует, откройте другой каталог `--lab`. В свежей базе первая заявка получает `R-101`. Следующие команды используют именно этот исходный случай.

```sh
python release_lab.py --lab lab install packages/service-desk-1.0.0.zip
python release_lab.py --lab lab activate 1.0.0
python release_lab.py --lab lab status
python release_lab.py --lab lab run init
echo '{"equipmentCode":"A-17","description":"First training issue"}' | python release_lab.py --lab lab run register --employee staff-a --key release-first
python release_lab.py --lab lab run find R-101
python release_lab.py --lab lab backup before-update
```

Снимок создан при одной записи. Установите и активируйте `1.1.0`, прочитайте прежние поля, затем добавьте вторую заявку с другим ключом.

```sh
python release_lab.py --lab lab verify packages/service-desk-1.1.0.zip
python release_lab.py --lab lab install packages/service-desk-1.1.0.zip
python release_lab.py --lab lab activate 1.1.0
python release_lab.py --lab lab status
python release_lab.py --lab lab run find R-101
echo '{"equipmentCode":"A-18","description":"Second training issue"}' | python release_lab.py --lab lab run register --employee staff-a --key release-second
python release_lab.py --lab lab run find R-102
python release_lab.py --lab lab run inspect
```

Теперь верните `1.0.0`. Выполните независимые поиски и повторите запись со вторым исходным вводом. Ответ должен быть `replay` с номером `R-102`. Сверьте вложенный `payload` и убедитесь, что там ровно `requestNumber`.

```sh
python release_lab.py --lab lab activate 1.0.0
python release_lab.py --lab lab status
python release_lab.py --lab lab run find R-101
python release_lab.py --lab lab run find R-102
echo '{"equipmentCode":"A-18","description":"Second training issue"}' | python release_lab.py --lab lab run register --employee staff-a --key release-second
python release_lab.py --lab lab run payload R-102
python release_lab.py --lab lab restore before-update
```

Откройте обе базы в режиме чтения. В отдельном снимке ожидается одна строка, в активном файле две. Совпадение полей первой записи показывает, что вы читаете нужный снимок. Наличие второй в активной базе после `restore` доказывает, что восстановление оставило её на месте.

```sh
python -c "
from contextlib import closing
from pathlib import Path
import sqlite3

query = 'SELECT request_id, asset_code, description FROM request ORDER BY request_id'
for name in ('lab/data.sqlite3', 'lab/restored/before-update.sqlite3'):
    url = Path(name).resolve().as_uri() + '?mode=ro'
    with closing(sqlite3.connect(url, uri=True)) as database:
        print(name, database.execute(query).fetchall())
"
python release_lab.py --lab lab run find R-102
```

## Прогон B. Ошибка при одной задаче

Используйте отдельный `incident-lab`. После одной регистрации все три редакции должны видеть одну запись и одну `PENDING`. Рабочие редакции показывают `attention: true`. Дефектная при том же состоянии показывает `false`, хотя код завершения 0. Дополнительная регистрация до воспроизведения скроет нужный случай.

```sh
python release_lab.py --lab incident-lab install packages/service-desk-1.1.0.zip
python release_lab.py --lab incident-lab activate 1.1.0
python release_lab.py --lab incident-lab run init
echo '{"equipmentCode":"A-17","description":"A pending training task"}' | python release_lab.py --lab incident-lab run register --employee staff-a --key incident-first
python release_lab.py --lab incident-lab run inspect
python release_lab.py --lab incident-lab verify packages/diagnostic/service-desk-1.1.1-lab.1.zip
python release_lab.py --lab incident-lab install packages/diagnostic/service-desk-1.1.1-lab.1.zip
python release_lab.py --lab incident-lab activate 1.1.1-lab.1
python release_lab.py --lab incident-lab status
python release_lab.py --lab incident-lab run inspect
python release_lab.py --lab incident-lab run find R-101
python release_lab.py --lab incident-lab activate 1.1.0
python release_lab.py --lab incident-lab run inspect
python release_lab.py --lab incident-lab verify packages/service-desk-1.1.2.zip
python release_lab.py --lab incident-lab install packages/service-desk-1.1.2.zip
python release_lab.py --lab incident-lab activate 1.1.2
python release_lab.py --lab incident-lab status
python release_lab.py --lab incident-lab run inspect
python release_lab.py --lab incident-lab run find R-101
```

В `incident-lab/events.jsonl` найдите `activate` для трёх версий и `run` с `command: inspect`. Сохраните поля `time`, `version`, `result` и `exitCode` нужных событий. Отдельно запишите результат сводки. Нулевой код дефектного запуска не отличает его от правильного, здесь решает сравнение поля `attention`.

## Допуск, который может перепроверить коллега

Сохраните фактические логи обеих лабораторий. В отдельном свежем каталоге проверьте `inspect` при нуле задач. После двух регистраций проверьте две. Запустите тесты комплекта из той же папки. Среди проверок есть изменённый файл пакета, неподдерживаемая конфигурация и регрессия 25 принятых методов на исправленном выпуске. Для отказов запишите, на каком этапе процедура остановилась и какие файлы после этого остались доступны.

```sh
python -m unittest discover -s checks -v
```

Составьте своё заключение по [шаблону](artifacts/release-lab-template.ru.md). Только после опыта сравните решение с примером для сверки в панели документов Академии.
