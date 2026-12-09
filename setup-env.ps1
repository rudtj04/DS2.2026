$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$example = Join-Path $root '.env.example'
$local = Join-Path $root '.env.local'

if (-not (Test-Path $example)) {
  throw '.env.example 파일을 찾지 못했습니다. 프로젝트 루트에서 실행하세요.'
}

if (-not (Test-Path $local)) {
  Copy-Item $example $local
  Write-Host '.env.local을 만들었습니다.' -ForegroundColor Green
} else {
  $current = Get-Content -LiteralPath $local -Raw
  $added = @()
  foreach ($line in (Get-Content -LiteralPath $example)) {
    if ($line -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=') {
      $key = $Matches[1]
      if ($current -notmatch "(?m)^\s*$([regex]::Escape($key))\s*=") {
        $added += $line
      }
    }
  }
  if ($added.Count -gt 0) {
    Add-Content -LiteralPath $local -Value ("`r`n# setup-env.ps1에서 누락된 항목 추가`r`n" + ($added -join "`r`n")) -Encoding UTF8
    Write-Host '기존 .env.local은 유지하고 누락된 환경변수만 추가했습니다.' -ForegroundColor Green
  } else {
    Write-Host '필수 환경변수가 이미 있습니다. 기존 .env.local을 유지합니다.' -ForegroundColor Green
  }
}

Start-Process notepad.exe -ArgumentList "`"$local`""
Write-Host '메모장에서 DB 비밀번호, Supabase Auth 공개 키, 관리자 이메일을 확인하고 저장하세요.' -ForegroundColor Cyan
