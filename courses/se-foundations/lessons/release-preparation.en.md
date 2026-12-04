# Preparing a software product for release

**Outcome.** You will prepare the Service Desk teaching release, justify its version number, and use two independent checks to decide whether the archive is ready to install.

Service Desk can already register and find requests on one workshop computer. A colleague needs the same program to test it on a separate teaching database. If you send only the entry point, they receive the code without the SQLite schema, instructions, or evidence. A release should give them everything they need to repeat your checks.

Before starting, [recall the M4 readiness criteria](technical-debt-readiness.en.md). You need to know how a local command saves a request and how a lookup in a new process demonstrates persistence. For the commands, open the [M5 workshop case](../workshop-release-case.en.md) and unpack the teaching kit. You can plan the release before running the software.

## From a source revision to a verifiable release

A **source revision** includes the code and resources used to build the program. An **artifact** is the resulting versioned file that an operator installs. A **release candidate** is a particular artifact awaiting checks. An accepted release ties the file to its source revision, environment version, acceptance decision, and test record.

The same code can be packaged with a missing SQLite schema or an obsolete instruction. Tests run from the development folder can pass even when the installed archive lacks a required file. Use a separate folder and test the actual candidate through the same sequence the next operator will follow.

```mermaid
flowchart TD
    accTitle: Preparing the Service Desk release
    accDescr: The source revision and environment define the archive candidate, then integrity and a clean run determine readiness
    A["Record the source revision and environment"] --> B["Build the release candidate"]
    B --> C["Check contents and digests"]
    C --> D["Install and run in a clean folder"]
    D --> E{"Do all criteria pass?"}
    E -->|Yes| F["Record the decision and hand over this archive"]
    E -->|No| G["Fix the cause and build a new candidate"]
    G --> B
```

## What a version number communicates

Semantic versioning relates a number in the form `MAJOR.MINOR.PATCH` to a declared public interface. In this teaching project, the contract covers commands, input and output formats, exit codes, and the behavior an operator relies on. Backward compatibility means an existing valid way to use the program still produces the promised result.

| Part of the version | When it changes | Service Desk example |
| --- | --- | --- |
| `MAJOR` | A change breaks the declared public behavior an existing caller depends on | Remove `find` or replace the agreed fields in its response |
| `MINOR` | A capability is added compatibly with the declared interface | Add `inspect` in `1.1.0` and preserve existing calls |
| `PATCH` | A fix restores expected behavior while preserving the interface | Corrective release `1.1.2` keeps the shape of `inspect` and restores the correct result |

Version `1.0.0` establishes the interface of the teaching release. The `-lab.1` suffix marks prerelease `1.1.1-lab.1` for a separate defect exercise. Its label keeps it distinct from the working releases. A new package leaves the bytes previously delivered under an existing version intact. Two reviewers can compare the version and digest to confirm that they tested the same file.

The version helps determine what to test. Compatibility with a database file needs its own evidence. A new command could preserve the previous response format while creating a data structure the older release cannot open. In Service Desk, two versions share one teaching file so you can check both old and new records.

## What goes in the archive

| Component | Question it answers | What to check before acceptance |
| --- | --- | --- |
| Runnable files, source code, and SQL resources | How do I run this edition in a separate folder? | The archive includes the entry point and resources, and the initialization command works in a clean folder |
| README and installation and update instructions | Where do I start and what happens to an existing SQLite file? | Another person can follow the sequence and preserve the data |
| Version information and manifest | What is part of this artifact? | Revision, filenames, and declared contents agree |
| Release Notes and CHANGELOG | What changed for the operator and how can I trace the history? | The `1.1.0` notes mention the command, conditions, and limits. The changelog records changes across releases |
| Dependencies, license information, runnable checks, and limitations | What environment and terms apply to the package? | The package identifies the tested Python/SQLite environment, origins of components, and boundaries of local verification |

The Python version and its SQLite library matter even for a kit that needs no third-party package installation. Record the exact versions used when testing. If you include a separate component, record its author or project, source, version, and applicable distribution terms. Being able to download a file does not establish the terms for including it in another archive.

## Integrity, origin, and repeat builds

A **manifest** lists the expected files. SHA-256 lets you compare their contents with reference digests. The teaching `verify` command compares the kit with its recorded integrity information. Changing only an instruction in a second copy of the archive should cause verification to fail, even when the code and version are unchanged.

```sh
python release_lab.py --lab lab verify packages/service-desk-1.0.0.zip
```

