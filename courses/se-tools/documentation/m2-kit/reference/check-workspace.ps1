[CmdletBinding()]
param(
    [string]$ProjectRoot = './examples/nexus-service-desk',
    [string]$Python = 'python'
)

$report = [ordered]@{
    status = 'failed'
    stage = 'project'
    pythonVersion = $null
    sqliteVersion = $null
    packageSha256 = $null
    testExitCode = $null
    issues = @()
    testOutput = @()
}

function Complete-Check {
    param([int]$Code, [string]$Issue)

    if ($Issue) {
        $report.issues = @($Issue)
    }
    $report | ConvertTo-Json -Depth 4
    exit $Code
}

function Invoke-TrainingPython {
    param([string]$Executable, [string[]]$PythonArguments)

    $ErrorActionPreference = 'Continue'
    $lines = @(& $Executable @PythonArguments 2>&1)
    $code = $LASTEXITCODE
    [pscustomobject]@{
        Code = $code
        Lines = @($lines | ForEach-Object { [string]$_ })
    }
}

function Get-ArchiveSha256 {
    param([string]$Path)

    $hasher = [System.Security.Cryptography.SHA256]::Create()
    try {
        $stream = [System.IO.File]::OpenRead($Path)
        try {
            $digest = $hasher.ComputeHash($stream)
            [System.BitConverter]::ToString($digest).Replace('-', '').ToLowerInvariant()
        } finally {
            $stream.Dispose()
        }
    } finally {
        $hasher.Dispose()
    }
}

$project = Get-Item -LiteralPath $ProjectRoot -ErrorAction SilentlyContinue
if ($project -isnot [System.IO.DirectoryInfo]) {
    Complete-Check 2 'project_directory_not_found'
}

$report.stage = 'files'
$packageName = 'packages/service-desk-1.1.2.zip'
$requiredFiles = @($packageName, 'release_lab.py', 'checks/test_release_lab.py', 'source/service_desk/__main__.py')
foreach ($relative in $requiredFiles) {
    if (-not (Test-Path -LiteralPath (Join-Path $project.FullName $relative) -PathType Leaf)) {
        Complete-Check 2 ('required_file_not_found: ' + $relative)
    }
}

$report.stage = 'python'
$command = Get-Command -Name $Python -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $command) {
    Complete-Check 2 'python_not_found'
}

$probeSource = 'import json, sqlite3, sys; print(json.dumps(dict(pythonVersion=sys.version.split()[0], sqliteVersion=sqlite3.sqlite_version, supported=sys.version_info >= (3, 12) and sqlite3.sqlite_version_info >= (3, 37))))'
try {
    $probe = Invoke-TrainingPython -Executable $command.Path -PythonArguments @('-B', '-c', $probeSource)
    if ($probe.Code -ne 0 -or $probe.Lines.Count -ne 1) {
        Complete-Check 2 'python_probe_failed'
    }
    $versions = $probe.Lines[0] | ConvertFrom-Json -ErrorAction Stop
} catch {
    Complete-Check 2 'python_probe_failed'
}
$report.pythonVersion = $versions.pythonVersion
$report.sqliteVersion = $versions.sqliteVersion
if ($versions.supported -ne $true) {
    Complete-Check 2 'python_or_sqlite_version_unsupported'
}

$report.stage = 'integrity'
$package = Join-Path $project.FullName $packageName
$expectedSha256 = '3cb8a9eff05833a11f3aa45d4ce93b942e6b11888ab614013c68dbd155513b84'
try {
    $report.packageSha256 = Get-ArchiveSha256 -Path $package
} catch {
    Complete-Check 2 'package_hash_unavailable'
}
if ($report.packageSha256 -ne $expectedSha256) {
    Complete-Check 2 'package_sha256_mismatch'
}

$report.stage = 'tests'
Push-Location -LiteralPath $project.FullName -ErrorAction Stop
try {
    $tests = Invoke-TrainingPython -Executable $command.Path -PythonArguments @('-B', '-m', 'unittest', 'discover', '-s', 'checks', '-q')
    $report.testExitCode = $tests.Code
    $report.testOutput = $tests.Lines
} catch {
    Complete-Check 3 'tests_could_not_run'
} finally {
    Pop-Location
}
if ($report.testExitCode -ne 0) {
    Complete-Check 3 'tests_failed'
}
# unittest can exit 0 after discovering zero tests.
if (($report.testOutput -join ' ') -notmatch '\bRan [1-9][0-9]* tests?\b') {
    Complete-Check 3 'no_tests_discovered'
}

$report.status = 'passed'
$report.stage = 'complete'
Complete-Check 0
