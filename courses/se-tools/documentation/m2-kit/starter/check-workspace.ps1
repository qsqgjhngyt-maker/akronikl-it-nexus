[CmdletBinding()]
param(
    [string]$ProjectRoot = './examples/nexus-service-desk',
    [string]$Python = 'python'
)

$report = [ordered]@{
    status = 'todo'
    stage = 'project'
    pythonVersion = $null
    sqliteVersion = $null
    packageSha256 = $null
    testExitCode = $null
    issues = @('implement_the_workspace_checks')
    testOutput = @()
}

# 1. Resolve the teaching directory and check the required files.
# 2. Launch the selected Python and read the Python and SQLite versions.
# 3. Compare the ZIP against the expected SHA-256 from the lab brief.
# 4. Run the tests in the project directory and restore the original location.
# 5. Publish the result. Return 0 for success, 2 for input/setup, 3 for tests.

$report | ConvertTo-Json -Depth 4
exit 2
