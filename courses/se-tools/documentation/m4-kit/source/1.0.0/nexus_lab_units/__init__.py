"""Convert a nonnegative reading in centimetres to millimetres."""

INPUT_UNIT = "cm"


def to_millimetres(reading):
    if type(reading) is not int or reading < 0:
        raise ValueError("Expected a nonnegative integer reading")
    return reading * 10
