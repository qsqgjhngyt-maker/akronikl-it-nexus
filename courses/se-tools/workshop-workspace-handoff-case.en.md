# Capstone. Prepare and hand off a reproducible workspace

You have received a teaching project and need to hand it off so a colleague can repeat the check from a fresh extraction. Choose one variant and decide in advance what observation will justify handoff.

| Variant | Starting material | Controlled failure | What the recipient should repeat |
| --- | --- | --- | --- |
| A | Service Desk 1.1.2 and a synthetic request | Running the module from the kit root | Initialize a fresh SQLite file, register and find the request, check the projection, and run the tests |
| B | Two projects and two local wheels | Running project A with B's Python | Create two environments, install the pinned versions, and obtain the two expected outputs |
| C | Training data processor and tests | A failed test for a flag surrounded by spaces | Inspect the value in the debugger, rerun tests, implement a single-pass summary, and compare its results and profile with the original |

Prepare a workspace record, folder map, list of inputs and dependencies, short run guide, and record of the failure and recovery. Save evidence from the run. For C, include function profiles that let the recipient distinguish the two algorithms. Give them verified training inputs and a separate archive checksum. Record their observations separately from your own.

Assessment covers accurate requirements, correct environment, complete checks, reasoned diagnosis, and a handoff someone else can repeat. Record the platform and version limits in the workspace record. [Editable workspace record](artifacts/workspace-handoff-template.en.md). [Handoff lesson](lessons/handoff-developer-workspace.en.md).

<details>
<summary>Compare with a worked record after trying</summary>

[Worked record with observations](artifacts/workspace-handoff-example.en.md). Compare the types of evidence and use the actual results from your variant.

</details>