This command checks the artifact and its contents within the declared scope. Authenticity answers a different question: who issued the reference data, and how did you obtain that information from a trusted source? When an archive and its digest arrive together in an unknown message, matching SHA-256 by itself cannot identify the author. For this exercise, record that you obtained the original kit from the course documents.

Check a **reproducible release** with two builds from the same source revision in an equivalently specified environment. Record the file order, rules for archive timestamps, and the build tools. Then compare the digest of the complete archive. If the ZIP digests differ while their extracted files match, separately check their metadata and entry ordering. Matching archive digests support the byte-for-byte claim, while a clean installation shows that the packaged file can actually be used.

## Self-check

1. The unit checks are green, but the ZIP omits an SQL resource. Which test exposes the problem and how would you record the acceptance decision?
2. Version `1.1.0` adds `inspect`. Why should you check the existing `register` and `find` commands, and what can these checks tell you about SQLite compatibility?
3. A recipient received an archive and its digest in the same unknown message. The digest matches. What can they safely conclude about integrity, and what would demonstrate origin?
4. Two builds unpack to the same files but have different archive SHA-256 values. Which packaging conditions should you inspect and what should you record now?
5. An incorrect instruction is found after acceptance. Why should a correction have a new, identifiable revision? What must remain traceable under the old version?

<details>
<summary>Recall the theory</summary>

The version describes changes to the declared interface. The manifest describes the contents of a particular artifact. A digest assists in comparing bytes. Acceptance includes the behavior of the packaged release and the bounds of the evidence.
</details>

<details>
<summary>Hint. Name the object being checked</summary>

For each answer, identify whether you are looking at the source, the installed kit, the whole archive, the origin of the reference data, or a previous SQLite file. Then choose an observation that concerns that object.
</details>

<details>
<summary>Compare your answers after trying</summary>

1. Install the candidate in a clean folder and initialize SQLite. Hold acceptance until the resource is present and the same check passes from a new archive.
2. The existing commands must preserve their arguments and promised results. Testing with an existing database separately confirms that the data in that file can be read and written as intended.
3. The received bytes match the supplied reference. Evidence of origin requires a trusted way to obtain the reference digest or a signature that can be checked with a trusted key.
4. Inspect entry order, timestamps, and packaging settings. The extracted contents match. The two complete archives do not match byte for byte.
5. The old number must continue to identify the original artifact and its reference data. Give the new edition a distinct version, documentation of the change, and a test record.
</details>

## Practice

Treat release `1.0.0` as a distinct object to verify. Connect every release criterion to a concrete observation, and record which discrepancy would stop installation.

### Record the candidate

Use the [editable template](../artifacts/release-lab-template.en.md) to record the version, source of the package, and its current SHA-256 value. Open the ZIP in an archive viewer and locate the code, SQL, instructions, and integrity information. Write one sentence for the `1.1.0` Release Notes and one line for its changelog. Specify the environment and a known limitation.

### Compare two outcomes

Run `verify` on the package downloaded from the course. In a separate teaching copy of the ZIP, change one line of the README, leaving the integrity data unchanged. Predict the result before checking it. If you can edit the copy in your archive tool, check it and write down both outputs and exit codes. Mark a case you could not run as “not checked”. Continue using the original package.

### Make the decision

Keep three conditions separate in your record: verified package contents, byte-for-byte matching builds, and a successful run after installation. Note what you have observed, what still needs evidence from the next lesson, and whether you can call the release ready for your colleague now.

<details>
<summary>Hint 1. Tie the result to the archive bytes</summary>

Record the path and version of the original ZIP before checking it. Then record the path of the separate copy. If the results differ, the first observation points to an exact file and the second shows the specific change that caused verification to fail.
</details>

<details>
<summary>Hint 2. Keep the pieces of evidence separate</summary>

Record SHA-256 verification, information about origin, and the new run independently. Passing archive verification clears the way for a clean installation. Working behavior still needs a smoke test.
</details>

<details>
<summary>Compare with the example after trying</summary>

The original package should pass verification. The copy with the edited README should fail. Rebuild or recover an artifact with mismatched contents through a known source. Compare your record with the [worked package example](../artifacts/release-lab-example.en.md). Full acceptance requires the actual results of installation and a successful write to SQLite.
</details>

### Transfer

A workshop uses a separate calibration register utility. An update adds an export function and preserves the existing lookup command and record format. Identify the version component to increment, one piece of evidence that identifies the trusted original package, and three acceptance criteria. Describe an observation that would disprove readiness even if the archive passed integrity verification.
