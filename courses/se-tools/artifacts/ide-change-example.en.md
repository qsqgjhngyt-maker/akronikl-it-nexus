# Compare after your own attempt

Before the edit, `find --help` prints help successfully but the required phrase is absent. The new check exits 1, as expected. Its text assertion explains why. Help creates zero SQLite files.

In `service_desk/__main__.py`, locate `parse_arguments` and the subparser construction. Set `command.description = "Look up a saved request by its number."` only when `name` is `find`. Repeat the help command and the check. Both should exit 0. Run the 15 existing tests: they should pass unchanged. Compare the lookup of `R-101` and `payload` against the original. The provider payload contains one field, `requestNumber`.

A file comparison shows two added lines. The storage code and database contents remain intact. A fresh training copy lets you repeat the small edit and the checks.
