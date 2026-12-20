# Проверка плана / Board checks

Распакуйте ZIP целиком. Откройте терминал в папке artifacts. Понадобится Python 3.10 или новее.

Extract the whole ZIP and open a terminal in artifacts. Use Python 3.10 or later.

PowerShell

    Get-Content -Raw -Encoding UTF8 delivery-board.ru.json | python -X utf8 delivery-tools/check_board.py

Command Prompt, bash

    python -X utf8 delivery-tools/check_board.py < delivery-board.en.json

Checks from artifacts

    python -B -m unittest discover -s delivery-tools -v
    python -B -m unittest discover -s intake -v

Измените копию доски. Попробуйте начать P03 до завершения P02 и снова проверьте план. Результат board_consistent означает, что зависимости, лимит WIP и наличие ссылок на факты согласованы. Автор задания проверяет правдивость свидетельств. Отдельная команда intake проверяет код М1.

Change a copy of the board. Try moving P03 into Doing before P02 is complete, then recheck the plan. A board_consistent result confirms dependencies, WIP and the presence of evidence references. A reviewer verifies the evidence itself. The separate intake command checks the M1 code.
