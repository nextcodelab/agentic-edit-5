param([switch]$UpdateGraph)
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '../..')
try {
    npm run build
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
    npm test
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
    if ($UpdateGraph) {
        & "$PSScriptRoot/update-graph.ps1"
        exit $LASTEXITCODE
    }
} finally { Pop-Location }
