# Import deploy secrets into a Fly app from a local env file (never prints values).
# Usage (after `flyctl auth login`):
#   .\scripts\fly_import_secrets.ps1
#   .\scripts\fly_import_secrets.ps1 -EnvFile .env.docker -App doupedraka
param(
  [string]$App = "doupedraka",
  [string]$EnvFile = ""
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

if (-not $EnvFile) {
  foreach ($candidate in @(".env.docker", ".env")) {
    $path = Join-Path $root $candidate
    if (Test-Path $path) { $EnvFile = $path; break }
  }
}

if (-not $EnvFile -or -not (Test-Path $EnvFile)) {
  Write-Error "No env file found. Copy .env.docker.example to .env.docker or pass -EnvFile."
}

$keys = @(
  "BOT_TOKEN",
  "BOT_API_TOKEN",
  "TELEGRAM_STARS_ENABLED",
  "DATABASE_URL",
  "MINI_APP_URL",
  "CORS_ORIGINS",
  "ADMIN_API_KEY",
  "LLM_PROVIDER",
  "LLM_PROVIDER_CHAIN",
  "OPENROUTER_API_KEY",
  "DB_POOL_SIZE",
  "DB_MAX_OVERFLOW"
)

$lines = Get-Content -LiteralPath $EnvFile -Encoding UTF8
$map = @{}
foreach ($line in $lines) {
  $t = $line.Trim()
  if (-not $t -or $t.StartsWith("#")) { continue }
  if ($t.StartsWith("export ")) { $t = $t.Substring(7).Trim() }
  $eq = $t.IndexOf("=")
  if ($eq -lt 1) { continue }
  $k = $t.Substring(0, $eq).Trim()
  $v = $t.Substring($eq + 1).Trim().Trim('"').Trim("'")
  $map[$k] = $v
}

$import = New-Object System.Collections.Generic.List[string]
foreach ($k in $keys) {
  if ($map.ContainsKey($k) -and $map[$k]) {
    $import.Add("${k}=$($map[$k])")
  }
}

if ($import.Count -eq 0) {
  Write-Error "No recognized secrets in $EnvFile"
}

$tmp = [System.IO.Path]::GetTempFileName()
try {
  Set-Content -LiteralPath $tmp -Value ($import -join "`n") -Encoding UTF8 -NoNewline
  Write-Host "Importing $($import.Count) keys into Fly app '$App' from $(Split-Path -Leaf $EnvFile) ..."
  Get-Content -LiteralPath $tmp -Raw | & flyctl secrets import -a $App
  Write-Host "Done."
}
finally {
  Remove-Item -LiteralPath $tmp -Force -ErrorAction SilentlyContinue
}