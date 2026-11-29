"""Run the approved examples and grading contracts in native CPython."""
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1] / "courses" / "python"


def read(name):
    return json.loads((ROOT / name).read_text(encoding="utf-8"))


def execution(source, stdin):
    env = {**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUTF8": "1"}
    run = subprocess.run(
        [sys.executable, "-c", source],
        input=stdin, capture_output=True, text=True, encoding="utf-8",
        env=env, timeout=4,
    )
    return run.stdout, run.stderr, run.returncode


def expectation(record):
    return record["output"], record.get("stderr", ""), record.get("exitCode", 0)


def contracts(lesson):
    return lesson["practices"] + [lesson[key] for key in ("lab", "project") if key in lesson]


def check_projects(manifest, topics, existing_ids):
    ru, en = [read(f"projects.{locale}.json") for locale in ("ru", "en")]
    solutions = read("project-solutions.json")["solutions"]
    assert len(ru) == len(en) and len([row for row in ru if not row["final"]]) >= 6
    assert len([row for row in ru if row["final"]]) == 2
    assert manifest.get("projectCount", len(ru) + 1) == len(ru) + 1
    assert set(solutions) == {row["id"] for row in ru}
    checks = 0
    for left, right in zip(ru, en, strict=True):
        project_id = left["id"]
        assert project_id not in existing_ids
        existing_ids.add(project_id)
        for key in ("id", "lessonId", "section", "files", "stdin", "final"):
            assert left[key] == right[key], (project_id, key)
        for key in ("title", "task", "input", "output", "constraints", "criterion", "steps", "hints"):
            assert left[key] and right[key] and left[key] != right[key], (project_id, key)
        assert left["section"] == project_id.replace("python.project-", "python-project-")
        assert left["lessonId"] in topics and left["lessonId"] == solutions[project_id]["lessonId"]
        assert len(left["cases"]) >= 4
        for case, translated in zip(left["cases"], right["cases"], strict=True):
            assert case["input"] == translated["input"] and expectation(case) == expectation(translated)
            actual = execution(solutions[project_id]["source"], case["input"])
            assert actual == expectation(case), (project_id, case, actual)
            checks += 1
    return len(ru), checks


def main():
    curriculum = read("curriculum.json")
    assert len(curriculum["modules"]) >= 4
    assert all(module["topics"] for module in curriculum["modules"])
    modules = [module["id"] for module in curriculum["modules"]]
    manifest = read("manifest.json")
    assert manifest["availableModuleIds"] == modules
    topics = [topic for module in curriculum["modules"] for topic in module["topics"]]
    expected = [topic["id"] for topic in topics]
    assert manifest["availableTopicIds"] == expected
    previous = set()
    stats = {"topics": 0, "editions": 0, "examples": 0, "checks": 0, "exercises": 0,
             "labs": 0, "projects": 0, "python": sys.version.split()[0]}
    seen_exercises = set()

    for topic in topics:
        lesson_id = topic["id"]
        assert set(topic["prerequisites"]).issubset(previous), lesson_id
        previous.add(lesson_id)
        ru = read(f"lessons/{lesson_id}.ru.json")
        en = read(f"lessons/{lesson_id}.en.json")
        assert ru["id"] == en["id"] == lesson_id
        assert (ru["locale"], en["locale"]) == ("ru", "en")
        assert ru["contentRevision"] == en["contentRevision"] == topic["revision"]
        assert ru["skill"] == en["skill"]
        assert 2 <= len(ru["practices"]) == len(en["practices"]) <= 5
        assert len(ru["sections"]) == len(en["sections"])
        assert len(ru["selfcheck"]) == len(en["selfcheck"])
        batches = contracts(ru), contracts(en)
        assert len(batches[0]) == len(batches[1])

        for left, right in zip(ru["sections"], en["sections"], strict=True):
            example = left.get("code")
            assert example == right.get("code"), lesson_id
            if example:
                assert execution(example["source"], example["stdin"]) == expectation(example), lesson_id
                stats["examples"] += 1
        references = read(f"solutions/{lesson_id}.json")
        assert references["lessonId"] == lesson_id
        assert set(references["solutions"]) == {task["id"] for task in batches[0]}
        for left, right in zip(*batches, strict=True):
            exercise_id = left["id"]
            assert exercise_id == right["id"] and exercise_id not in seen_exercises
            seen_exercises.add(exercise_id)
            assert left["files"] == right["files"]
            assert left["hints"] and len(left["hints"]) == len(right["hints"])
            assert left["task"] and right["task"]
            assert "referenceSolution" not in left and "referenceSolution" not in right
            source = references["solutions"][exercise_id]
            assert len(left["cases"]) == len(right["cases"])
            for case, translated_case in zip(left["cases"], right["cases"], strict=True):
                assert case["input"] == translated_case["input"]
                assert expectation(case) == expectation(translated_case)
                actual = execution(source, case["input"])
                assert actual == expectation(case), (exercise_id, case, actual)
                stats["checks"] += 1
        stats["topics"] += 1
        stats["editions"] += 2
        stats["exercises"] += len(ru["practices"])
        stats["labs"] += "lab" in ru
        stats["projects"] += "project" in ru

    required_topics = {
        "python.first-program", "python.variables-types", "python.input-conversion",
        "python.arithmetic", "python.comparisons", "python.conditions", "python.while-loop",
        "python.for-loop", "python.strings", "python.lists", "python.tuples-sets",
        "python.dictionaries", "python.functions", "python.scope", "python.exceptions",
        "python.decomposition",
    }
    assert required_topics.issubset(previous)
    assert {f"{lesson}.task-{number}" for lesson in required_topics for number in (1, 2)}.issubset(seen_exercises)
    assert stats["editions"] == 2 * len(expected)
    assert stats["labs"] >= 4 and stats["projects"] >= 1
    added_projects, added_checks = check_projects(manifest, previous, seen_exercises)
    stats["projects"] += added_projects
    stats["checks"] += added_checks
    print(json.dumps(stats, ensure_ascii=False))


if __name__ == "__main__":
    main()
