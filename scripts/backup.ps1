param([string]$Destination = '')
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
if (!$Destination) {
  New-Item -ItemType Directory -Force reports/backups | Out-Null
  $Destination = Join-Path (Resolve-Path reports/backups) ('propertysphere-' + (Get-Date -Format yyyyMMdd-HHmmss) + '.dump')
}
$encoded = docker compose exec -T database sh -ec 'set -o pipefail; pg_dump -U propertysphere -Fc propertysphere | base64'
if ($LASTEXITCODE -or !$encoded) { throw 'PostgreSQL backup failed' }
$filePath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Destination)
if (Test-Path -LiteralPath $filePath) { throw 'Choose a new backup filename' }
[IO.File]::WriteAllBytes($filePath, [Convert]::FromBase64String(($encoded -join '')))
$hash = Get-FileHash -LiteralPath $filePath -Algorithm SHA256
Write-Output ('Backup {0}, SHA256 {1}' -f $filePath, $hash.Hash)
