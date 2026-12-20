# Working with a software project in an IDE

Extract the entire ZIP into a separate training directory. Retain the archive as your original copy. In VS Code, choose **File → Open Folder** and open the nested **workspace** folder. It contains Service Desk 1.1.2 source from the accepted M2 starter and a separate M3 check. No packages need to be installed.

Read `lab-brief.md` first. Use `ide-operations.md` for editor actions and `ide-change-template.md` to record results. When included, `screenshots` contains images from the training window. Run commands from `workspace` only. You can substitute `py -3` on Windows or `python3` on macOS/Linux when that is your Python 3 command. Verify the interpreter before testing.

Read `$LASTEXITCODE` in PowerShell immediately after a command. In Bash and Zsh use `echo $?`. The check in `checks` should exit 1 before the fix and 0 afterwards. Running `find --help` alone exits 0 for both copies. The new test checks that help creates no SQLite file and that the required phrase appears.

Keep your training SQLite file in the extracted copy. To start over, extract the archive into another directory and compare the original and modified `__main__.py`. If Workspace Trust prompts you, inspect the source and files first. Restricted Mode is sufficient for browsing and search. You can run known commands from the reviewed training folder in an external terminal.
