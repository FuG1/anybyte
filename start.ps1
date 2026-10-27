param([switch]$SkipBuild, [int]$Port = 5080)
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
if (-not $SkipBuild) {
    Push-Location (Join-Path $root 'frontend')
    try {
        if (-not (Test-Path -LiteralPath 'node_modules')) { npm ci --no-audit --no-fund; if ($LASTEXITCODE) { throw 'npm ci failed' } }
        npm run build
        if ($LASTEXITCODE) { throw 'Frontend build failed' }
    } finally { Pop-Location }
}
Push-Location (Join-Path $root 'backend/Anybyte.Api')
try {
    $env:ASPNETCORE_ENVIRONMENT = 'Development'
    $env:App__Origin = "http://localhost:$Port"
    Write-Output "Anybyte: http://localhost:$Port — Ctrl+C to stop"
    dotnet run --urls "http://localhost:$Port"
} finally { Pop-Location }
