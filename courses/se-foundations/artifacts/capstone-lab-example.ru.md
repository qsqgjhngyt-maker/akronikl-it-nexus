# Эталонное досье Service Desk для сверки после попытки

Сопоставьте свою работу с порядком доказательств. Эталон показывает локальную сводку Service Desk на принятых учебных данных. Ваш проект использует решения и входы выбранной предметной области.

## Цель и границы

Оператору нужен отдельный итог по выбранному оборудованию. REF-01 задаёт локальное чтение количества заявок и ожидающих задач для одного кода. При известном оборудовании без заявок ожидаются нули. Для неизвестного кода возвращается `unknown_equipment` и код завершения 2. Принятые команда регистрации, точный повтор и внешний `ProviderPayload` сохраняются.

Сводка работает отдельной командой поверх того же файла. Это сохраняет привычный путь регистрации и позволяет проверять показания независимо. Артефакты в `appendices/` связывают требования, модели процессов, проектирование данных, прототип и прежние решения. Протоколы в `evidence/` относятся к конкретным локальным запускам.

## Чистый запуск и проверка REF-01

Распакуйте эталонный комплект в новый каталог. Из `examples/nexus-service-desk/` запустите команды. Нужен Python 3.12 или новее с SQLite 3.37 или новее. Пример создаёт независимую базу `lab/data.sqlite3`.

```sh
python release_lab.py --lab lab verify packages/service-desk-1.0.0.zip
python release_lab.py --lab lab install packages/service-desk-1.0.0.zip
python release_lab.py --lab lab activate 1.0.0
python release_lab.py --lab lab run init
echo '{"equipmentCode":"A-17","description":"Capstone A"}' | python release_lab.py --lab lab run register --employee staff-a --key capstone-a
python capstone_report.py --db lab/data.sqlite3 --equipment A-18
python release_lab.py --lab lab backup before-capstone-update
python release_lab.py --lab lab install packages/service-desk-1.1.0.zip
python release_lab.py --lab lab activate 1.1.0
echo '{"equipmentCode":"A-18","description":"Capstone B"}' | python release_lab.py --lab lab run register --employee staff-a --key capstone-b
python capstone_report.py --db lab/data.sqlite3 --equipment A-17
python capstone_report.py --db lab/data.sqlite3 --equipment A-99
```

| Контроль | Что ожидать в чистой базе |
| --- | --- |
| Известный `A-18` до второй заявки | `status=reported`, `requests=0`, `pending=0` |
| Выбранный `A-17` при двух заявках на разные единицы | `status=reported`, `requests=1`, `pending=1` |
| Неизвестный `A-99` | `status=unknown_equipment`, код завершения 2 |

Уточните фактические значения по своим выводам и сохраните версию, файл и коды завершения. Проверяйте сводку повторным чтением заявок и неизменностью файла. Сценарий со второй единицей оборудования выявляет правдоподобное отклонение, при котором в итог попадает общий счётчик.

## Откат и независимое восстановление

```sh
python release_lab.py --lab lab activate 1.0.0
python release_lab.py --lab lab run find R-101
python release_lab.py --lab lab run find R-102
echo '{"equipmentCode":"A-18","description":"Capstone B"}' | python release_lab.py --lab lab run register --employee staff-a --key capstone-b
python release_lab.py --lab lab restore before-capstone-update
python capstone_report.py --db lab/restored/before-capstone-update.sqlite3 --equipment A-18
python capstone_report.py --db lab/data.sqlite3 --equipment A-18
python -m unittest discover -s checks -v
python -m unittest discover -s capstone_checks -v
```

В активной базе ожидаются `R-101` и `R-102`. Точный повтор `capstone-b` возвращает `R-102`. В отдельно восстановленной копии `A-18` даёт нули, потому что снимок создан до второй заявки. Активный файл при том же запросе продолжает показывать одну заявку и одну ожидающую задачу.

## Другие доказательства для допуска

Возьмите принятые протоколы М5 для изменения README и несовместимой схемы, подтвердите их применимость по версии и составу пакетов. В отдельном учебном инциденте на М5 ошибка сводки проявляется после одной регистрации. Переход `1.1.0 → 1.1.1-lab.1 → 1.1.0 → 1.1.2` отражается в журнале. При одинаковой базе значения `attention` идут `true → false → true → true`. Для REF-01 собственные проверки повторно измеряют ноль, раздельный учёт двух кодов и отсутствие записи при чтении.

| Что защищаем | Что предъявляем |
| --- | --- |
| Целостность и воспроизводимость | `SHA256SUMS.txt`, два результата сборки, отдельный протокол изменения копии |
| Качество исполнения | Протокол М5 с 32 принятыми методами, новые проверки REF-01 и отдельный счёт повторов |
| Сохранность | Чтение обеих записей после возврата, результат повтора и чтение двух отдельных файлов |
| Границы | Локальная CLI, синтетическая SQLite, имитация отправки, договорённость R1–R4 |

На защите покажите запуск для `A-17` и укажите, как обнаружился бы счётчик всех устройств. Подтвердите содержание обеих баз после возврата программы. Назовите ограничения эксперимента и приложите заключение по той редакции архива, которую проверили.
