# Working with an existing software project

**Outcome.** You will trace a command through source files, add one user-facing explanation, and verify that help improved while request behavior stayed intact.

A colleague opens `find` help and sees a required number, but does not know what the command can retrieve. Explain the command in its own help. The inputs, storage, and response format remain outside this change.

## Trace a route through the source

Open `workspace` from a separate teaching copy using File → Open Folder in VS Code. In Explorer on the left, expand `service_desk` and open `__main__.py`. Press Ctrl+F or choose Edit → Find to locate `parse_arguments`. You can also use Ctrl+Shift+F to search across the open workspace. Find the function declaration and its call from `main`. Search for `find` to locate the command registration and its execution branch. These belong to distinct parts of the program.

```mermaid
flowchart TD
    accTitle: From command to source and verification
    accDescr: Argument parsing provides help, while program operations pass through input validation and file-backed storage
    A["Run service_desk"] --> B["parse_arguments in __main__.py"]
    B -->|help| C["find description and exit"]
    B -->|execution| D["main dispatches the operation"]
    D -->|register| E["read_request and review_request"]
    E --> F["store.register and SQLite write"]
    D -->|find| G["store.lookup and SQLite read"]
    C --> H["M3 help check"]
    F --> I["service_desk/tests regressions"]
    G --> I
```

Open `read_request` and follow `review_request` to `intake/main.py`. Find `store.register` and `store.lookup` in `service_desk/store.py`. If Go to Definition is available through the context menu or F12 in your setup, try it on a function name. Use text search for the declaration in other setups. In `service_desk/tests/test_file_storage.py`, find `test_commit_and_find_in_another_process` and `test_provider_payload_contains_one_field`. State the observation expected from each check.

## Give the change a clear boundary

The acceptance criterion is that `find --help` includes `Look up a saved request by its number.`. Keep the phrase in English with its full stop. That makes it possible to match the visible result with the check. Preserve the command structure, the `number` argument, the `find` branch, the SQLite connection, and `ProviderPayload`. `ProviderPayload` contains only `requestNumber`.

| What to check | What should be observable |
| --- | --- |
| Help in the new teaching copy | The exact phrase in `find` help, code 0, and the SQLite file absent during the help request |
| Existing program behavior | Registration and readback return the same identifiers and fields, and the 15 regression checks pass |
| Change scope | The change is reviewable in `__main__.py`, with the remaining logic matching the starter |

Run help before editing and record the actual result. The original version lists `find` usage and lacks the new phrase. Help can exit with 0 while the new requirement's test gives RED. The help action runs successfully, and the added requirement still needs work.

## Choose an observation before editing

Work in `workspace` and confirm `Get-Location`. The global `--db` option goes before the subcommand. `--help` goes after `find` to request help for that subcommand. Confirm that `ide-m3.db` is absent from the new teaching folder. If the file already exists after a previous attempt, start in a new extraction.

```powershell
Test-Path -LiteralPath './ide-m3.db'
& $workspaceInterpreter -B -m service_desk --db './ide-m3.db' find --help
$helpExit = $LASTEXITCODE
Test-Path -LiteralPath './ide-m3.db'
```

Expect `False` from both path checks and exit code 0 from help. The first path check establishes the starting condition. The second checks the result. Option `-B` avoids writing bytecode into the exercise folder. The help check covers the visible text. The accepted file-backed database tests cover operation behavior.

## Self-check

1. Where should you edit help if `store.lookup` already reads the right record?
2. Which argument order opens help for `find` specifically?
3. How can original help exit with 0 while the new test gives RED?
4. What does checking for an absent database before and after the call establish?
5. Which observation confirms that the help change preserved the minimal external projection?

<details>
<summary>Recall the theory</summary>

Argument parsing describes commands and help. The execution branch uses parsed arguments to call the operation. A help issue gets a focused check with help arguments.
</details>

<details>
<summary>Hint. Find two locations using one name</summary>

Find `find` in command registration and in the `main` dispatch branch. Give each location a purpose. Connect the requested change with one of them.
</details>

<details>
<summary>Check your answers after trying</summary>

1. In the subcommand configuration inside `parse_arguments`.
2. Use global `--db path` followed by `find --help`.
3. The program printed its existing help successfully. The separate test also requires the exact phrase.
4. The help call left the previously absent database file absent at the chosen path.
5. Run `payload` for a saved synthetic request and confirm that its `payload` object contains only `requestNumber`.
</details>

