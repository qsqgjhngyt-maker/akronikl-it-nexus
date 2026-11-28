# Источники браузерной среды Python

Foundation 01 использует Pyodide 0.27.7 и CPython 3.12.7. Архив `pyodide-0.27.7.tgz` получен из реестра npm. SHA-256 архива `89d5d952675eb08e11286e52c7238f1248ce71726e896db9703e73bef23dc343`. [Архив npm](https://registry.npmjs.org/pyodide/-/pyodide-0.27.7.tgz) · [Исходная версия Pyodide](https://github.com/pyodide/pyodide/tree/0.27.7) · [Исходная версия CPython](https://github.com/python/cpython/tree/v3.12.7)

В набор входят стандартная библиотека, WebAssembly и четыре служебных части загрузчика. Манифест фиксирует размер и SHA-256 сохранённых и распакованных байтов. Большой архив WebAssembly разделён на две публичные части, чтобы соблюсти действующий предел выдачи файла Nexus в 2 400 000 байтов. [Манифест](pack-manifest.mjs)

Nexus меняет способ загрузки трёх ресурсов и ограничивает линейную память WebAssembly. Эти изменения применяются детерминированно к исходным файлам пакета в `buildWorkerSource`. Проверяются точные места подстановки. [Исходник изменений](bootstrap.mjs)

Тексты лицензий и уведомления получены из исходных версий. [Лицензии пакета Pyodide](LICENSE-PYODIDE.txt) · [Лицензия CPython](LICENSE-CPYTHON.txt)
