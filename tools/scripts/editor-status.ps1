$ErrorActionPreference = 'Stop'
$cli = Join-Path $PSScriptRoot '../editor.mjs'
node $cli status
exit $LASTEXITCODE
