# Investigate and change an existing software project

A new operator uses `find`. Its help must explain that it looks up an existing request by its number. Improve the help text only. Registration, lookup, SQLite and the provider response must keep their existing behavior.

1. Download the starter and extract it into a new teaching folder. Open the nested `workspace` folder in VS Code. Locate `service_desk/__main__.py`, `service_desk/store.py`, `service_desk/tests` and the new check under `checks` in Explorer.
2. Find `parse_arguments` and `main`. Trace how registration receives validated data, where `store.register` writes it, and which test checks lookup in another process. Record the paths and function names.
3. Confirm the interpreter from the `workspace` root and run `python -B -m unittest discover -s checks -v`. Before the edit it must exit 1 because the phrase is missing.
4. Set the help description for `find` to `Look up a saved request by its number.`, save and repeat the check. Then run `python -B -m unittest discover -s service_desk/tests -v`. Record the actual codes and results.
5. Compare `__main__.py` from the original and edited copies. Demonstrate that only help changes, help creates no SQLite file, and `payload` for a registered request still contains only `requestNumber`.

**Hints in order.** First compare top-level help and help for `find`. Next find where the `find` and `payload` subcommands are created. Finally, open the `argparse` documentation about subparser descriptions. Open the separate worked example after your own attempt.

**Criteria.** Submit a code map, observations before and after the change, a successful run of the existing tests, and an explanation of the comparison. If edits affect other files, extract a fresh starter into a new folder and carry over the help change only.

**Transfer.** In a separate copy of a small equipment inventory tool, find an unclear command. Describe its input, expected output and a verification check. Record which checks you actually ran.
