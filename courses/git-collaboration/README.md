# Git и командная разработка

М1 «Основы контроля версий и локальный Git» включает четыре урока и самостоятельную лабораторную. Сначала разберите историю `rules.txt`, затем подготовьте локальный репозиторий, проверьте три состояния одной правки и объясните, что сохранилось после коммита. В лабораторной повторите этот приём с новой заготовкой `booking.txt` в отдельной папке.

| Урок | Редакции |
| --- | --- |
| Зачем разработчику система контроля версий | [RU](lessons/why-version-control.ru.md) · [EN](lessons/why-version-control.en.md) |
| Подготовка Git и создание локального репозитория | [RU](lessons/setup-local-repository.ru.md) · [EN](lessons/setup-local-repository.en.md) |
| Рабочий каталог, индекс и коммит | [RU](lessons/worktree-index-commit.ru.md) · [EN](lessons/worktree-index-commit.en.md) |
| Как читать историю и исключать временные файлы | [RU](lessons/history-diff-ignore.ru.md) · [EN](lessons/history-diff-ignore.en.md) |

Перед первым запуском скачайте учебный архив из «Документы и шаблоны» в программе курса или [по прямой ссылке на архив ZIP](preview/documents/m1.ru-starter.zip). Сверьте SHA-256 командой PowerShell `Get-FileHash -LiteralPath './m1.ru-starter.zip' -Algorithm SHA256`, затем распакуйте архив в отдельную папку. В `starter/` есть оба исходных файла. Практика работает локально в PowerShell и использует учебные данные. В Академии остаются инструкции, протокол и контекстная поддержка. SHA-256 обеих языковых копий одинаков: `14763296fff286e81c8e68ee0b466b3f14d5e27ef285c935f99f36baee714dbc`.

- [Лабораторная](workshop-case.ru.md) · [Контрольная сумма учебного архива](preview/documents/m1.ru-starter.sha256.txt)
- [Шаблон протокола Word](preview/documents/m1.ru-template.docx) · [Заполненный пример PDF](preview/documents/m1.ru-example.pdf)

## План последующих модулей

| Модуль | Результат |
| --- | --- |
| М2. История изменений, ветки и объединение | Сопоставить графы линейной и разошедшейся истории |
| М3. Конфликты, восстановление и безопасное управление изменениями | Локализовать конфликт и подтвердить восстановление в учебной копии |
| М4. Удалённые репозитории и командные процессы | Различить состояния локальной истории и результат синхронизации участников |
| М5. Code Review, Pull Request и инженерное качество | Проверить изменение, обосновать замечание и повторить проверку |
| М6. Комплексный проект командной разработки | Собрать историю задачи, изменения, проверки, рецензии и передачи работы |

Nexus Resource Booking запланирован как сквозной учебный проект. В М1 его предметная область представлена синтетическими строками о вместимости аудитории.

# Git and collaborative development

M1, Version control fundamentals and local Git, contains four lessons and an independent lab. Follow the history of `rules.txt`, set up a local repository, and read the same change in three places. Repeat the workflow with `booking.txt` in a fresh folder for the lab.

Get the starter archive from Documents and templates in the course outline, or [download the ZIP directly](preview/documents/m1.en-starter.zip). Check it with `Get-FileHash -LiteralPath './m1.en-starter.zip' -Algorithm SHA256` and extract it into a separate folder. The archive includes both starter files in `starter/`. Run the exercise locally in PowerShell with the supplied training data. The SHA-256 is `14763296fff286e81c8e68ee0b466b3f14d5e27ef285c935f99f36baee714dbc`.

- [Lab](workshop-case.en.md) · [Starter archive checksum](preview/documents/m1.en-starter.sha256.txt)
- [Word record template](preview/documents/m1.en-template.docx) · [Completed PDF record](preview/documents/m1.en-example.pdf)

Planned modules cover branches and merges, conflicts and recovery, remotes and team workflows, code review and pull requests, and a collaborative development capstone. The planned Nexus Resource Booking project appears in M1 as a few synthetic lines about room capacity.
