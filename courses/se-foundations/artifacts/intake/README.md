# Локальный запуск / Local execution

Нужен Python 3.10 или новее. Этот учебный срез читает одну JSON-запись из stdin. Все три поля должны быть непустым текстом. Результат ready_to_save означает завершение проверки входа. Регистрация, хранение и отправка будут отдельными шагами.

Open a terminal in this directory. Run with Python 3.10 or later and one JSON record on stdin. All three fields require non-blank text. The ready_to_save result marks successful validation. Registration, storage and delivery are separate steps.

PowerShell

    Get-Content -Raw fixtures/valid.json | python main.py
    Get-Content -Raw fixtures/invalid-description.json | python main.py
    python -B -m unittest -v

Command Prompt, bash

    python main.py < fixtures/valid.json
    python main.py < fixtures/invalid-description.json
    python -B -m unittest -v

Сверьте stdout и код завершения. Для успешной проверки код 0. Для ошибочного ввода код 2 и список полей или причин.

Compare stdout and the exit code. Successful validation exits 0. Rejection exits 2 and returns the field or input error.
