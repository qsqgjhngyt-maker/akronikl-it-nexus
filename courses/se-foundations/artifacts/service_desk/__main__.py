"""Run registration and queries from an isolated local teaching terminal."""

import argparse
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import sys

from intake.main import review_request
from . import store


def read_request(employee):
    try:
        body = json.load(sys.stdin)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None
    if not isinstance(body, dict) or body.keys() != {"equipmentCode", "description"}:
        return None
    validated = review_request({
        "reporter": employee,
        "equipment_code": body["equipmentCode"],
        "description": body["description"],
    })
    return body if validated["status"] == "ready_to_save" else None


def emit(status, detail=None, exit_code=0):
    print(json.dumps({"status": status, **(detail or {})}, ensure_ascii=True))
    return exit_code


def parse_arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", type=Path, required=True, help="Synthetic teaching SQLite path")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("init")
    registration = commands.add_parser("register")
    registration.add_argument("--employee", required=True, help="Synthetic actor context")
    registration.add_argument("--key", required=True, help="Employee-scoped operation key")
    for name in ("find", "payload", "observe"):
        command = commands.add_parser(name)
        command.add_argument("number")
        if name == "observe":
            command.add_argument("outcome", choices=["REJECTED_BEFORE_ACCEPTANCE", "UNKNOWN"])
    return parser.parse_args()


def main():
    args = parse_arguments()
    request = None
    if args.command == "register":
        request = read_request(args.employee)
        if request is None or not args.key.strip():
            return emit("invalid_request", exit_code=2)
    try:
        if args.command == "init":
            store.initialize(args.db)
            return emit("initialized")
        with closing(store.connect(args.db)) as connection:
            if args.command == "register":
                status, number = store.register(
                    connection, args.employee, args.key, request["equipmentCode"], request["description"]
                )
                return emit(status, {"number": number}, 0) if number else emit(status, exit_code=2)
            if args.command == "find":
                result = store.lookup(connection, args.number)
                return emit("found", {"request": result}) if result else emit("not_found", exit_code=2)
            if args.command == "payload":
                result = store.provider_payload(connection, args.number)
                return emit("projected", {"payload": result}) if result else emit("not_found", exit_code=2)
            result = store.record_dispatch_observation(connection, args.number, args.outcome)
            return emit("recorded", result) if result else emit("not_found", exit_code=2)
    except FileExistsError:
        return emit("database_exists", exit_code=2)
    except (OSError, sqlite3.Error):
        return emit("storage_error", exit_code=2)


if __name__ == "__main__":
    sys.exit(main())
