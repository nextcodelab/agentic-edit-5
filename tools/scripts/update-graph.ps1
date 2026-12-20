$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '../..')
try {
    graphify update .
    exit $LASTEXITCODE
} finally { Pop-Location }
