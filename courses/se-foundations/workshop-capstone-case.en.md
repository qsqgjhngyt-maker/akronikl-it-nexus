# Workshop case. Capstone software engineering project

The training workshop needs a working local product a new team member can launch and verify. Choose one project, prove the central rule against a file-backed database, and deliver a release with instructions, checks and evidence of data preservation.

## Choose one domain

Open the [project cards](artifacts/capstone-variants.en.md). The starter contains separate `variants/service-desk`, `variants/booking` and `variants/education` folders. Work from one folder, inspect its input data, and record the expected outcome before editing. For B and E, run `python -m unittest -v` from your variant folder. The initial state reflects the unfinished `apply` operation. Rerun the checks after implementing it and contribute a boundary case of your own.

## Work through the project stages

| Stage | What to hand to a reviewer |
| --- | --- |
| Planning | Goal, scope, requirements, architecture decision, plan and risks |
| Implementation | Working sources, synthetic input, file schema, normal and error flow |
| Verification | Traceability matrix, RED and GREEN on the same input, regression and defect log |
| Release | Repeatable archives, manifest, SHA-256, install, update and rollback instructions |
| Maintenance | Evidence of current data preservation, a separately restored snapshot, guide and limitations |
| Defense | Presentation, clean-start demonstration, conclusion against the release criteria |

Use synthetic data and a local CLI. Agree on one change for a compatible release. Demonstrate distinct old and new records, return to the older program and repeat an operation exactly. Recover the snapshot at a separate path and verify its point in time. Record how the local package is built and how a second build is compared.

## Prepare the conclusion and defense

Complete the [editable dossier](artifacts/capstone-lab-template.en.md). Relate observations to your variant's requirements and document limitations. Use the editable presentation from the documents panel. After your attempt, open the separate Service Desk reference to compare the evidence structure. Design and implement your own solution for B or E.
