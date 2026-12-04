"""Compare two ways to count ready equipment by group."""

from collections import Counter


def is_ready_in_group(record, group):
    return record[0] == group and record[1]


def summarize_scan(records):
    """Scan the entire input once for every observed group."""
    groups = sorted({label for label, _ in records})
    return {
        group: sum(is_ready_in_group(record, group) for record in records)
        for group in groups
    }


def summarize_once(records):
    """Collect all group totals in one pass, including groups with zero ready items."""
    counts = Counter()
    for group, ready in records:
        counts[group] += int(ready)
    return dict(sorted(counts.items()))
