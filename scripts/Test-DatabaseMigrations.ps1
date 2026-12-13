[CmdletBinding()]
param(
    [string]$PostgresBin = 'C:\Program Files\PostgreSQL\17\bin',
    [string]$NuGetSource
)

$ErrorActionPreference = 'Stop'
$dotnet = (Get-Command dotnet.exe -CommandType Application).Source
$initdb = Join-Path $PostgresBin 'initdb.exe'
$pgCtl = Join-Path $PostgresBin 'pg_ctl.exe'
$psql = Join-Path $PostgresBin 'psql.exe'
foreach ($program in @($initdb, $pgCtl, $psql)) {
    if (-not (Test-Path -LiteralPath $program -PathType Leaf)) {
        throw "PostgreSQL executable not found: $program. Set -PostgresBin to the PostgreSQL 17 bin directory."
    }
}

$stand = Join-Path ([IO.Path]::GetTempPath()) ('Anybyte-Migrations-' + [Guid]::NewGuid().ToString('N'))
$data = Join-Path $stand 'postgres'
$passwordFile = Join-Path $stand 'fixture-password.txt'
$testProject = Join-Path (Split-Path -Parent $PSScriptRoot) 'tests/Anybyte.GitHub.Tests/Anybyte.GitHub.Tests.csproj'
New-Item -ItemType Directory -Path $stand | Out-Null
Write-Host "Logs and fixture data: $stand"

function Invoke-LoggedCommand {
    param([string]$Executable, [string[]]$Arguments, [string]$LogName)

    $ErrorActionPreference = 'Continue'
    $PSNativeCommandUseErrorActionPreference = $false
    & $Executable @Arguments 2>&1 | Tee-Object -FilePath (Join-Path $stand $LogName)
    $code = $LASTEXITCODE
    "EXIT=$code" | Tee-Object -FilePath (Join-Path $stand $LogName) -Append
    if ($code -ne 0) { throw "Command failed with exit code $code. See $LogName in $stand." }
}

$previousPassword = [Environment]::GetEnvironmentVariable('PGPASSWORD', 'Process')
$clusterStarted = $false
try {
    Invoke-LoggedCommand $dotnet @('--info') '01-dotnet.log'
    $restore = @('restore', $testProject)
    if ($NuGetSource) { $restore += @('--source', $NuGetSource) }
    Invoke-LoggedCommand $dotnet $restore '02-restore.log'
    Invoke-LoggedCommand $dotnet @('build', $testProject, '--no-restore') '03-build.log'
    $run = @('run', '--project', $testProject, '--no-build', '--no-restore', '--')
    Invoke-LoggedCommand $dotnet ($run + '--migrations-only') '04-sqlite-migrations.log'

    $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 55439)
    try { $listener.Start() }
    catch { throw 'Port 55439 is already in use. Stop the previous test cluster before retrying.' }
    finally { $listener.Stop() }

    $fixturePassword = [Guid]::NewGuid().ToString('N')
    [IO.File]::WriteAllText($passwordFile, $fixturePassword)
    Invoke-LoggedCommand $initdb @('-D', $data, '-U', 'fixture', '-A', 'scram-sha-256',
        '--encoding=UTF8', '--no-locale', "--pwfile=$passwordFile") '05-initdb.log'
    [IO.File]::Delete($passwordFile)
    [Environment]::SetEnvironmentVariable('PGPASSWORD', $fixturePassword, 'Process')
    $startLog = Join-Path $stand '06-postgres-start.log'
    $startErrors = Join-Path $stand '06-postgres-start-errors.log'
    $serverLog = Join-Path $stand 'postgres-server.log'
    # Wait for pg_ctl itself. The server may retain handles inherited from a PowerShell pipeline.
    $start = Start-Process -FilePath $pgCtl -ArgumentList "-D `"$data`" -l `"$serverLog`" -o `"-p 55439 -h 127.0.0.1`" -w start" `
        -WindowStyle Hidden -PassThru -RedirectStandardOutput $startLog -RedirectStandardError $startErrors
    try {
        $start.WaitForExit()
        $code = $start.ExitCode
    } finally {
        $start.Dispose()
    }
    Add-Content -LiteralPath $startLog -Value "EXIT=$code"
    if ($code -ne 0) { throw "pg_ctl start failed with exit code $code. See $startErrors and $serverLog." }
    $clusterStarted = $true
    Invoke-LoggedCommand $psql @('-X', '-w', '-d',
        'host=127.0.0.1 port=55439 dbname=postgres user=fixture connect_timeout=5 sslmode=disable gssencmode=disable',
        '-v', 'ON_ERROR_STOP=1', '-c', 'SELECT version(), current_setting(''data_directory'');') '07-postgres-version.log'
    Invoke-LoggedCommand $dotnet ($run + @('--migrations-only', '--postgres-test')) '08-postgres-migrations.log'
    Invoke-LoggedCommand $dotnet ($run + '--postgres-test') '09-postgres-integration.log'
}
finally {
    [Environment]::SetEnvironmentVariable('PGPASSWORD', $previousPassword, 'Process')
    [IO.File]::Delete($passwordFile)
    if ($clusterStarted) {
        Invoke-LoggedCommand $pgCtl @('-D', $data, '-m', 'fast', '-w', 'stop') '10-postgres-stop.log'
    }
    Write-Host "Logs and fixture data: $stand"
}
