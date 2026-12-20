import unittest


class ControlledTeachingFailure(unittest.TestCase):
    def test_different_expected_and_observed_counts(self):
        self.assertEqual(1, 2, "Controlled M2 fixture: comparison must fail.")
