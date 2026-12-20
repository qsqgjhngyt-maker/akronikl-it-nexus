# Working with files and directories

**Outcome.** Find the exact training package, compare SHA-256 hashes of the original and its copy with the published value, extract the verified copy, and read its README.

**What you need.** PowerShell is open in `examples/nexus-service-desk` from the previous lesson. For the Python route, use the interpreter you verified in Module 1. [Getting started with the terminal](terminal-first-commands.en.md)

## Read the path before running a command

The relative path `./packages/service-desk-1.1.2.zip` starts in the working directory. An absolute path starts from the root of the drive, for example `C:\Nexus labs\m2\examples\nexus-service-desk\packages\service-desk-1.1.2.zip`. The `.` and `..` segments refer to the current and parent directories. Put the entire path in quotes when it includes a space. In PowerShell, `-LiteralPath` tells the command to use the address as written, even if the name includes pattern characters such as square brackets.

```powershell
Get-Location
Get-ChildItem -LiteralPath './packages' -File
Test-Path -LiteralPath './packages/service-desk-1.1.2.zip' -PathType Leaf
```

`-File` limits the list to files. `-PathType Leaf` checks whether the given path is a file. If the last line returns `False`, compare the working directory with the expected one and check the names in the list. Continue once it returns `True`. [PowerShell quoting](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_quoting_rules), [Listing files](https://learn.microsoft.com/powershell/module/microsoft.powershell.management/get-childitem)

```mermaid
flowchart TD
    accTitle: From source archive to README
    accDescr: The learner locates the file and trusted checksum, checks the original and its copy, stops on mismatch, and extracts the matching copy to a new directory.
    A["Locate the directory and exact ZIP"] --> B["Find SHA-256 in a trusted list"]
    B --> C["Copy to a separate folder"]
    C --> D{"Do both SHA-256 values match the list?"}
    D -->|Yes| E["Extract the copy to a new directory"]
    D -->|No| F["Stop and check the file"]
    E --> G["Find and read the README"]
```

## Find the required line and make a copy

First find the reference line in the checksum list from the trusted starter kit. The `$` prefix marks a variable. Assigning to `$sumList` keeps the path available for the next commands in this tab.

```powershell
$sumList = './packages/SHA256SUMS.txt'
Get-Content -LiteralPath $sumList
Select-String -LiteralPath $sumList -SimpleMatch 'service-desk-1.1.2.zip'
```

`Get-Content` shows the file contents. `Select-String` prints the lines containing the requested text. `-SimpleMatch` looks for dots and other characters literally. After the long string of characters, check for the exact name `service-desk-1.1.2.zip`. If several lines match, choose the exact name before comparing. [Reading files](https://learn.microsoft.com/powershell/module/microsoft.powershell.management/get-content), [Finding text](https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/select-string)

Prepare a separate directory for the copy. Run the commands in order in the same tab. If the existence check stops you, repeat the entire block with a fresh name for `$practiceDir`, for example `'./terminal evidence second'`.

```powershell
$practiceDir = './terminal evidence'
if (Test-Path -LiteralPath $practiceDir) {
    throw 'Choose a new practice directory.'
}
New-Item -ItemType Directory -Path $practiceDir
$sourceZip = './packages/service-desk-1.1.2.zip'
$copyZip = Join-Path $practiceDir 'service desk copy.zip'
Copy-Item -LiteralPath $sourceZip -Destination $copyZip
```

`Join-Path` combines the directory and filename. Quotes keep `'service desk copy.zip'` together. In `Copy-Item` the first path identifies the original ZIP, and `-Destination` gives the location and name of the copy. [Copying files](https://learn.microsoft.com/powershell/module/microsoft.powershell.management/copy-item)

## Compare the original and copied file checksums

SHA-256 computes 64 hexadecimal characters from the file bytes. Matching filenames tell you nothing about file contents. A match against the trusted list allows you to continue with the approved training package. A hash on its own does not authenticate the publisher.

**PowerShell where Get-FileHash is available.** `-Algorithm SHA256` selects the algorithm. `.Hash` pulls out the checksum text. [Get-FileHash](https://learn.microsoft.com/powershell/module/microsoft.powershell.utility/get-filehash)

```powershell
$sourceHash = (Get-FileHash -LiteralPath $sourceZip -Algorithm SHA256).Hash
$copyHash = (Get-FileHash -LiteralPath $copyZip -Algorithm SHA256).Hash
```

**Windows PowerShell 5.1 if Get-FileHash is unavailable.** Use `$workspaceInterpreter` with the full Python path you recorded in Module 1. If you opened a new tab, set the variable again using that path. Make sure `--version` reports Python before continuing. The short Python snippet reads the file bytes from the first path argument and prints the SHA-256 value. It is suitable for this small training ZIP. [Python hashlib](https://docs.python.org/3.12/library/hashlib.html)

```powershell
& $workspaceInterpreter --version
$hashFile = 'import hashlib, sys; from pathlib import Path; print(hashlib.sha256(Path(sys.argv[1]).read_bytes()).hexdigest())'
$sourceHash = & $workspaceInterpreter -c $hashFile $sourceZip
$copyHash = & $workspaceInterpreter -c $hashFile $copyZip
```

After either route, compare both results. The value below matches the 1.1.2 ZIP entry in the approved list. PowerShell ignores letter case in this comparison.

```powershell
$expectedHash = '3cb8a9eff05833a11f3aa45d4ce93b942e6b11888ab614013c68dbd155513b84'
$sourceHash
$copyHash
$sourceHash -eq $expectedHash
$copyHash -eq $expectedHash
```

Both comparisons should return `True`. If either returns `False` or a command reported an error, stop before extracting. Check the exact name and version, the download source, and the selected line. Repeat the comparison after correcting the problem.

## Extract the verified copy and read the instructions

First make sure the new directory is absent. The check should return `False`. If it exists, choose a different name such as `'unpacked package second'` and recheck the path.

```powershell
$extractDir = Join-Path $practiceDir 'unpacked package'
Test-Path -LiteralPath $extractDir
```

**PowerShell where Expand-Archive is available.** This line extracts the ZIP to the directory given by `-DestinationPath`. [Expand-Archive](https://learn.microsoft.com/powershell/module/microsoft.powershell.archive/expand-archive)

```powershell
Expand-Archive -LiteralPath $copyZip -DestinationPath $extractDir
```

**Windows PowerShell 5.1 if Expand-Archive is unavailable.** Use the same selected Python. Option `-l` lists the ZIP entries and `-e` extracts them. File Explorer also offers **Extract All…** for the practice ZIP. Give it the path stored in `$extractDir`, which you can print in the terminal. [Python zipfile commands](https://docs.python.org/3.12/library/zipfile.html#command-line-interface)

```powershell
& $workspaceInterpreter -m zipfile -l $copyZip
& $workspaceInterpreter -m zipfile -e $copyZip $extractDir
```

After taking one extraction route, look for the README and read its first eight lines. `-Filter` uses a name pattern. `-LiteralPath` still takes the directory path literally. `-Encoding UTF8` reads the original Russian text correctly.

```powershell
Get-ChildItem -LiteralPath $extractDir -Filter '*README*' -File
$readme = Join-Path $extractDir 'README.md'
Get-Content -LiteralPath $readme -Encoding UTF8 -TotalCount 8
```

The README is at the root of the verified archive and names version 1.1.2. Before running anything from the archive, identify which file gives the installation or launch instructions. Reading is enough for this lesson.

## Self-check

1. Why does a relative ZIP path work in one tab and return `False` in another?
2. What do the quotes in `'service desk copy.zip'` protect? What does `-LiteralPath` control?
3. Which part of the check uses `Select-String` and why use `-SimpleMatch`?
4. The original and the copy have the same SHA-256, but it differs from the trusted list. What should you do?
5. The destination already exists. How can you extract and confirm the README came from the new result?

<details>
<summary>Recall the theory</summary>

A relative path depends on the working directory. A separate folder preserves the original. A checksum comparison checks file bytes against the chosen trusted value.
</details>

<details>
<summary>Hint. Separate three checks</summary>

The path confirms that you found the file. The hash checks the file contents. Reading the README confirms that extraction to the new folder produced the intended kit.
</details>

<details>
<summary>Check your answers after trying</summary>

1. Shell tabs can have different working directories. Start with `Get-Location`.
2. Quotes pass the spaced name as one value. `-LiteralPath` controls how the command interprets that value.
3. It finds the exact version text. `-SimpleMatch` treats the dots in the version as literal dots.
4. Stop extraction, confirm the expected version, and consult the trusted source. Then repeat the check.
5. Pick a new destination, confirm it is absent, extract there, and read the README from that specific directory.
</details>

## Practice

### Locate the version and explain its path

In `nexus-service-desk` find the exact ZIP and its line in the trusted checksum list. Record the working directory, relative path, and package name. Explain in your own words why the version name alone is insufficient.

### Verify a copy in a directory containing spaces

Choose your own new practice directory name containing a space. Make one copy of the ZIP. Before computing the hashes, predict both comparisons. Repeat one comparison with the training value `'wrong-training-hash'` and explain why it returns `False`. Then confirm the correct comparison still returns `True`.

### Extract the copy and prove the result

Extract the copy to a new directory. Find the README and record its path and version line. Note which file should be read next. Confirm the original ZIP is still available and its hash matches the trusted list.

<details>
<summary>Hint 1. Use the exact filename</summary>

Choose the line ending in `service-desk-1.1.2.zip`. For a second attempt, change the practice folder name and leave the earlier files in place.
</details>

<details>
<summary>Hint 2. Decide before extracting</summary>

Record the value from the checksum list, the SHA-256 of the original, and the SHA-256 of the copy in the same log. Compare them before opening the archive.
</details>

<details>
<summary>Compare with an example after trying</summary>

A successful result includes two matches against the trusted hash and one failure when compared with the deliberately wrong value. The copy and the extracted README are in a separate folder. The original ZIP remains in place. The README identifies 1.1.2 and points to `INSTALL.md` for installation.
</details>

### Transfer

Given a different training ZIP and a separate trusted checksum list, write the same procedure using your own filenames. Show where you would stop if a file were missing, its hash differed, or the destination were already occupied. Record one successful and one unsuccessful check.
