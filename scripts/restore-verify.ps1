param([Parameter(Mandatory=$true)][string]$Backup)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$path = (Resolve-Path -LiteralPath $Backup).Path
$scratch = 'restore_check_' + [Guid]::NewGuid().ToString('N').Substring(0,12)
$encoded = [Convert]::ToBase64String([IO.File]::ReadAllBytes($path))
docker compose exec -T database createdb -U propertysphere $scratch
if ($LASTEXITCODE) { throw 'Could not create scratch database' }
try {
  $encoded | docker compose exec -T -e "RESTORE_DATABASE=$scratch" database sh -ec 'set -o pipefail; tr -d "\r" | base64 -d | pg_restore --exit-on-error -U propertysphere -d "$RESTORE_DATABASE"'
  if ($LASTEXITCODE) { throw 'Restore failed' }
  docker compose exec -T database psql -U propertysphere -d $scratch -v ON_ERROR_STOP=1 -c 'SELECT (SELECT count(*) FROM properties) AS properties, (SELECT count(*) FROM leases) AS leases, (SELECT count(*) FROM schema_migrations) AS migrations;'
  if ($LASTEXITCODE) { throw 'Restore validation query failed' }
  Write-Output 'Restore verified in a disposable, uniquely named database.'
} finally {
  docker compose exec -T database dropdb -U propertysphere $scratch
  if ($LASTEXITCODE) { throw "Scratch database cleanup failed: $scratch" }
}
