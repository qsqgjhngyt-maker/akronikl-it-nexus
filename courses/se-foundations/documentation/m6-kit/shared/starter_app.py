"""Small local JSON CLI. The domain rules belong to the learner's apply function."""

import argparse
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import sys


def emit(status, fields=None, *, code=0):
    print(json.dumps({"status": status, **(fields or {})}))
    return code


def run(schema, list_rows, apply):
    parser = argparse.ArgumentParser()
    parser.add_argument("--db", type=Path, required=True)
    parser.add_argument("command", choices=("init", "apply", "list"))
    arguments = parser.parse_args()
    database = arguments.db
    if arguments.command == "init":
        try:
            with database.open("xb"):
                pass
        except FileExistsError:
            return emit("database_exists", code=2)
        try:
            with closing(sqlite3.connect(database)) as connection:
                connection.executescript(schema)
        except sqlite3.Error:
            database.unlink()
            return emit("storage_error", code=2)
        return emit("initialized")
    try:
        with closing(sqlite3.connect(database.resolve().as_uri() + "?mode=rw", uri=True)) as connection:
            connection.row_factory = sqlite3.Row
            connection.execute("PRAGMA foreign_keys = ON")
            if arguments.command == "list":
                return emit("listed", {"rows": [dict(row) for row in connection.execute(list_rows)]})
            try:
                request = json.load(sys.stdin)
            except (ValueError, UnicodeError):
                return emit("invalid", code=2)
            if not isinstance(request, dict):
                return emit("invalid", code=2)
            with connection:
                connection.execute("BEGIN IMMEDIATE")
                code, result = apply(connection, request)
                if code != 0:
                    connection.rollback()
            print(json.dumps(result))
            return code
    except sqlite3.Error:
        return emit("storage_error", code=2)
