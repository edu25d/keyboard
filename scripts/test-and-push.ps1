param(
  [Parameter(Position = 0)]
  [string]$Message = ""
)

$ErrorActionPreference = "Continue"
$repoRoot = Split-Path -Parent $PSScriptRoot
Push-Location $repoRoot

try {
  # 1. 테스트
  $testOut = & npx vitest run 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-Host "TEST: FAIL" -ForegroundColor Red
    $testOut | Write-Host
    exit 1
  }
  $summaryLine = ($testOut | Select-String -Pattern "Tests\s+\d+\s+passed" | Select-Object -Last 1).Line
  if ($summaryLine) {
    Write-Host "TEST: PASS ($($summaryLine.Trim()))" -ForegroundColor Green
  } else {
    Write-Host "TEST: PASS" -ForegroundColor Green
  }

  # 2. 빌드
  $buildOut = & npm run build 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-Host "BUILD: FAIL" -ForegroundColor Red
    $buildOut | Write-Host
    exit 1
  }
  Write-Host "BUILD: PASS" -ForegroundColor Green

  # 3. Git 변경 확인 -> 커밋 -> 푸시
  $changes = & git status --porcelain
  if (-not $changes) {
    Write-Host "GIT: 변경 사항 없음" -ForegroundColor Yellow
    exit 0
  }

  if ([string]::IsNullOrWhiteSpace($Message)) {
    Write-Host "GIT: 커밋 메시지를 입력하세요. 예: .\scripts\test-and-push.ps1 `"test: 테스트 추가`"" -ForegroundColor Yellow
    exit 1
  }

  & git add -A | Out-Null
  $commitOut = & git commit -m $Message 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-Host "COMMIT: FAIL" -ForegroundColor Red
    $commitOut | Write-Host
    exit 1
  }

  $hash = (& git rev-parse --short HEAD).Trim()
  $pushOut = & git push origin main 2>&1
  if ($LASTEXITCODE -ne 0) {
    Write-Host "PUSH: FAIL" -ForegroundColor Red
    $pushOut | Write-Host
    exit 1
  }

  Write-Host "PUSH: OK ($hash) - $Message" -ForegroundColor Green
} finally {
  Pop-Location
}
