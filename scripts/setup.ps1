$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  Email Autour - 개발 환경 설정" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# Node.js 확인
Write-Host "🔍 Node.js 확인 중..." -ForegroundColor Yellow
$nodeVersion = $null
try {
    $nodeVersion = node -v 2>$null
} catch {}

if (-not $nodeVersion) {
    Write-Host "❌ Node.js가 설치되어 있지 않습니다." -ForegroundColor Red
    Write-Host "📦 Node.js LTS 설치 중..." -ForegroundColor Yellow

    # winget 확인
    $wingetExists = Get-Command winget -ErrorAction SilentlyContinue
    if ($wingetExists) {
        winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
        # 환경 변수 새로고침
        $env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
    } else {
        Write-Host "⚠️  winget을 찾을 수 없습니다." -ForegroundColor Yellow
        Write-Host "다음 링크에서 Node.js LTS를 수동으로 설치해주세요:" -ForegroundColor Yellow
        Write-Host "https://nodejs.org/ko/download/" -ForegroundColor Cyan
        exit 1
    }

    $nodeVersion = node -v
}

# 버전 체크
$requiredVersion = [version]"20.11.0"
$currentVersion = [version]($nodeVersion -replace 'v', '')
if ($currentVersion -lt $requiredVersion) {
    Write-Host "⚠️  Node.js 버전이 낮습니다. (현재: $nodeVersion, 필요: v20.11.0 이상)" -ForegroundColor Yellow
    Write-Host "Node.js를 업그레이드해주세요: https://nodejs.org/" -ForegroundColor Yellow
} else {
    Write-Host "✅ Node.js $nodeVersion 확인됨" -ForegroundColor Green
}

# npm 확인
Write-Host ""
Write-Host "🔍 npm 확인 중..." -ForegroundColor Yellow
$npmVersion = npm -v
Write-Host "✅ npm v$npmVersion 확인됨" -ForegroundColor Green

# Git 확인
Write-Host ""
Write-Host "🔍 Git 확인 중..." -ForegroundColor Yellow
$gitVersion = $null
try {
    $gitVersion = git --version 2>$null
} catch {}

if (-not $gitVersion) {
    Write-Host "⚠️  Git이 설치되어 있지 않습니다." -ForegroundColor Yellow
    Write-Host "Git 설치를 권장합니다: https://git-scm.com/downloads" -ForegroundColor Yellow
} else {
    Write-Host "✅ $gitVersion 확인됨" -ForegroundColor Green
}

# 의존성 설치
Write-Host ""
Write-Host "📦 의존성 설치 중..." -ForegroundColor Yellow
npm install

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "============================================" -ForegroundColor Green
    Write-Host "  ✅ 설치 완료!" -ForegroundColor Green
    Write-Host "============================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "🚀 다음 명령어로 개발 서버를 시작하세요:" -ForegroundColor Cyan
    Write-Host "   npm run electron:dev" -ForegroundColor White
    Write-Host ""
} else {
    Write-Host ""
    Write-Host "❌ 의존성 설치 중 오류가 발생했습니다." -ForegroundColor Red
    exit 1
}
