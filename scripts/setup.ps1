$ErrorActionPreference = "Stop"

# UTF-8 출력 설정
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  Email Autour - 개발 환경 설정 (Windows)" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# 관리자 권한 확인
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)

# 스크립트 디렉토리 및 프로젝트 루트
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$projectRoot = Split-Path -Parent $scriptDir

# 환경 변수 새로고침 함수
function Refresh-Path {
    $env:Path = [System.Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path", "User")
}

# Node.js 설치 함수 (여러 방법 시도)
function Install-NodeJS {
    Write-Host ""
    Write-Host "📦 Node.js LTS 자동 설치를 시도합니다..." -ForegroundColor Yellow

    # 방법 1: winget (Windows 10 1709 이상)
    $wingetExists = Get-Command winget -ErrorAction SilentlyContinue
    if ($wingetExists) {
        Write-Host "  winget으로 설치 중..." -ForegroundColor Cyan
        try {
            winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements --silent
            Refresh-Path
            $nodeCheck = Get-Command node -ErrorAction SilentlyContinue
            if ($nodeCheck) {
                Write-Host "  ✅ winget으로 Node.js 설치 완료" -ForegroundColor Green
                return $true
            }
        } catch {
            Write-Host "  winget 설치 실패, 다른 방법 시도..." -ForegroundColor Yellow
        }
    }

    # 방법 2: Chocolatey
    $chocoExists = Get-Command choco -ErrorAction SilentlyContinue
    if ($chocoExists) {
        Write-Host "  Chocolatey로 설치 중..." -ForegroundColor Cyan
        try {
            choco install nodejs-lts -y
            Refresh-Path
            $nodeCheck = Get-Command node -ErrorAction SilentlyContinue
            if ($nodeCheck) {
                Write-Host "  ✅ Chocolatey로 Node.js 설치 완료" -ForegroundColor Green
                return $true
            }
        } catch {
            Write-Host "  Chocolatey 설치 실패, 다른 방법 시도..." -ForegroundColor Yellow
        }
    }

    # 방법 3: 직접 다운로드 및 설치
    Write-Host "  직접 다운로드하여 설치 중..." -ForegroundColor Cyan
    $nodeVersion = "20.11.0"
    $arch = if ([Environment]::Is64BitOperatingSystem) { "x64" } else { "x86" }
    $installerUrl = "https://nodejs.org/dist/v$nodeVersion/node-v$nodeVersion-$arch.msi"
    $installerPath = "$env:TEMP\node-installer.msi"

    try {
        Write-Host "  Node.js v$nodeVersion 다운로드 중..." -ForegroundColor Cyan

        # TLS 1.2 설정
        [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

        # 다운로드
        $webClient = New-Object System.Net.WebClient
        $webClient.DownloadFile($installerUrl, $installerPath)

        Write-Host "  설치 중... (관리자 권한이 필요할 수 있습니다)" -ForegroundColor Cyan

        # MSI 설치 (자동)
        $installArgs = "/i `"$installerPath`" /qn /norestart"
        $process = Start-Process -FilePath "msiexec.exe" -ArgumentList $installArgs -Wait -PassThru

        if ($process.ExitCode -eq 0) {
            Refresh-Path
            # 설치 경로 직접 추가
            $nodePath = "C:\Program Files\nodejs"
            if (Test-Path $nodePath) {
                $env:Path = "$nodePath;$env:Path"
            }

            Start-Sleep -Seconds 2
            $nodeCheck = Get-Command node -ErrorAction SilentlyContinue
            if ($nodeCheck) {
                Write-Host "  ✅ Node.js 직접 설치 완료" -ForegroundColor Green
                Remove-Item $installerPath -ErrorAction SilentlyContinue
                return $true
            }
        }
    } catch {
        Write-Host "  직접 설치 실패: $_" -ForegroundColor Red
    }

    return $false
}

# ====================
# Node.js 확인 및 설치
# ====================
Write-Host "🔍 Node.js 확인 중..." -ForegroundColor Yellow

$nodeVersion = $null
try {
    $nodeVersion = & node -v 2>$null
} catch {}

if (-not $nodeVersion) {
    Write-Host "❌ Node.js가 설치되어 있지 않습니다." -ForegroundColor Red

    $installed = Install-NodeJS

    if (-not $installed) {
        Write-Host ""
        Write-Host "============================================" -ForegroundColor Red
        Write-Host "  자동 설치에 실패했습니다." -ForegroundColor Red
        Write-Host "============================================" -ForegroundColor Red
        Write-Host ""
        Write-Host "다음 방법 중 하나로 Node.js LTS를 수동 설치해주세요:" -ForegroundColor Yellow
        Write-Host ""
        Write-Host "1. 공식 사이트에서 다운로드:" -ForegroundColor Cyan
        Write-Host "   https://nodejs.org/ko/download/" -ForegroundColor White
        Write-Host ""
        Write-Host "2. winget 사용 (Windows 10 이상):" -ForegroundColor Cyan
        Write-Host "   winget install OpenJS.NodeJS.LTS" -ForegroundColor White
        Write-Host ""
        Write-Host "3. Chocolatey 사용:" -ForegroundColor Cyan
        Write-Host "   choco install nodejs-lts" -ForegroundColor White
        Write-Host ""
        Write-Host "설치 후 새 터미널을 열고 이 스크립트를 다시 실행하세요." -ForegroundColor Yellow
        exit 1
    }

    # 설치 후 버전 다시 확인
    Refresh-Path
    Start-Sleep -Seconds 2
    try {
        $nodeVersion = & node -v 2>$null
    } catch {
        Write-Host "❌ Node.js 설치 후 확인 실패. 새 터미널에서 다시 시도해주세요." -ForegroundColor Red
        exit 1
    }
}

# 버전 체크
$requiredVersion = [version]"20.11.0"
try {
    $currentVersion = [version]($nodeVersion -replace 'v', '')
    if ($currentVersion -lt $requiredVersion) {
        Write-Host "⚠️  Node.js 버전이 낮습니다. (현재: $nodeVersion, 권장: v20.11.0 이상)" -ForegroundColor Yellow
    } else {
        Write-Host "✅ Node.js $nodeVersion 확인됨" -ForegroundColor Green
    }
} catch {
    Write-Host "✅ Node.js $nodeVersion 확인됨" -ForegroundColor Green
}

# ====================
# npm 확인
# ====================
Write-Host ""
Write-Host "🔍 npm 확인 중..." -ForegroundColor Yellow

$npmVersion = $null
try {
    $npmVersion = & npm -v 2>$null
} catch {}

if (-not $npmVersion) {
    Write-Host "❌ npm을 찾을 수 없습니다. Node.js 설치에 문제가 있을 수 있습니다." -ForegroundColor Red
    Write-Host "새 터미널을 열고 다시 시도해주세요." -ForegroundColor Yellow
    exit 1
}

Write-Host "✅ npm v$npmVersion 확인됨" -ForegroundColor Green

# ====================
# Git 확인 (선택사항)
# ====================
Write-Host ""
Write-Host "🔍 Git 확인 중..." -ForegroundColor Yellow

$gitVersion = $null
try {
    $gitVersion = & git --version 2>$null
} catch {}

if (-not $gitVersion) {
    Write-Host "⚠️  Git이 설치되어 있지 않습니다. (선택사항)" -ForegroundColor Yellow
    Write-Host "   Git 설치: https://git-scm.com/downloads" -ForegroundColor Cyan
} else {
    Write-Host "✅ $gitVersion 확인됨" -ForegroundColor Green
}

# ====================
# 의존성 설치
# ====================
Write-Host ""
Write-Host "📦 프로젝트 의존성 설치 중..." -ForegroundColor Yellow
Write-Host "   경로: $projectRoot" -ForegroundColor Gray

Push-Location $projectRoot
try {
    & npm install
    $installResult = $LASTEXITCODE
} finally {
    Pop-Location
}

if ($installResult -eq 0) {
    Write-Host ""
    Write-Host "============================================" -ForegroundColor Green
    Write-Host "  ✅ 설치 완료!" -ForegroundColor Green
    Write-Host "============================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "🚀 다음 명령어로 개발 서버를 시작하세요:" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "   cd $projectRoot" -ForegroundColor White
    Write-Host "   npm run electron:dev" -ForegroundColor White
    Write-Host ""
} else {
    Write-Host ""
    Write-Host "============================================" -ForegroundColor Red
    Write-Host "  ❌ 의존성 설치 중 오류가 발생했습니다." -ForegroundColor Red
    Write-Host "============================================" -ForegroundColor Red
    Write-Host ""
    Write-Host "다음을 확인해주세요:" -ForegroundColor Yellow
    Write-Host "  - 인터넷 연결 상태" -ForegroundColor White
    Write-Host "  - 프록시/방화벽 설정" -ForegroundColor White
    Write-Host "  - npm cache clean --force 후 재시도" -ForegroundColor White
    exit 1
}
