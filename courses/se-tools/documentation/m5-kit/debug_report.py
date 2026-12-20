"""Reproduce a defect using a synthetic equipment report."""

import json
import sys


def normalize_status(raw):
    return raw.strip().lower()


def make_summary(raw, raw_count="3"):
    normalized = normalize_status(raw)
    quantity = int(raw_count)
    if quantity < 0:
        raise ValueError("quantity must be non-negative")
    if normalized == "ready":
        return {"branch": "ready", "ready": quantity, "total": quantity}
    return {"branch": "review", "ready": 0, "total": quantity}


def main():
    raw = sys.argv[1] if len(sys.argv) > 1 else " READY "
    raw_count = sys.argv[2] if len(sys.argv) > 2 else "3"
    print(json.dumps(make_summary(raw, raw_count), sort_keys=True))


if __name__ == "__main__":
    main()
