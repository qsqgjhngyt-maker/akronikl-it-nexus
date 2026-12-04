"""Check the environment for the centimetre-based project."""

from importlib import metadata
import json

EXPECTED_VERSION = "1.0.0"


def main():
    record = {"project": "A", "expectedVersion": EXPECTED_VERSION,
              "packageVersion": None, "defaultInputUnit": None, "millimetres": None}
    try:
        from nexus_lab_units import INPUT_UNIT, to_millimetres
        version = metadata.version("nexus-lab-units")
    except (ModuleNotFoundError, metadata.PackageNotFoundError) as error:
        if error.name != "nexus_lab_units" and not isinstance(error, metadata.PackageNotFoundError):
            raise
        print(json.dumps({"status": "missing_dependency", **record}))
        return 2

    ready = version == EXPECTED_VERSION
    record.update(packageVersion=version, defaultInputUnit=INPUT_UNIT, millimetres=to_millimetres(250))
    print(json.dumps({"status": "ready" if ready else "wrong_environment", **record}))
    return 0 if ready else 3


if __name__ == "__main__":
    raise SystemExit(main())
