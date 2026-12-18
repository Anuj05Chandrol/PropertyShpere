param([switch]$InstallBrowser,[switch]$CreateCertificate)
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
New-Item -ItemType Directory -Force .cache,.tools,reports | Out-Null
$env:TEMP = (Resolve-Path .cache).Path
$env:TMP = $env:TEMP
$env:NEXT_TELEMETRY_DISABLED = '1'
if (!(Test-Path .env)) {
  node -e "const fs=require('node:fs');const c=require('node:crypto');const databasePassword=c.randomBytes(24).toString('hex');const t=fs.readFileSync('.env.example','utf8').replaceAll('local-only-password',databasePassword).replace(/replace-with-(?:a|a-different)-random-secret-at-least-32-characters/g,()=>c.randomBytes(32).toString('hex'));fs.writeFileSync('.env',t,{flag:'wx'});"
  if ($LASTEXITCODE) { throw 'Local configuration creation failed' }
}
npm.cmd ci --cache .cache/npm --no-audit
if ($LASTEXITCODE) { throw 'npm dependency installation failed' }
if (!(Test-Path .venv/Scripts/python.exe)) {
  python -m venv .venv
  if ($LASTEXITCODE) { throw 'Virtual environment creation failed' }
}
& .venv/Scripts/python -m pip install --cache-dir .cache/pip -r python-service/requirements.txt
if ($LASTEXITCODE) { throw 'Python dependency installation failed' }
if ($InstallBrowser) {
  $env:PLAYWRIGHT_BROWSERS_PATH = Join-Path (Get-Location) '.tools/playwright'
  & node_modules/.bin/playwright.cmd install chromium
  if ($LASTEXITCODE) { throw 'Playwright Chromium installation failed' }
}
if ($CreateCertificate -and (!(Test-Path .tools/certs/local.crt) -or !(Test-Path .tools/certs/local.key))) {
  & .venv/Scripts/python -m pip install --cache-dir .cache/pip cryptography
  if ($LASTEXITCODE) { throw 'Local certificate dependency installation failed' }
  & .venv/Scripts/python scripts/local-certificate.py
  if ($LASTEXITCODE) { throw 'Local certificate generation failed' }
}
