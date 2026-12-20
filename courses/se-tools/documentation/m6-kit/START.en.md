# Start here for the Module 6 kit

Prepare PowerShell and a verified Python 3.12+. Variant A requires SQLite 3.37+ in the selected Python. Compare the Academy ZIP with the separately downloaded SHA-256 before opening it, then extract to a fresh training directory. Run the commands in your practice copy with synthetic data.

1. [Verify the inputs and prepare a workspace](guides/lessons/reproducible-developer-workspace.en.md).
2. [Deploy the chosen project and verify its result](guides/lessons/deploy-existing-project.en.md).
3. [Reproduce a failure and restore a working configuration](guides/lessons/diagnose-and-restore-environment.en.md).
4. [Assemble the workspace handoff](guides/lessons/handoff-developer-workspace.en.md) and read the [capstone brief](guides/workshop-workspace-handoff-case.en.md).

| Variant | Folder | Result to verify |
| --- | --- | --- |
| A · Service Desk | variant-a-service-desk | Fresh SQLite database, request registration, lookup, projection, and tests |
| B · Dependencies | variant-b-packages | Two independent environments, two locally installed versions, and different results |
| C · Diagnostics | variant-c-debugging | Cause of failure, regression, equal outputs, and a control measurement |

Fill in the [workspace record](guides/artifacts/workspace-handoff-template.en.md) with observations from your run. SHA256.json lists checksums for files within the kit. Use a fresh extraction for a replay and record the second developer's observations separately.
