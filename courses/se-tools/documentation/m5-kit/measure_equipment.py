"""Measure two implementations with identical input and separate profile passes."""

import argparse
import cProfile
import csv
import json
from pathlib import Path
import platform
import pstats
from statistics import median
import sys
from time import perf_counter_ns
import tracemalloc

from equipment_summary import summarize_once, summarize_scan


IMPLEMENTATIONS = {"scan": summarize_scan, "one_pass": summarize_once}


def verify(summary, expected):
    if summary != expected:
        raise ValueError("Implementations returned different equipment summaries.")


def dataset(size, groups):
    return tuple((f"equipment-{index % groups:03d}", (index * 7 + index // groups) % 5 < 2)
                 for index in range(size))


def capture_profile(summary, records, expected):
    manager = cProfile.Profile()
    verify(manager.runcall(summary, records), expected)
    performance = pstats.Stats(manager)
    named_functions = {}
    for (file, _, name), (_, calls, own, cumulative, _) in performance.stats.items():
        if Path(file).name == "equipment_summary.py":
            named_functions[name] = {"calls": calls, "own_seconds": own, "cumulative_seconds": cumulative}
    return {"total_calls": performance.total_calls, "profile_seconds": performance.total_tt,
            "functions": named_functions}


def capture_allocations(summary, records, expected):
    tracemalloc.start()
    try:
        actual = summary(records)
        _, peak = tracemalloc.get_traced_memory()
        verify(actual, expected)
        return peak
    finally:
        tracemalloc.stop()


def measure(sizes, groups, repeats):
    result = {
        "python": sys.version.split()[0], "system": platform.system(), "machine": platform.machine(),
        "groups": groups, "repeats": repeats, "samples": [], "comparisons": [],
    }
    for size in sizes:
        records = dataset(size, groups)
        expected = summarize_once(records)
        verify(summarize_scan(records), expected)
        samples = {version: [] for version in IMPLEMENTATIONS}
        for iteration in range(repeats):
            order = list(IMPLEMENTATIONS.items())
            if iteration % 2:
                order.reverse()
            for name, summary in order:
                start = perf_counter_ns()
                actual = summary(records)
                elapsed = perf_counter_ns() - start
                verify(actual, expected)
                samples[name].append(elapsed)
                result["samples"].append({"records": size, "round": iteration + 1, "implementation": name, "elapsed_ns": elapsed})
        comparison = {
            "records": size, "same_result": True,
            "median_elapsed_ns": {name: median(values) for name, values in samples.items()},
            "profiles": {},
        }
        for name, summary in IMPLEMENTATIONS.items():
            comparison["profiles"][name] = capture_profile(summary, records, expected)
            comparison["profiles"][name]["traced_python_peak_bytes"] = capture_allocations(summary, records, expected)
        result["comparisons"].append(comparison)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="A new directory for measurements.csv and report.json")
    parser.add_argument("--sizes", type=int, nargs="+", default=[4000, 16000])
    parser.add_argument("--groups", type=int, default=80)
    parser.add_argument("--repeats", type=int, default=9)
    args = parser.parse_args()
    if min(args.sizes) < 1 or args.groups < 1 or args.repeats < 3:
        parser.error("Use positive sizes and groups and at least three repeats.")
    args.output.mkdir()
    result = measure(args.sizes, args.groups, args.repeats)
    with (args.output / "measurements.csv").open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=("records", "round", "implementation", "elapsed_ns"))
        writer.writeheader()
        writer.writerows(result["samples"])
    (args.output / "report.json").write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"measured": len(result["samples"]), "output": args.output.name}))


if __name__ == "__main__":
    main()
