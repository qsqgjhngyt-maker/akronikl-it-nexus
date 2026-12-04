# Учебный комплект М5

Распакуйте эту отдельную папку и откройте её в PowerShell. Используйте проверенный в М1 путь к Python 3.12 или новее в переменной `$workspaceInterpreter`. Сначала прочитайте `lab-brief.md`. Комплект использует синтетические данные и стандартную библиотеку.

```powershell
& $workspaceInterpreter -B './debug_report.py'
& $workspaceInterpreter -B -m unittest -v test_training.py
& $workspaceInterpreter -B -m pdb './debug_report.py'
```

В заготовке вход с пробелами даёт `review`. Установите условную точку останова `b debug_report.py:8, raw != raw.strip()`, затем `c`. Проверьте `where` и `p raw`, перейдите к возврату через `r`, проверьте `retval`. Команда `q` завершает отладчик. Сделайте минимальную правку в своей копии и повторите тесты.

```powershell
& $workspaceInterpreter -B './measure_equipment.py' './measurement-first'
```

В заготовке `summarize_once` повторяет исходный проход по группам. Сначала запишите этот контроль. Затем реализуйте один проход и повторите измерение с теми же параметрами в `measurement-after`. Программа не перезаписывает каталог с результатами. Сохраните CSV и сводку JSON. Откройте эталон после собственной попытки. В эталоне уже применены обе правки.

Оформите вывод в `analysis-record.md`. Пустой CSV доступен в `measurements-template.csv`.
