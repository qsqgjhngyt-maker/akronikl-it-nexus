"""Check a teaching board for dependency, evidence and WIP problems."""

import json
import sys

STATES = {"backlog", "ready", "doing", "review", "done"}
ACTIVE = {"doing", "review"}


def validate_board(board):
    if not isinstance(board, dict) or board.get("schemaVersion") != 1:
        return ["Use a board with schemaVersion 1."]

    limit = board.get("wipLimit")
    tasks = board.get("tasks")
    if type(limit) is not int or limit < 1 or not isinstance(tasks, list) or not tasks:
        return ["Provide a positive integer WIP limit and at least one task."]

    by_id = {}
    for task in tasks:
        if not isinstance(task, dict):
            return ["Each task must be an object."]
        task_id = task.get("id")
        state = task.get("state")
        dependencies = task.get("dependsOn")
        if not isinstance(task_id, str) or not task_id.strip() or task_id in by_id:
            return ["Each task must have a distinct, non-empty ID."]
        if not isinstance(state, str) or state not in STATES:
            return [f"{task_id}: choose a known state."]
        if not isinstance(dependencies, list) or not all(isinstance(item, str) for item in dependencies):
            return [f"{task_id}: list dependency IDs."]
        by_id[task_id] = task

    errors = []
    for task_id, task in by_id.items():
        dependencies = task["dependsOn"]
        missing = sorted(set(dependencies) - by_id.keys())
        if missing:
            errors.append(f"{task_id}: unknown dependencies {', '.join(missing)}.")
        elif task["state"] != "backlog":
            waiting = [item for item in dependencies if by_id[item]["state"] != "done"]
            if waiting:
                errors.append(f"{task_id}: waiting for {', '.join(waiting)}.")
        if task["state"] == "done" and (
            not isinstance(task.get("evidence"), str) or not task["evidence"].strip()
        ):
            errors.append(f"{task_id}: done requires a reference to observed evidence.")

    unresolved = {
        task_id: set(task["dependsOn"]) & by_id.keys() for task_id, task in by_id.items()
    }
    while unresolved:
        ready = {task_id for task_id, dependencies in unresolved.items() if not dependencies}
        if not ready:
            errors.append("A dependency cycle blocks the remaining tasks.")
            break
        unresolved = {
            task_id: dependencies - ready
            for task_id, dependencies in unresolved.items()
            if task_id not in ready
        }

    active = sum(task["state"] in ACTIVE for task in tasks)
    if active > limit:
        errors.append(f"WIP {active} exceeds the limit of {limit}.")
    return errors


def main():
    try:
        board = json.load(sys.stdin)
    except (json.JSONDecodeError, UnicodeDecodeError):
        errors = ["The input must be valid JSON."]
    else:
        errors = validate_board(board)
    status = "board_invalid" if errors else "board_consistent"
    print(json.dumps({"status": status, "errors": errors}))
    return 2 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
