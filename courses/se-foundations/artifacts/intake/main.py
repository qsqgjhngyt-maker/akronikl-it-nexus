"""Validate a synthetic workshop request at the intake boundary."""

import json
import sys

REQUIRED_FIELDS = ("reporter", "equipment_code", "description")


def review_request(request):
    """Return the review result without saving or echoing any field value."""
    if not isinstance(request, dict):
        return {"status": "invalid", "errors": [{"field": "input", "reason": "expected_object"}]}

    errors = []
    for field in REQUIRED_FIELDS:
        value = request.get(field)
        if not isinstance(value, str) or not value.strip():
            errors.append({"field": field, "reason": "required_text"})

    if request.keys() - set(REQUIRED_FIELDS):
        errors.append({"field": "input", "reason": "unexpected_field"})

    if errors:
        return {"status": "invalid", "errors": errors}
    return {"status": "ready_to_save"}


def main():
    try:
        request = json.load(sys.stdin)
    except (json.JSONDecodeError, UnicodeDecodeError):
        result = {"status": "invalid", "errors": [{"field": "input", "reason": "invalid_json"}]}
    else:
        result = review_request(request)

    print(json.dumps(result, separators=(",", ":")))
    return 0 if result["status"] == "ready_to_save" else 2


if __name__ == "__main__":
    sys.exit(main())
