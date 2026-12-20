# Prepare an isolated and reproducible software project environment

Two projects receive `250`. Project A treats it as centimetres. Project B treats it as millimetres. Read their requirements and prepare each environment. The work is complete when a colleague can restore both environments from your record and the supplied files.

1. Record the Python requirement, each interpreter, and the `wheelhouse` directory. Inspect the project files and verify the expected SHA-256 values.
2. Run A in a clean environment and explain the result. Install the required versions from the local folder. Check each installed version, import path, input unit, result and exit status.
3. Run a negative check for environment selection, compatibility and integrity. Test conflicting requirements in a separate trial environment. Use a copy of the teaching wheel for the integrity test. Record the pip result and inspect the resulting environment.
4. Restore the working environment from the requirements and rerun both checks. Show that the other project still runs. In a separate environment with zero external packages, look up a Service Desk request and check the provider response.
5. Complete the dependency record. Include versions, teaching package provenance and licence, SHA-256 checks, test conditions, and the Python version requirement.

**Hints in order.** Inspect `sys.executable`. Then compare the declarations in both `requirements.txt` files. After a failure, observe the environment before changing any file. Open the worked record after your own attempt.

**Transfer.** Choose another small project. Describe its source of requirements, a recovery procedure and one observable check. Mark the steps you actually ran.
