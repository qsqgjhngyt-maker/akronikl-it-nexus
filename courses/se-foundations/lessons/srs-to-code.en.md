# From SRS requirements to program code

**Outcome.** Trace a requirement from the design documents to an executable action, find the decision in code, and explain the result using the interface and stored data.

## Find the source of the commitment

A dispatcher opens a request by the number an employee received at registration. If the program issued the number immediately after validating the form, the dispatcher might search for a record that has yet to be saved. In M1, `intake` ended at validation and reported `ready_to_save`. In M3, registration must confirm the write, and a separate command must find the record after the first process has exited. Another learner can repeat that check.

Recall the difference between valid input and a saved request. You need to be able to read one JSON record and recognize a function name. The examples use an isolated local learning directory with synthetic data.

## Translate the SRS into a map of decisions

SRS stands for software requirements specification. It records the behavior a user or caller can expect. A contract states the allowed input, observable output, and errors. The engineer then chooses where to validate the data and where to create a durable record. A good map links each implementation choice to a requirement and an experiment.

```mermaid
flowchart TD
    accTitle: From an approved SRS to execution
    accDescr: JSON input passes through the command interface and validation. Storage saves the record. Separate checks read the data and review the output.
    S["SRS and criteria"] --> C["CLI: input and output"]
    C --> V["Intake validation"]
    V --> D["SQLite storage"]
    D --> C
    D --> T["File database checks"]
```

| Level | Where to look | Question it answers |
| --- | --- | --- |
| Agreed behavior | R1–R4 and P01–P08 in the workshop brief | Which outcomes and boundaries must be observable |
| Command interface | `service_desk/__main__.py`, `read_request` and `emit` | How to read JSON, name the outcome, and exit |
| Reused validation | `intake/main.py`, `review_request` | Whether the required synthetic fields are admissible |
| Storage and queries | `service_desk/store.py`, `register`, `lookup`, and `provider_payload` | When saving is confirmed, which record is returned, and which fields are projected |
| Physical schema | `service_desk/data/workshop-data-model.sql` | Which constraints protect the state and the projection |
| Executable evidence | `service_desk/tests/test_file_storage.py` | What the process returned and what survived in the file |

## Trace one run

The educational registration body has exactly two fields. Their names, `equipmentCode` and `description`, follow the agreed OpenAPI description from the earlier discipline. The command interface accepts the synthetic employee and operation key through `--employee` and `--key`. It passes data to `review_request` in the internal form `reporter`, `equipment_code`, and `description`. A `ready_to_save` result allows the command to pass the input to storage. Choosing an employee in the local command establishes no identity in a live system.

With a fresh database containing employee `staff-a` and equipment `A-17`, this is the educational input for registration.

```json
{"equipmentCode":"A-17","description":"A panel is making noise"}
```

Using `service_desk/examples/valid.json`, the command `register --employee staff-a --key K-7` returns JSON with `status=registered` and `number=R-101` after the write. That number is expected in a fresh learning database. In a new process, run `find R-101` to find the same equipment and description. Exit code 0 means the named operation succeeded. The command interface maps a write exception to `storage_error`, exit code 2, and no number. This lets the caller distinguish registration from input validation.

## Check the boundaries of the local implementation

Compare two checks. Incomplete JSON should yield `invalid_request` before the database is reached, and a fresh database should still have no request or dispatch job. When valid registration returns a number, a separate `find` run confirms the saved state. JSON output alone does not show the state of the file after the process exits.

For R4, compare the internal record with `payload R-101`. The record has an equipment code and a description. The projection command returns a `status=projected` envelope containing a `payload` object with one field, `requestNumber`. The `number` field belongs to the registration result. These names belong to different outputs. The slice performs no external delivery. The local commands register and search records without HTTP requests or live server authorization. Q1/Q2 remain open and CR-01/CR-02 are unimplemented proposals.

## Self-check

1. How do you trace R1 to an observation in a separate process?
2. Where would you begin if invalid JSON reached the write? What evidence would direct you to the storage layer?
3. Why does `ready_to_save` from `intake` fail to establish that `find` will retrieve a record?
4. The CLI returns `number`, while the provider projection has `requestNumber`. How would you check R4 and which object should you compare?
5. Can `--employee staff-a` establish server authorization? What has actually been verified?

<details>
<summary>Recall the theory</summary>

The SRS sets the expected behavior, the contract identifies the input and outcome, and the code implements the transition. A check can observe JSON, the exit code, and file state across different processes.

</details>

<details>
<summary>Start with the action in the requirement</summary>

Underline “after saving” in R1. Name one operation that could save the request and a separate read that could verify it.

</details>

<details>
<summary>Compare your reasoning after trying</summary>

R1 connects `register` and a subsequent `find` in the same file database. Check format errors at `read_request` and inspect records by reading them separately. `ready_to_save` describes admissible input. R4 checks the exact keys inside `payload`, and synthetic local employee context supports a scenario and key-scope check.

</details>

## Practice

### Task and inputs

Open the [workshop brief](../workshop-implementation-case.en.md) and find R1 and R4. In the educational `artifacts` directory, read the instructions in `service_desk/README.md` and initialize a fresh database at a separate path. Predict a valid registration, the next `find`, and `payload` before running them. Repeat the check against a second fresh file with deliberately incomplete JSON and compare the output with your prediction. Record actual observations after execution.

### What to produce

Write three rows linking a requirement, function, and observation. Record the input, command, exit code, and part of the JSON result. For R4, check the exact set of field names in the nested object. Then diagnose a hypothetical case in which registration reported success and a separate lookup found no record. State what you would need to observe before changing anything.

<details>
<summary>Hint 1. Find the first transition</summary>

Follow where the fields come from in `read_request` and which outcome passes them to `store.register`. Open each later function as you follow one input.

</details>

<details>
<summary>Hint 2. Compare three independent observations</summary>

Record the process exit code, its `status`, and the state observed in the next read separately. For R4, compare only the keys of the `payload` object.

</details>

<details>
<summary>Compare after your attempt</summary>

After saving valid input, a fresh database returns `registered` with `R-101`, and a separate lookup finds the record. Incomplete JSON gives `invalid_request`, exit code 2, and no new record. The `payload` object with `requestNumber` traces to R4. For an unexpected result, check that the commands use the same database path. Then check the commit boundary, input, and exact number returned.

</details>

### Transfer

For a reservation system, write three rows linking a condition, module responsibility, and observation. A saved reservation must be retrievable by number, and the public timetable should receive only the time and number. Name the outcome each recipient sees and propose one independent persistence check.

### What comes next

Next you will compare a successful save with an error on the second write. You will need to inspect both tables after the process exits.
