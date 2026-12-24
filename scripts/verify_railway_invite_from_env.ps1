# Machine Railway SHA check when env is configured (CI prep / agent runs).
# Reads:
#   RAILWAY_PUBLIC_BASE_URL  — HTTPS origin, no path (or use INVITE_BASE_URL)
#   INVITE_EXPECTED_SHA      — green main or nightly tip SHA to compare (7–40 hex)
#
# Example (PowerShell):
#   $env:RAILWAY_PUBLIC_BASE_URL = "https://your-app.up.railway.app"
#   $env:INVITE_EXPECTED_SHA = "9cb78c4949c0d4e47bd45360ffa2c7c51cd85e7a"
#   .\scripts\verify_railway_invite_from_env.ps1

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$baseUrl = if ($env:INVITE_BASE_URL) { $env:INVITE_BASE_URL } else { $env:RAILWAY_PUBLIC_BASE_URL }
$expected = $env:INVITE_EXPECTED_SHA

if (-not $baseUrl -or -not $expected) {
  Write-Host "SKIP: set RAILWAY_PUBLIC_BASE_URL (or INVITE_BASE_URL) and INVITE_EXPECTED_SHA to run verify."
  exit 0
}

$py = Join-Path $root ".venv\Scripts\python.exe"
if (-not (Test-Path $py)) {
  $py = "python"
}

& $py (Join-Path $root "tools\verify_railway_invite_sha.py") --base-url $baseUrl --expected $expected
exit $LASTEXITCODE