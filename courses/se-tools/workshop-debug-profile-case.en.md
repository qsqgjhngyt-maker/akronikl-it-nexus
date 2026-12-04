# Debug and measure a software project

The teaching report sends a request with the value `" READY "` to review even though it should count as ready. Locate the cause and fix your copy. Then measure how much work two implementations of the equipment summary perform.

1. Extract the starter into a separate directory. Record the input, expected result and observed branch. Run the tests and identify the failure.
2. Stop in `pdb` before normalization. Record the call stack, original text and return value that reached the caller. Separately reproduce the `ValueError` for quantity `several`.
3. Make a minimal fix and repeat the same test. Run the full suite and record the result. Retain the original extraction.
4. Measure both implementations on identical inputs. Change `summarize_once` to process records with a single pass. Preserve groups with zero ready items and the order of keys.
5. Rerun the same measurement into a new folder and compare the CSV and profiles. Record the medians, call counts and output equivalence. Explain timing noise and the limits of `tracemalloc`.
6. Complete the record and keep the raw measurements. Name one transfer case. Open the worked reference after your attempt.

**Criteria.** Confirm the cause of the wrong branch, make a small edit, pass the tests, establish equivalent output and record enough data to repeat the experiment. There is no preset speedup threshold.
