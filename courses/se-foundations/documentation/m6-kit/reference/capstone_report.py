"""Report request counts for a single equipment code in the local lab."""

import argparse
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import sys


def emit(status, fields=None, *, code=0):
    print(json.dumps({"status": status, **(fields or {})}))
    return code


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", required=True, type=Path)
    parser.add_argument("--equipment", required=True)
    args = parser.parse_args()
    if not args.equipment or args.equipment != args.equipment.strip():
        return emit("invalid_equipment", code=2)
    try:
        uri = args.db.resolve().as_uri() + "?mode=ro"
        with closing(sqlite3.connect(uri, uri=True)) as connection:
            if connection.execute("PRAGMA user_version").fetchone()[0] != 0:
                return emit("incompatible_schema", code=2)
            totals = connection.execute(
                """
                SELECT count(r.request_id), count(j.request_id) FILTER (WHERE j.status = 'PENDING')
                FROM equipment AS e
                LEFT JOIN request AS r ON r.asset_code = e.asset_code
                LEFT JOIN dispatch_job AS j ON j.request_id = r.request_id
                WHERE e.asset_code = ?
                GROUP BY e.asset_code
                """,
                (args.equipment,),
            ).fetchone()
    except (OSError, sqlite3.Error):
        return emit("storage_error", code=2)
    if totals is None:
        return emit("unknown_equipment", code=2)
    requests, pending = totals
    return emit("reported", {"equipment": args.equipment, "requests": requests, "pending": pending})


if __name__ == "__main__":
    sys.exit(main())
