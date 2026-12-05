# Preparing and handing off a reproducible workspace

**Outcome.** Assemble a compact kit, give a colleague what they need to verify it in a fresh directory, and record the independent replay.

Imagine the reviewer has only Academy and a terminal open. They have never seen your extraction directory or the interpreter selected in your editor. Their first check starts with the file you send them. A useful handoff lets them reach a verifiable result even when their local paths differ.

## Agree on what the recipient will verify

In the workspace record, name the variant, operating system, shell, architecture, relevant Python and SQLite versions, kit origin, and checksum. For each required command, specify the directory relative to the extraction, the input, the expected effect, and the observation to capture. Keep your run and the recipient's run distinct. Their result belongs in the record after they have tried it.

| Variant | Required observation from the recipient | Evidence |
| --- | --- | --- |
| A · Service Desk | A fresh database, registration and lookup, one `requestNumber` field in the projection, and unchanged database bytes across the reads | Workspace record, command output, first failure and recovery |
| B · Packages | Different versions in two environments, different outputs, a controlled refusal with the wrong Python, and a successful retry | Workspace record, dependency matrix, and exit codes |
| C · Diagnostics | A confirmed cause, passing tests after a fix, and equal output from both implementations | Workspace record, test output, change note, and measurement CSV |

```mermaid
flowchart LR
    accTitle: Independent workspace handoff
    accDescr: The author provides sources and evidence, the recipient verifies the archive and replays checks in a new workspace, and both compare observations.
    A["Author: sources and workspace record"] --> Z["ZIP and separate SHA-256"]
    Z --> B["Recipient: fresh extraction"]
    B --> R["Replay required commands"]
    R --> P["Record observations and investigate differences"]
```

## Build the kit for the person receiving it

Use the [capstone brief](../workshop-workspace-handoff-case.en.md) and [editable workspace record](../artifacts/workspace-handoff-template.en.md). In a staging folder, assemble a short start guide, input list, requirements, relevant sources or links to verified teaching archives, verification record, and recovery steps. Label synthetic data as such. A screenshot can show a hard-to-find action. Keep a textual instruction with a relative path beside it.

A working directory may contain caches, local data, profile paths, and logs that include private details. Stage only the selected training files. The recipient recreates environments and caches in their own extraction. Inspect the contents of the completed ZIP and compute its SHA-256 afterward. Send the checksum separately. [Archive and environment verification](reproducible-developer-workspace.en.md).

## Compare two sets of observations

Run a control from a clean directory, then ask someone else to repeat the work with your kit. They verify the ZIP, create their environment, and follow the guide. For each claim, they record the command, the observed result, and the exit code. Ask for the exact step and output if the guide leaves a gap. After a correction, issue a new kit revision, recompute the hash, and record what changed.

For a short timing run, compare the conditions, units, and number of repetitions. Elapsed time depends on the machine and current load. Agree in advance on exact expectations for integer outputs, projection fields, and tests. [Checking behavior before comparing performance](verified-performance-improvements.en.md).

## Self-check

1. Why can a source archive be insufficient without the working directory?
2. Which observations should come from your run, and which must come from the recipient?
3. Why does editing the instructions change the identity of the kit you distribute?
4. Which results in variant C should match exactly, and which depend on the environment?

<details>
<summary>Recall the theory</summary>

The archive supplies the inputs. The workspace record tells the recipient how to reach an observable result. The replay record shows what happened on a particular machine.

</details>

<details>
<summary>Compare after trying</summary>

1. The working directory affects module lookup, file access, and relative paths.
2. Each person records the commands, environment, and results of their own run.
3. Editing a bundled document changes the ZIP bytes. Issue a new revision and checksum.
4. Check algorithm outputs and test status against their expected values. Compare elapsed times with their measurement conditions attached.

</details>

## Capstone

### Assemble the kit for your variant

Start from the supplied files and complete one of the three variants. Include the inputs, workspace record, run results, initial failure, and recovery steps. Tie every required observation to a reproducible command.

### Hand it off for an independent replay

Give the recipient the ZIP, checksum, and guide. They should use a fresh directory and their own environment. Record what they observed or precisely where they stopped. If a second person is unavailable, record your clean replay and leave independent acceptance pending.

### Revise the kit based on the evidence

If outcomes differ, isolate the input, environment, instruction, or code that caused the variation. Correct the relevant item, repeat the affected check, and recompute the kit's checksum.

<details>
<summary>Hint 1. Start with one route</summary>

Check that your chosen variant specifies an input, directory, command, observable result, and way to recover.

</details>

<details>
<summary>Hint 2. Make one testable claim at a time</summary>

Ask the recipient to demonstrate a write and a read, distinguish package versions, or confirm equal output. Record what they get, including any difference from the expected result.

</details>

<details>
<summary>Compare with a worked record after trying</summary>

Compare the sequence, how each claim connects to an observation, and how limits are described. Use your own record as the evidence for your machine. [Worked workspace record](../artifacts/workspace-handoff-example.en.md).

</details>
