# Worked record for comparison after your attempt

The observed environment used Windows, CPython 3.12.16 and pip 26.2.2. Each project used its own interpreter and `Lib/site-packages`. A second run using CPython 3.14.3 gave the same results.

| Project | nexus-lab-units version | Input | Observation |
| --- | --- | --- | --- |
| A | 1.0.0 | 250 cm | 2500 mm, `ready`, exit 0 |
| B | 2.0.0 | 250 mm | 250 mm, `ready`, exit 0 |

The import name is `nexus_lab_units`. Both wheels were built from MIT-licensed teaching sources with zero external dependencies. Rebuilding twice produced the same bytes. The full SHA-256 of each artifact is in `wheelhouse/SHA256SUMS.txt`.

The clean environment reported `missing_dependency`, exit 2. Running A under B reported `wrong_environment`, exit 3. Installing both versions in a trial environment returned `ResolutionImpossible`. Pip rejected the changed wheel copy on its SHA-256 check. A reinstall from the matching requirements restored `ready`. A separate process retrieved Service Desk request `R-101`. The provider payload contained one field, `requestNumber`. The SQLite hash remained identical before and after readback.

A checksum establishes consistency against the selected artifact. Review the source, permission to use it, and compatibility separately.
