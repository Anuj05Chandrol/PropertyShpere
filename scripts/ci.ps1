param([switch]$SkipBuild,[switch]$Integration,[switch]$Browser,[switch]$Audit)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
New-Item -ItemType Directory -Force reports,.cache | Out-Null
function Invoke-Check([string]$Name,[scriptblock]$Check) {
  $global:LASTEXITCODE = 0
  & $Check *> "reports/$Name.log"
  $code = $LASTEXITCODE
  Get-Content "reports/$Name.log"
  if ($code) { throw "$Name failed with exit code $code" }
}
$env:NEXT_TELEMETRY_DISABLED = '1'
$env:PYTHONDONTWRITEBYTECODE = '1'
$env:COVERAGE_FILE = Join-Path (Resolve-Path .cache) 'python-coverage'
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path (Get-Location) '.tools/playwright'
Invoke-Check lint { npm.cmd run lint }
Invoke-Check formatting { npm.cmd run format:check }
Invoke-Check typecheck { npm.cmd run typecheck }
Invoke-Check frontend-typecheck { & node_modules/.bin/tsc.cmd -p frontend/tsconfig.json --noEmit }
Invoke-Check node-and-react-tests { npm.cmd run test:coverage }
Invoke-Check python-tests {
  Push-Location python-service
  try { & ../.venv/Scripts/python -m pytest -p no:cacheprovider --cov=app --cov-report=term --cov-report=xml:../reports/python-coverage.xml --junitxml=../reports/python-tests.xml }
  finally { Pop-Location }
}
Invoke-Check api-contract { node scripts/generate-api.ts }
if (!$SkipBuild) {
  Invoke-Check build { npm.cmd run build }
  Invoke-Check compose-config { docker compose config --quiet }
  Invoke-Check production-like-config { docker compose -f compose.yaml -f compose.production-local.yaml config --quiet }
  Invoke-Check docker-build { docker compose build }
}
if ($Audit) { Invoke-Check npm-audit { npm.cmd audit --cache .cache/npm --audit-level=high } }
if ($Integration) { Invoke-Check integration-tests { npm.cmd run test:db } }
if ($Browser) { Invoke-Check browser-tests { npm.cmd run test:e2e } }
