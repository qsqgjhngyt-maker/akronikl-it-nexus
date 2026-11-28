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


def main():
    curriculum = read("curriculum.json")
    assert len(curriculum["modules"]) == 4
    assert all(len(module["topics"]) == 4 for module in curriculum["modules"])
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
        assert len(ru["practices"]) == len(en["practices"]) == 2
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

    assert (stats["topics"],stats["editions"],stats["exercises"],stats["labs"],stats["projects"]) == (16,32,32,4,1)
    print(json.dumps(stats, ensure_ascii=False))


if __name__ == "__main__":
    main()
