# Packages and dependency management

**Outcome.** Distinguish source code, an installable artifact, dependency declarations, and a pinned requirements set. Verify the SHA-256 of a local wheel, install the selected version in a fresh environment, and confirm it by running the project.

**What you need.** PowerShell in the Module 4 kit root and the verified Python path in `$workspaceInterpreter`. The folder should contain `project-a`, `project-b`, `source`, and `wheelhouse`. The previous lesson covered checking the folder and creating a virtual environment.

## Trace the origin of an import

Project A imports `nexus_lab_units`. Its requirements file names the distribution `nexus-lab-units`. A **distribution** is a deliverable containing source or installation-ready files and version metadata. Installation tools use one name and Python's `import` uses the other. An import name alone is insufficient evidence for choosing an artifact.

A dependency is **direct** when the project declares it itself. A **transitive** dependency is required by a dependency of the project. In our kit, A directly requires `nexus-lab-units` 1.0.0. This distribution has no third-party dependencies. The diagram also shows how a transitive branch could arise in a hypothetical project. These hypothetical names are illustrations.

```mermaid
flowchart TD
    accTitle: Direct and transitive dependencies
    accDescr: Project A directly requires the teaching distribution, which has no further dependencies. In a separate hypothetical example, a project directly requires a report builder. Its markup dependency is transitive for the project.
    A["Teaching project A"] --> U["Direct: nexus-lab-units"]
    T["Example project"] --> G["Direct: report builder"]
    G --> F["Transitive for the project: markup"]
```

