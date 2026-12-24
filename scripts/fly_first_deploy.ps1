# One-time Fly bootstrap: volume + secrets + deploy (requires `flyctl auth login`).
param(
  [string]$App = "doupedraka",
  [string]$Region = "fra",
  [string]$EnvFile = ""
)

$ErrorActionPreference = "Stop"
$env:Path = "$env:USERPROFILE\.fly\bin;$env:Path"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$whoami = & flyctl auth whoami 2>&1
if ($LASTEXITCODE -ne 0) {
  Write-Host @"
Fly: nejsi prihlaseny. V PowerShell spust:
  flyctl auth login
(nebo flyctl auth signup — free tier bez karty)
Pak znovu: .\scripts\fly_first_deploy.ps1
"@
  exit 1
}

if (-not (flyctl apps list 2>$null | Select-String -Pattern "\b$App\b")) {
  Write-Host "Creating Fly app $App ..."
  flyctl apps create $App
}

$volName = "doupedraka_data"
$vols = flyctl volumes list -a $App 2>$null
if (-not ($vols | Select-String $volName)) {
  Write-Host "Creating 1GB volume $volName in $Region ..."
  flyctl volumes create $volName --region $Region --size 1 -a $App -y
}

& "$PSScriptRoot\fly_import_secrets.ps1" -App $App -EnvFile $EnvFile

$sha = (git rev-parse HEAD).Trim()
Write-Host "Deploying commit $sha ..."
flyctl deploy -a $App --ha=false -e "DEPLOY_GIT_SHA=$sha"

$flyInfo = flyctl info -a $App --json | ConvertFrom-Json
$base = "https://$($flyInfo.Hostname)"
Write-Host ""
Write-Host "URL: $base"
Write-Host "Po deployi nastav MINI_APP_URL a CORS_ORIGINS na tento origin (bez koncoveho /),"
Write-Host "prepni v BotFather Menu Button, a spust bot process:"
Write-Host "  flyctl scale count bot=1 -a $App"
Write-Host ""
Write-Host "Health: curl $base/health"
Write-Host "Ready:  curl $base/ready"
Write-Host ""
Write-Host "Pozn.: bot v repu pouziva long polling (ne webhook). setWebhook neni potreba."