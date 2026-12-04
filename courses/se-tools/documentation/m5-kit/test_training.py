"""Student regression checks for the defect and the performance experiment."""

import unittest

from debug_report import make_summary
from equipment_summary import summarize_once, summarize_scan


class DebugReportTest(unittest.TestCase):
    def test_spaces_and_case_are_normalized(self):
        self.assertEqual(make_summary(" READY "), {"branch": "ready", "ready": 3, "total": 3})

    def test_explicit_review_branch(self):
        self.assertEqual(make_summary("pending", "5"), {"branch": "review", "ready": 0, "total": 5})

    def test_negative_quantity_reports_error(self):
        with self.assertRaisesRegex(ValueError, "non-negative"):
            make_summary("ready", "-1")

    def test_non_numeric_quantity_reports_error(self):
        with self.assertRaises(ValueError):
            make_summary("ready", "several")


class EquipmentSummaryTest(unittest.TestCase):
    def test_empty_input(self):
        for summarize in (summarize_scan, summarize_once):
            self.assertEqual(summarize([]), {})

    def test_zero_counts_and_input_order(self):
        records = [("B", False), ("A", True), ("A", False), ("A", True)]
        expected = {"A": 2, "B": 0}
        for summarize in (summarize_scan, summarize_once):
            self.assertEqual(list(summarize(records).items()), list(expected.items()))
            self.assertEqual(summarize(list(reversed(records))), expected)


if __name__ == "__main__":
    unittest.main()
