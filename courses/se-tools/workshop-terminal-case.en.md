# Automate the verification and launch of a software project

The workshop received a clean Service Desk 1.1.2 archive. A colleague must check it on Windows, start a teaching copy and share observations another person can reproduce.

1. Create a fresh folder with a space in its name and extract the kit. Show the current directory and the actual interpreter path.
2. Check the required files and SHA-256 of the embedded release. Prove that it is release 1.1.2. The expected SHA-256 begins with `3cb8a9eff058`. Compare the entire digest from the release record or reference sheet.
3. Install and activate the teaching release in a dedicated lab, register a synthetic request and retrieve it in a separate process. Record the status, exit code and SQLite digest.
4. Complete the `check-workspace.ps1` starter. The script checks the directory, Python, SQLite, archive and tests. A successful run outputs `passed` and exits 0.
5. Check a missing directory, a missing file, a changed ZIP and unsuccessful tests. Modify only designated training copies. After recovery, repeat the successful run and compare the database digest.

The previous module's passport helps record the environment. This lab needs the commands used, observed statuses, exit codes, the cause of each failure and evidence that the request survived. Exit 2 covers preparation and input failures. Exit 3 covers tests. Record the test process exit code separately. Use a fresh check to determine the recovered state.
