# Выпуск самостоятельного проекта / Releasing your capstone

Из папки variants выберите файлы своей версии. Здесь показан пример для бронирования. Добавьте собственные заметки о выпуске, инструкцию и проверку, которой раньше не хватало.

From the variants folder, select the files that define your release. The example below uses the booking starter. Add your own release notes, instructions and a check missing from the starter.

```text
python pack_project.py --root booking --version 1.0.0 --out booking-1.0.0.zip app.py starter_app.py test_contract.py fixtures/cases.json
```

Повторите сборку в ZIP с другим именем и сравните выведенные суммы. Распакуйте выпуск в чистый каталог и запустите проверки. Держите учебный файл данных отдельно от распакованных версий. Программа упаковки формирует список файлов и суммы. Свой план установки, проверки совместимости и восстановления оформите в портфолио.

Repeat the build with a different ZIP filename and compare the printed digests. Unpack the release into a clean folder and run your checks. Keep the teaching database apart from the unpacked versions. The packager records files and hashes. Describe the steps for installation, compatibility and recovery in your portfolio.
