$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

if (-not (Test-Path '.env.local')) {
  Write-Host '.env.local이 없습니다. 먼저 .\setup-env.ps1을 실행하고 값을 저장하세요.' -ForegroundColor Yellow
  exit 1
}

if (-not (Test-Path 'node_modules')) {
  npm.cmd install
}

npm.cmd run dev
