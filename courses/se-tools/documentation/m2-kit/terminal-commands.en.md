# Terminal quick reference

Work in the training folder. Check the prompt and directory first. Run commands one at a time. Type the command without the `PS …>` prompt.

| Action | PowerShell | What to check |
| --- | --- | --- |
| Show the current directory | `Get-Location` | The path ends in the chosen training folder |
| List the contents | `Get-ChildItem -LiteralPath '.'` | The expected folders and files are present |
| Enter a folder with a space | `Set-Location -LiteralPath './My lab'` | `Get-Location` confirms the destination |
| Check a parameter | `Get-Help Get-ChildItem -Parameter LiteralPath` | The path is taken literally |
| Resolve a command name | `Get-Command dir` | In PowerShell, `dir` may be an alias |
| Copy a synthetic input | `Copy-Item -LiteralPath './request.json' -Destination './request-copy.json'` | A separate file exists in the same lab |
| Read JSON as one value | `Get-Content -LiteralPath './request.json' -Raw` | All of the synthetic record fields are visible |
| Find matching files | `Get-ChildItem -LiteralPath '.' -Filter '*.json'` | Only matching files in the chosen folder are listed |
| Check SHA-256 | `Get-FileHash -LiteralPath './packages/service-desk-1.1.2.zip' -Algorithm SHA256` | Compare all 64 characters of the digest |
| Read the native exit code | `$LASTEXITCODE` | Capture it immediately after the external process |
| Read an environment variable | `$env:NEXUS_M2_LAB` | It contains the path text for this training process |

If `Get-FileHash` is unavailable, an installed Python can hash the file as a stream.

```powershell
& $workspaceInterpreter -c "import hashlib, pathlib, sys; f=pathlib.Path(sys.argv[1]).open('rb'); print(hashlib.file_digest(f, 'sha256').hexdigest()); f.close()" './packages/service-desk-1.1.2.zip'
```

Expected SHA-256 of the teaching release:

```text
3cb8a9eff05833a11f3aa45d4ce93b942e6b11888ab614013c68dbd155513b84
```

In PowerShell, `1>` saves the result stream, `2>` saves diagnostics and `|` passes a result to the next step. Use fresh output files. CMD commands such as `cd` and `dir /b`, and Bash commands such as `pwd` and `ls`, belong to their respective shells. This kit's verified script route uses PowerShell 7.
