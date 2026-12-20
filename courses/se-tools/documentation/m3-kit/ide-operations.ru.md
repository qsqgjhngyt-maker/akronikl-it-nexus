# Справочник операций IDE

| Задача | Маршрут в VS Code | Как проверить |
| --- | --- | --- |
| Открыть проект | File → Open Folder. В Windows Ctrl+K, затем Ctrl+O | Корень в Explorer называется workspace |
| Открыть файл и вторую группу | View → Explorer. Откройте файл в дереве. View → Editor Layout → Split Right, Ctrl+\\ | Вкладки одного проекта видны рядом |
| Найти текст | Edit → Find, Ctrl+F. Во всех файлах Edit → Find in Files, Ctrl+Shift+F | Путь подтверждает, где определение, вызов или тест |
| Найти символ | Go → Go to Symbol in Editor, Ctrl+Shift+O. Через контекстное меню Go to Definition или Find All References | Для Python результат зависит от активного расширения и его анализа. Если действие недоступно, найдите def и вызовы общим поиском |
| Разобраться с подсказками | View → Problems и предложения в редакторе | Подсветка показывает структуру текста. Диагностику проверяйте по выводу запуска и тестов |
| Сохранить и сравнить | File → Save, Ctrl+S. Выберите два файла в Explorer и Compare Selected, либо Select for Compare и Compare with Selected | Слева исходная версия, справа изменённая. Проверьте подписи редактора |
| Выбрать Python | View → Command Palette → Python: Select Interpreter при активном Python-расширении | В терминале сравните путь, который напечатала команда ниже |
| Открыть терминал | Terminal → New Terminal. View → Terminal показывает существующую панель | Убедитесь, что текущая папка — workspace |
| Настроить проект | File → Preferences → Settings в Windows/Linux, вкладки User и Workspace | User относится к пользователю, Workspace — к открытому проекту. Посмотрите настройки перед использованием |
| Форматировать | Контекстное меню редактора → Format Document, Shift+Alt+F в Windows | Нужен доступный форматтер. Сравните изменения, чтобы не включить лишние правки |

Горячие клавиши приведены для стандартной раскладки Windows. Ориентируйтесь на названия команд при другой системе или профиле. При недоступном встроенном терминале используйте внешний PowerShell или другой установленный терминал.

```powershell
python -B -c "import os, sqlite3, sys; print(os.getcwd()); print(sys.executable); print(sys.version.split()[0]); print(sqlite3.sqlite_version)"
python -B -m service_desk --db m3-teaching.sqlite3 find --help
python -B -m unittest discover -s checks -v
python -B -m unittest discover -s service_desk/tests -v
```
