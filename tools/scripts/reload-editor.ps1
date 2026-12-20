param([switch]$Build)
$ErrorActionPreference = 'Stop'
$project = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$exe = Join-Path $project 'node_modules\electron\dist\electron.exe'
if (!(Test-Path -LiteralPath $exe)) { throw 'Electron is missing. Run npm install first.' }
if ($Build) {
    Push-Location $project
    try {
        npm run build
        if ($LASTEXITCODE) { throw 'Build failed.' }
    } finally { Pop-Location }
}
$instances = @(Get-Process electron -ErrorAction SilentlyContinue | Where-Object Path -eq $exe)
if ($instances.Count) {
    foreach ($instance in $instances) {
        if ($instance.MainWindowHandle -ne 0) { [void]$instance.CloseMainWindow() }
    }
    $instances | Wait-Process -Timeout 20 -ErrorAction Stop
}
Start-Process -FilePath $exe -ArgumentList '.' -WorkingDirectory $project