A range such as `>=1.0,<2.0` describes several versions allowed by the metadata. An exact specifier such as `==1.0.0` selects a version. Application compatibility is established by running the program. In a real project, check constraints across all branches of the dependency graph. [Version specifiers](https://packaging.python.org/en/latest/specifications/version-specifiers/)

## Read the declaration, requirements, and environment snapshot

Open the package declaration and the requirements files for both projects. Under `[project]`, find `name`, `version`, `requires-python`, `license`, and `dependencies`. Compare the version and `--hash=sha256:...` in the two requirements files.

```powershell
Get-Content -LiteralPath './source/1.0.0/pyproject.toml'
Get-Content -LiteralPath './project-a/requirements.txt'
Get-Content -LiteralPath './project-b/requirements.txt'
```

| Where to look | What it means | What to check separately |
| --- | --- | --- |
| `source/1.0.0/pyproject.toml` | Release metadata. `dependencies = []` declares no external dependencies for this package | Supported Python version and origin of the sources |
| `project-a/requirements.txt` | Input to pip. Here it contains exact version 1.0.0 and the SHA-256 of the permitted artifact | A compatible environment and availability of the wheel |
| A locked dependency set | Records selected versions, permitted artifacts, and applicable environments. `pylock.toml` is one such format | Transitive relationships and the target platform are represented |
| `python -m pip freeze` | A snapshot of distributions installed in the current environment | Which ones the project needs and which artifacts supplied them |

The filename `requirements.txt` alone does not guarantee locking. In this exercise it pins one dependency for the chosen route. The version and hash are known, and there are no transitive dependencies. A more complex project needs more than `pip freeze`. The listing describes the environment as installed. Original constraints, hashes, and target platforms come from other records. [Pip requirements format](https://pip.pypa.io/en/stable/reference/requirements-file-format/), [pyproject.toml specification](https://packaging.python.org/en/latest/specifications/pyproject-toml/), [pylock.toml](https://packaging.python.org/en/latest/specifications/pylock-toml/), [pip freeze](https://pip.pypa.io/en/stable/cli/pip_freeze/)

## Distinguish a built wheel from a source distribution

A **wheel** is an installation-ready Python format with the `.whl` extension. The name `nexus_lab_units-1.0.0-py3-none-any.whl` contains a version and compatibility tags. This package is written in Python. The tags `py3-none-any` indicate Python 3, no specific ABI requirement, and no platform restriction expressed by the tag. The metadata also requires Python 3.12 or newer. The tags alone do not express that minimum.

A **source distribution** (sdist) is a standard source archive for building a package. When installing an sdist, current pip typically builds a wheel first and may need additional build tools. `source/1.0.0` holds the source project. The supplied files in `wheelhouse` are already built. The offline exercise uses a ready wheel. `build_wheels.py` in the kit can rebuild the teaching sources. [Python package formats](https://packaging.python.org/en/latest/discussions/package-formats/), [Wheel specification](https://packaging.python.org/en/latest/specifications/binary-distribution-format/)

```mermaid
flowchart TD
    accTitle: From a requirement to a verified import
    accDescr: The requirements select a version and SHA-256. The installer selects a compatible wheel from the local directory, checks the hash, and installs it into the selected environment. A separate run checks the imported version and path.
    R["requirements.txt: version and SHA-256"] --> C["Select a compatible wheel"]
    W["Local wheelhouse directory"] --> C
    C --> H["Check SHA-256"]
    H --> V["Install into the chosen environment"]
    V --> S["Run: import version and path"]
```

## Verify the artifact and install it locally

Read the expected checksums and calculate the hashes of both wheels. Compare the full matching line. Uppercase and lowercase hexadecimal letters represent the same values. Obtain the expected checksum from the trusted kit. A checksum received alongside a file from an unknown source is insufficient evidence of origin.

```powershell
Get-Content -LiteralPath './wheelhouse/SHA256SUMS.txt'
Get-FileHash -LiteralPath './wheelhouse/nexus_lab_units-1.0.0-py3-none-any.whl' -Algorithm SHA256
Get-FileHash -LiteralPath './wheelhouse/nexus_lab_units-2.0.0-py3-none-any.whl' -Algorithm SHA256
```

Create a new environment for this check. Choose a different folder if the name has been used and update both paths. First verify that the interpreter starts from the expected path and the teaching application reports `missing_dependency` with exit code 2.

```powershell
& $workspaceInterpreter -m venv './.venv-package-check'
$LASTEXITCODE
$packagePython = (Resolve-Path -LiteralPath './.venv-package-check/Scripts/python.exe').Path
& $packagePython -B -c 'import sys; print(sys.executable); print(sys.prefix != sys.base_prefix)'
& $packagePython -B './project-a/app.py'
$LASTEXITCODE
```

The command runs pip with the selected Python. `--require-virtualenv` requires a virtual environment. `--no-index` excludes package indexes and `--find-links` passes in the local folder. `--require-hashes` requires declared hashes. `--isolated` ignores pip environment variables and user configuration. `--disable-pip-version-check` turns off pip's update check. The kit already contains the files needed for the installation. [Pip options](https://pip.pypa.io/en/stable/cli/pip/), [Local packages](https://pip.pypa.io/en/stable/cli/pip_install/#install-from-local-packages), [Pip hash checking](https://pip.pypa.io/en/stable/topics/secure-installs/)

```powershell
& $packagePython -m pip --isolated --disable-pip-version-check --require-virtualenv install --no-index --find-links './wheelhouse' --require-hashes -r './project-a/requirements.txt'
$LASTEXITCODE
```

If pip rejects the install, record the exact reason. If there is no candidate, check the folder, required version, and wheel compatibility with Python. If SHA-256 fails, stop and verify the expected checksum against the original teaching kit. Keep hash checking enabled.

After installation, take a package snapshot. `pip check` verifies dependency consistency among installed packages. Check the distribution version, import path, and correct application behavior with separate commands. [pip check](https://pip.pypa.io/en/stable/cli/pip_check/)

```powershell
& $packagePython -m pip freeze
& $packagePython -m pip check
$LASTEXITCODE
& $packagePython -B -c 'import nexus_lab_units; from importlib.metadata import version; print(version("nexus-lab-units")); print(nexus_lab_units.__file__)'
& $packagePython -B './project-a/app.py'
$LASTEXITCODE
```

A successful run uses 1.0.0 from `.venv-package-check` and reports `ready`, `cm`, `2500`, and code 0. The app and `pip freeze` answer different questions. The app shows observed behavior and the listing describes the installed version. For the teaching sources, inspect the MIT terms in `LICENSE` and the release metadata. For outside packages, verify origin and usage terms separately.

## Self-check

1. Why does `requirements.txt` use `nexus-lab-units` where the code uses `nexus_lab_units`?
2. Which arrow in the hypothetical graph leads to a transitive dependency for the project?
3. How can you tell that a `py3-none-any` wheel requires Python 3.12 or newer?
4. Which two options specify a local folder without searching indexes? Which option requires hashes?
5. Why do `pip freeze` and a successful `pip check` fail to establish that the program reports `2500`?

<details>
<summary>Recall the theory</summary>

A declaration states requirements. A lock records selected versions and permitted artifacts. The installer result, the import path, and the application result are separate observations.
</details>

<details>
<summary>Hint. Find evidence for each property</summary>

Read the distribution name in the requirements, the import name in the code, and the minimum Python version in the metadata. The conversion result calls for an application run.
</details>

<details>
<summary>Check your answers after trying</summary>

1. The installer uses the distribution name. Python imports the module under the name used in the code.
2. The arrow from report builder to markup. The project receives it through its direct dependency.
3. Read `requires-python` in `pyproject.toml` or `Requires-Python` in the built wheel metadata.
4. `--no-index` and `--find-links './wheelhouse'`. `--require-hashes` checks permitted artifacts against the declared hashes.
5. The listing shows what was installed and the check shows whether declared dependencies are consistent. Run A with its correct dependency to confirm conversion behavior.
</details>

## Practice

### Make a record for one package

Record the provider of the teaching sources, license, import and distribution names, supported Python version, and any transitive dependencies. Compare project A's requirements with B's. Match both expected checksums to the corresponding artifacts and compare measured values.

### Check the installation route

Record the current directory and which Python runs each command. Before installation, obtain `missing_dependency` and code 2. Install A's dependencies from the local files and record pip's exit code. Then check the installed version and import path.

### Compare application behavior with the pinned set

Predict A's status, unit, version, and result. Run the app, compare with your prediction, and fill separate rows for checksum, installation, import, and behavior. Explain how you would restore the environment from the same verified files.

<details>
<summary>Hint 1. Match the version, artifact, and environment</summary>

Start with one `requirements.txt` line. Find the required wheel and compare its full SHA-256. Then read `sys.executable` to connect the install to the chosen folder.
</details>

<details>
<summary>Hint 2. Keep pip output separate from application output</summary>

After `pip check`, open `project-a/app.py` and inspect its expected version. Running the application should show the actual version, input unit, and number of millimetres.
</details>

<details>
<summary>Compare with an example after trying</summary>

In a verified fresh environment, A first reports `missing_dependency` and code 2. Installing 1.0.0 from the local folder exits with 0. The distribution appears in `pip freeze`, and its module is imported from within the environment. A reports `ready`, `cm`, `2500`, and code 0. Restoring this on another computer requires compatible Python and the same verified input files.
</details>

### Transfer

Choose a small project with a dependency declaration. Draw a direct relationship and a transitive relationship if one is actually declared. Record the version constraints, artifact origin, and how to confirm the import. Identify a separate observation that would prove the program works. If you only have an installed-package listing, record what remains unknown and ask for the original requirements.
