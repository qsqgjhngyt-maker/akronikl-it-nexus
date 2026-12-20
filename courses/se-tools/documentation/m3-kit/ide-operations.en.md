# IDE operations quick reference

| Task | Path in VS Code | What to check |
| --- | --- | --- |
| Open the project | File → Open Folder. On Windows Ctrl+K, then Ctrl+O | Explorer shows workspace as the root |
| Open a file and another editor group | View → Explorer. Open a file in the tree. View → Editor Layout → Split Right, Ctrl+\\ | Tabs from the same project are visible side by side |
| Find text | Edit → Find, Ctrl+F. Across files use Edit → Find in Files, Ctrl+Shift+F | The path tells you if a result is a definition, call or test |
| Find a symbol | Go → Go to Symbol in Editor, Ctrl+Shift+O. Context menu Go to Definition or Find All References | Python results depend on the active extension and its analysis. Use search for def and calls if unavailable |
| Interpret editor feedback | View → Problems and editor suggestions | Highlighting shows text structure. Verify diagnostics against program and test output |
| Save and compare | File → Save, Ctrl+S. Select two files in Explorer and use Compare Selected, or Select for Compare and Compare with Selected | Use the labels to identify the original and edited panes |
| Select Python | View → Command Palette → Python: Select Interpreter with the Python extension active | In the terminal compare the path reported by the command below |
| Open a terminal | Terminal → New Terminal. View → Terminal shows the existing panel | Check that the current folder is workspace |
| Inspect settings | File → Preferences → Settings on Windows/Linux, then User or Workspace | User affects the user. Workspace applies to this open project. Read settings before using them |
| Format | Editor context menu → Format Document, Shift+Alt+F on Windows | A formatter must be available. Review the diff to keep unrelated edits out |

Shortcuts refer to standard Windows bindings. Follow menu names on another system or profile. Use an installed external terminal if the integrated terminal is unavailable.

```powershell
python -B -c "import os, sqlite3, sys; print(os.getcwd()); print(sys.executable); print(sys.version.split()[0]); print(sqlite3.sqlite_version)"
python -B -m service_desk --db m3-teaching.sqlite3 find --help
python -B -m unittest discover -s checks -v
python -B -m unittest discover -s service_desk/tests -v
```
