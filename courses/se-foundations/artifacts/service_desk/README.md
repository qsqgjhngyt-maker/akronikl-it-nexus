# Nexus Service Desk. Учебный файловый инкремент

Исходники первого прогона М3. Выполняйте команды из каталога artifacts. Нужны Python 3.10+ и SQLite 3.37+ в составе Python. Подготовьте новый путь в отдельной учебной папке. Команда init создаёт файл с синтетическими staff-a, staff-b, A-17 и A-18.

    python -B -m service_desk --db sample-workshop.db init

PowerShell

    Get-Content -Raw -Encoding UTF8 service_desk/examples/valid.json |
        python -X utf8 -B -m service_desk --db sample-workshop.db register --employee staff-a --key K-7

Bash, cmd.exe

    python -X utf8 -B -m service_desk --db sample-workshop.db register --employee staff-a --key K-7 < service_desk/examples/valid.json

Следующий запуск читает завершённую запись из файла.

    python -B -m service_desk --db sample-workshop.db find R-101
    python -B -m service_desk --db sample-workshop.db payload R-101

Учебный режим observe фиксирует подтверждённый отказ или неопределённый исход. Подтверждение доставки и внешняя отправка остаются за границей этого среза. Номер берётся из сохранённой записи. Штатный CLI возвращает JSON и код завершения. Команды моделируют локальную регистрацию и не отправляют HTTP-запросов.

    python -B -m unittest discover -s service_desk/tests -v

English summary. Use a new synthetic database path. The JSON body matches the teaching OpenAPI equipmentCode and description fields. The employee and operation key are explicit local arguments. Exit code 0 confirms the named outcome. A rejected operation exits 2. The dispatch observations come from a local simulation. The provider payload has the requestNumber field only. Q1/Q2 and CR-01/CR-02 remain open.
