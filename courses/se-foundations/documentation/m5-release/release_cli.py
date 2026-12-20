"""Run the accepted Service Desk CLI or a local, read-only operator summary."""

from contextlib import closing
import json
from pathlib import Path
import sqlite3
import sys

from service_desk.__main__ import emit, main


def run():
    edition = json.loads(Path(__file__).with_name("RELEASE.json").read_text(encoding="utf-8"))
    if sys.argv[3:] != ["inspect"]:
        return main()
    threshold = edition["operatorSummaryThreshold"]
    if threshold is None:
        return emit("unsupported_command", exit_code=2)
    database = Path(sys.argv[2])
    try:
        with closing(sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True)) as connection:
            requests, pending = connection.execute(
                "SELECT (SELECT count(*) FROM request), "
                "(SELECT count(*) FROM dispatch_job WHERE status = 'PENDING')"
            ).fetchone()
    except sqlite3.Error:
        return emit("storage_error", exit_code=2)
    return emit("inspected", {"requests": requests, "pending": pending, "attention": pending >= threshold})


if __name__ == "__main__":
    sys.exit(run())
