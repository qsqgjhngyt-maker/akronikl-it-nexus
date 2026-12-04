# Editing and navigating source code

**Outcome.** Follow the `register` command to validation and storage, tell a text match from a function reference, and verify a safe edit in the training copy by running tests.

**What you need.** The Module 3 kit open at `workspace` and the Python interpreter chosen in Module 1. For Python references and diagnostics, use the Pylance extension when it is available. You can also trace the path with plain text search. [Getting to know a professional IDE](ide-first-workspace.en.md)

## Choose the search that answers your question

Quick Open searches **by filename**. Select **Go → Go to File…** or press **Ctrl+P**. Type `__main__.py` and choose the result inside `service_desk`. When names repeat, check the path beside the filename.

Editor Find searches **text in the open file**. Select **Edit → Find** or press **Ctrl+F**. Type `store.register` and press **Enter**. This leads to the call in the registration branch.

Project search finds **text across files**. Select **Edit → Find in Files** or press **Ctrl+Shift+F**. Type `register`. If there are many matches, limit the search to `service_desk` with **Files to include**. Compare three results. `__main__.py` calls `store.register`, `store.py` defines `def register`, and the tests have a helper method with the same name. The matching name of the test helper alone does not link it directly to the storage function. [Search in VS Code](https://code.visualstudio.com/docs/editing/codebasics), [Commands and shortcuts](https://code.visualstudio.com/docs/reference/default-keybindings)

## Trace the registration branch through symbols

A symbol is a named code element such as the function `main`. In `__main__.py`, select **Go → Go to Symbol in Editor…** or press **Ctrl+Shift+O**. Type `main`, choose the function, and read the `if args.command == "register"` branch. If the symbol list is unavailable, find `def main(` with ordinary editor Find.

Put the cursor on `register` in `store.register(...)`. In the context menu select **Go to Definition**, or press **F12**. Record the expected destination, the `register` definition in `service_desk/store.py`. Return with **Go → Back** or **Alt+Left Arrow**. From the definition, use **Go to References** or **Shift+F12**. The list is based on what the language analyzer can identify as references to that symbol. [Navigating definitions and references](https://code.visualstudio.com/docs/editing/editingevolved)

If navigation is unavailable, check Python language mode, extension availability and activation, trust for the training folder, and the selected interpreter. Until the language feature is available, open `store.py` with **Ctrl+P**, find `def register(`, and compare its parameters with the call. This route also works in an ordinary text editor. The **F12** and **Shift+F12** steps follow the VS Code documentation. The installed extension and open folder determine what the language analysis can resolve.

At the start of registration, `read_request` reads JSON from standard input, checks the fields, and calls `review_request` from `intake/main.py`. With unsuitable input, `main` returns `invalid_request` before recording anything. After validation, `store.register` handles the request and a dispatch job record. Open the test file and find `test_commit_and_find_in_another_process`. It registers a request and reads it back in a separate process. `test_invalid_json_has_no_write` checks that malformed JSON leaves no records.

```mermaid
flowchart TD
    accTitle: Where to find validation, storage, and registration tests
    accDescr: A test invokes the register command. The entry point reads and validates the request and calls storage when validation succeeds.
    T["test_file_storage.py runs the CLI"] --> A["register command in main"]
    A --> B["read_request reads JSON"]
    B --> C["review_request checks fields"]
    C --> D{"Valid input?"}
    D -->|Yes| E["store.register saves the request"]
    D -->|No| F["invalid_request before writing"]
```

## Tell highlighting, suggestions, and diagnostics apart

Highlighting marks keywords, strings, and comments. Completion offers possible text to enter. In Python code with an active language extension it can consider the context and available types. With ordinary editor suggestions a match may simply mean the word occurs elsewhere. Diagnostics report a specific issue found by an analyzer. Highlighting and an empty Problems panel on their own do not prove that the program behaves correctly. [Python support and suggestions](https://code.visualstudio.com/docs/languages/python), [How IntelliSense works](https://code.visualstudio.com/docs/editing/intellisense)

To try diagnostics safely, create a blank tab with **File → New Text File** or **Ctrl+N**. Click the language mode at the bottom and select **Python**. Type the line below. It leaves one opening parenthesis unmatched.

```text
print("training"
```

Open **View → Problems** or press **Ctrl+Shift+M**. If an analyzer reports an error, find its location and add the closing parenthesis. Compare the highlighting and Problems list before and after the fix. If the unsaved tab shows no diagnostic, record that and explain which parenthesis you restored. Close the scratch tab without saving. To try completion separately, open a new Python-mode tab, type `prin`, and press **Ctrl+Space**. The suggestion list does not execute the program.

## Save an edit and run the related test

In the training copy, open `service_desk/__main__.py`. Above the `store.register(...)` call inside the registration branch, add one comment explaining what has already been checked by that point. Start the comment with `#` and align it with the start of the call. Leave the commands, arguments, data, and storage module as provided.

Before saving, check for the unsaved tab indicator. Choose **File → Save** or press **Ctrl+S**. With Auto Save enabled, the file may already have been saved. Verify that the line is present both in the editor and after reopening the file. If you made a mistake, use **Edit → Undo** or **Ctrl+Z** for your own change and save again.

From the `workspace` root, run the testing module with the selected Python. In this command `discover` searches for tests, `-s` sets the start directory, and `-p` restricts discovery to the file in our example. The successful baseline check of the training copy reported `Ran 15 tests`, `OK`, and exit code 0. Compare those observations after your edit. If it fails, record the first failing test and the behavior it expects, check your change and working directory, then rerun the test.

```powershell
& $workspaceInterpreter -B -m unittest discover -s service_desk/tests -p 'test_file_storage.py'
$LASTEXITCODE
```

## Self-check

1. You know only a filename. Then you need to find one word across the project. Which two operations would you use?
2. Searching for `register` returns two definitions with the same name. How do you tell which one `main` calls?
3. Go to Definition is unavailable. How do you use the import, call, and arguments to confirm the function location manually?
4. Which two observations show that fixing a parenthesis changed diagnostics and that the saved project edit preserved the registration scenario?
5. Why is `test_commit_and_find_in_another_process` more helpful for verifying a saved request than looking at the color of the `store.register` line?

<details>
<summary>Recall the theory</summary>

A filename helps you open a file. Text search returns matches. Symbol navigation considers which code element a name denotes. A test checks observable program behavior.
</details>

<details>
<summary>Hint. Start from the caller</summary>

For `store.register`, inspect what was imported under `store`. For `self.register` in the test, find the defining class and check what the method starts.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Quick Open by filename and project-wide text search.
2. Start at `store.register` in `main`. Go to the definition or confirm the `store` import and the matching function manually.
3. Find `from . import store`, open `service_desk/store.py`, and match `def register(…)` with the call arguments.
4. Compare the specific Problems entry before and after restoring the parenthesis, if diagnostics are available. Separately record the saved project's test result and exit code.
5. The test observes a new request being read in a separate process and checks its expected fields. Highlighting shows how the text is structured.
</details>

## Practice

### Map registration

Find the entry point, request reader, field validation, storage call, and the two tests from the example. Record the relative path and symbol name for each so a colleague can repeat the search without personal path information.

### Investigate a repeated name

Compare `self.register` in the test with `store.register` in the application. Record who calls each and how the test starts the CLI. If Go to Definition is available, use it and confirm the result with text search.

### Make a small edit and save the evidence

Add your own comment to the training copy and save it. After testing, record the changed file, which behavior stayed the same, and what the test runner reported. If you want a clean copy for the next task, remove only your comment and save the file again.

<details>
<summary>Hint 1. Identify the files first</summary>

The relevant code is in `service_desk/__main__.py`, `intake/main.py`, `service_desk/store.py`, and `service_desk/tests/test_file_storage.py`.
</details>

<details>
<summary>Hint 2. Check the named dependency</summary>

Read the `store` import, then inspect the `store.register` call. The helper method starts a separate CLI process, so you can account for the shared names whether or not Pylance is available.
</details>

<details>
<summary>Compare with an example after trying</summary>

The log follows `main → read_request → review_request` and, when the input is valid, `store.register`. The storage test reads the request in a separate process. The invalid input test checks for absence of records. Behavior is preserved after the comment, with 15 tests, `OK`, and exit code 0.
</details>

### Transfer

In a different small training project, find a read operation. Show its call and definition manually, then select one test or reproducible input. Explain what would convince a colleague that reading worked, and record that result alongside your file map.
