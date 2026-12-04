"""Implement the enrollment rules for the education variant."""

from starter_app import run

SCHEMA = """
PRAGMA foreign_keys = ON;
CREATE TABLE session (id TEXT PRIMARY KEY NOT NULL, capacity INTEGER NOT NULL CHECK (capacity > 0)) STRICT;
CREATE TABLE learner (id TEXT PRIMARY KEY NOT NULL) STRICT;
CREATE TABLE enrollment (
    session TEXT NOT NULL REFERENCES session(id),
    student TEXT NOT NULL REFERENCES learner(id),
    PRIMARY KEY (session, student)
) STRICT;
INSERT INTO session VALUES ('class-a', 2), ('class-b', 1);
INSERT INTO learner VALUES ('learner-a'), ('learner-b'), ('learner-c');
"""
LIST = "SELECT session, student FROM enrollment ORDER BY session, student"


def apply(connection, request):
    # TODO: Handle replay, session capacity, new enrollment and cancellation.
    # Keep the read and any write within the transaction provided by starter_app.
    return 2, {"status": "todo"}


if __name__ == "__main__":
    raise SystemExit(run(SCHEMA, LIST, apply))
