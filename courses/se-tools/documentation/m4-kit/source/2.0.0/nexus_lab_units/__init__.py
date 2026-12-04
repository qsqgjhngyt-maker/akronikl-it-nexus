"""Read a nonnegative measurement already expressed in millimetres."""

INPUT_UNIT = "mm"


def to_millimetres(reading):
    if type(reading) is not int or reading < 0:
        raise ValueError("Expected a nonnegative integer reading")
    return reading
