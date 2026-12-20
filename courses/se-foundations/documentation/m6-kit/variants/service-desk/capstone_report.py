"""Complete the local equipment summary after reading the capstone brief."""

import argparse
import json
from pathlib import Path
import sys


def report(database, equipment):
    """Return (exit_code, result) without changing database."""
    # TODO: Distinguish known equipment with no requests from unknown equipment.
    # TODO: Count requests and pending dispatch jobs only for equipment.
    return 2, {"status": "todo"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", required=True, type=Path)
    parser.add_argument("--equipment", required=True)
    args = parser.parse_args()
    code, result = report(args.db, args.equipment)
    print(json.dumps(result))
    return code


if __name__ == "__main__":
    sys.exit(main())