## Lab

Investigating and changing an existing software project. Work from a separate editable starter, keep the initial extraction for comparison, and change only `find` help.

### Record initial RED

Open a terminal in `workspace` and locate `checks/test_m3_find_help.py`. Read which call it checks and which assertion should produce RED. Run the supplied check. The `discover` command finds tests in `checks`, and `-v` shows their names.

```powershell
& $workspaceInterpreter -B -m unittest discover -s checks -v
$redExit = $LASTEXITCODE
```

The starter should fail the exact-phrase assertion and exit nonzero. If tests are absent or the module cannot be found, verify the directory and Python selection first. That message calls for a separate environment correction.

### Change help and obtain GREEN

Open `service_desk/__main__.py` and locate how the parser creates the `find` subcommand object. Add its description. The registration block also serves `payload` and `observe`. Save the edited file with File → Save or Ctrl+S. Repeat `find --help` from the explanation and record the exact phrase, the same zero exit code, and the absence of `ide-m3.db` after help.

```powershell
& $workspaceInterpreter -B -m unittest discover -s checks -v
$greenExit = $LASTEXITCODE
```

Expect a passing test and exit code 0. Verify the same assertion that gave RED before the edit.

### Recheck existing behavior

Run the existing suite from the same teaching copy. It checks behavior against a real file-backed SQLite database. The `-q` option shortens its output.

```powershell
& $workspaceInterpreter -B -m unittest discover -s service_desk/tests -q
$regressionExit = $LASTEXITCODE
```

Expect `Ran 15 tests`, `OK`, and code 0. Verify four operations using a new synthetic database. `init` creates the file. `register` reads JSON from standard input and issues a number. `find` verifies the saved record, and `payload` shows its external projection. Path `ide-m3.db` is now used for an actual database run after the separate help check without a database.

```powershell
& $workspaceInterpreter -B -m service_desk --db './ide-m3.db' init
'{"equipmentCode":"A-17","description":"IDE navigation exercise"}' | & $workspaceInterpreter -B -m service_desk --db './ide-m3.db' register --employee staff-a --key IDE-01
```

Expect `registered` on successful registration. Number `R-101` is the first request in a fresh database. Use the number your run returned. Each following command starts a fresh process. `find` returns the number, equipment and description. `payload` returns only `requestNumber` inside the projection object.

```powershell
& $workspaceInterpreter -B -m service_desk --db './ide-m3.db' find R-101
& $workspaceInterpreter -B -m service_desk --db './ide-m3.db' payload R-101
```

### Compare versions and collect evidence

Open the original and edited `__main__.py` files through File → Open File and compare the command registration block in the two tabs. If `code` is available in the terminal, use `code --diff` with the two file paths to open the difference editor. Supply the original first and your edited file second. [Documentation for file comparison](https://code.visualstudio.com/docs/configure/command-line).

| Criterion | Evidence |
| --- | --- |
| Predictable change | Initial RED and GREEN from the same test |
| Exact scope | Comparison showing the change and existing registration, lookup and storage logic |
| Existing contract | 15 tests, readback of earlier fields, and one field in the projection |
| Recovery | If an edit is too broad, a new extraction of the starter and a repeat of the initial check |

<details>
<summary>Hint 1. Change the intended subcommand configuration</summary>

Find where `argparse` creates the `find` object. The description belongs to that command. Review the registration loop to avoid applying it to neighboring commands.
</details>

<details>
<summary>Hint 2. Separate help from action</summary>

Record the command with `--help` and the lookup with a request number separately. Check the exact phrase and absent database for the first run. Check the fields in the prepared database for the second run.
</details>

<details>
<summary>Compare with the reference after trying</summary>

Open the separate reference and compare the edit at `find` registration. The subparser's `description` explains the command in its own help. The `store.lookup` call keeps its earlier behavior. Compare the final diff, GREEN and the 15 accepted checks.
</details>

### Transfer

Take a separate copy of a small teaching library CLI. Find a subcommand with an unclear message, state the exact text you expect, verify it before and after editing, and preserve one check of existing behavior. Name the edited file and the directory used for the test.

[Open the lab brief](../workshop-ide-case.en.md)

[Open the editable record](../artifacts/ide-change-template.en.md)

<details>
<summary>Open the worked example after trying</summary>

[Open the worked example after trying](../artifacts/ide-change-example.en.md)
</details>
