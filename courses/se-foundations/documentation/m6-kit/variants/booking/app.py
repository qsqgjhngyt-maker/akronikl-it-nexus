"""Implement the reservation rules for the equipment booking variant."""

from starter_app import run

SCHEMA = """
PRAGMA foreign_keys = ON;
CREATE TABLE resource (id TEXT PRIMARY KEY NOT NULL) STRICT;
CREATE TABLE booking (
    operation TEXT PRIMARY KEY NOT NULL,
    resource TEXT NOT NULL REFERENCES resource(id),
    start INTEGER NOT NULL CHECK (start >= 0),
    end INTEGER NOT NULL CHECK (end <= 1440 AND end > start)
) STRICT;
INSERT INTO resource VALUES ('scope-a'), ('scope-b');
"""
LIST = "SELECT operation, resource, start, end FROM booking ORDER BY operation"


def apply(connection, request):
    # TODO: Validate start/end, resolve replay versus changed operation, then check overlaps.
    # Keep the read and write within the transaction provided by starter_app.
    return 2, {"status": "todo"}


if __name__ == "__main__":
    raise SystemExit(run(SCHEMA, LIST, apply))
