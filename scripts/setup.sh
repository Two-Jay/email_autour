#!/bin/bash
set -e

# 스크립트 디렉토리 및 프로젝트 루트
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
GRAY='\033[0;90m'
NC='\033[0m' # No Color

echo ""
echo -e "${CYAN}============================================${NC}"
echo -e "${CYAN}  Email Autour - 개발 환경 설정 (macOS/Linux)${NC}"
echo -e "${CYAN}============================================${NC}"
echo ""

# OS 감지
detect_os() {
    if [[ "$OSTYPE" == "darwin"* ]]; then
        echo "macos"
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        if [ -f /etc/debian_version ]; then
            echo "debian"
        elif [ -f /etc/redhat-release ]; then
            echo "redhat"
        elif [ -f /etc/arch-release ]; then
            echo "arch"
        else
            echo "linux"
        fi
    else
        echo "unknown"
    fi
}

OS_TYPE=$(detect_os)

# Node.js 설치 함수
install_nodejs() {
    echo ""
    echo -e "${YELLOW}📦 Node.js LTS 자동 설치를 시도합니다...${NC}"

    # 방법 1: nvm (모든 OS 공통 - 권장)
    echo -e "${CYAN}  nvm으로 설치 시도 중...${NC}"

    # 기존 nvm 확인
    export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
    if [ -s "$NVM_DIR/nvm.sh" ]; then
        . "$NVM_DIR/nvm.sh"
    fi

    # nvm이 없으면 설치
    if ! command -v nvm &> /dev/null; then
        echo -e "${CYAN}  nvm 설치 중...${NC}"
        curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

        # nvm 로드
        export NVM_DIR="$HOME/.nvm"
        [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
        [ -s "$NVM_DIR/bash_completion" ] && . "$NVM_DIR/bash_completion"
    fi

    # nvm으로 Node.js 설치
    if command -v nvm &> /dev/null; then
        nvm install --lts
        nvm use --lts
        nvm alias default node

        if command -v node &> /dev/null; then
            echo -e "${GREEN}  ✅ nvm으로 Node.js 설치 완료${NC}"
            return 0
        fi
    fi

    # 방법 2: 패키지 매니저
    case "$OS_TYPE" in
        macos)
            # Homebrew 확인 및 설치
            if ! command -v brew &> /dev/null; then
                echo -e "${CYAN}  Homebrew 설치 중...${NC}"
                /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

                # Homebrew PATH 설정
                if [[ $(uname -m) == "arm64" ]]; then
                    eval "$(/opt/homebrew/bin/brew shellenv)"
                else
                    eval "$(/usr/local/bin/brew shellenv)"
                fi
            fi

            if command -v brew &> /dev/null; then
                echo -e "${CYAN}  Homebrew로 Node.js 설치 중...${NC}"
                brew install node@20
                brew link node@20 --force --overwrite 2>/dev/null || true

                if command -v node &> /dev/null; then
                    echo -e "${GREEN}  ✅ Homebrew로 Node.js 설치 완료${NC}"
                    return 0
                fi
            fi
            ;;
        debian)
            echo -e "${CYAN}  apt로 Node.js 설치 시도 중...${NC}"
            # NodeSource 저장소 추가
            if command -v sudo &> /dev/null; then
                curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
                sudo apt-get install -y nodejs
            else
                curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
                apt-get install -y nodejs
            fi

            if command -v node &> /dev/null; then
                echo -e "${GREEN}  ✅ apt로 Node.js 설치 완료${NC}"
                return 0
            fi
            ;;
        redhat)
            echo -e "${CYAN}  dnf/yum으로 Node.js 설치 시도 중...${NC}"
            # NodeSource 저장소 추가
            if command -v dnf &> /dev/null; then
                curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
                sudo dnf install -y nodejs
            elif command -v yum &> /dev/null; then
                curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
                sudo yum install -y nodejs
            fi

            if command -v node &> /dev/null; then
                echo -e "${GREEN}  ✅ dnf/yum으로 Node.js 설치 완료${NC}"
                return 0
            fi
            ;;
        arch)
            echo -e "${CYAN}  pacman으로 Node.js 설치 시도 중...${NC}"
            sudo pacman -S --noconfirm nodejs npm

            if command -v node &> /dev/null; then
                echo -e "${GREEN}  ✅ pacman으로 Node.js 설치 완료${NC}"
                return 0
            fi
            ;;
    esac

    # 방법 3: 직접 바이너리 다운로드
    echo -e "${CYAN}  직접 바이너리 다운로드 시도 중...${NC}"
    NODE_VERSION="20.11.0"

    # 아키텍처 감지
    ARCH=$(uname -m)
    case "$ARCH" in
        x86_64) ARCH="x64" ;;
        aarch64|arm64) ARCH="arm64" ;;
        armv7l) ARCH="armv7l" ;;
    esac

    # OS 감지
    if [[ "$OSTYPE" == "darwin"* ]]; then
        PLATFORM="darwin"
    else
        PLATFORM="linux"
    fi

    DOWNLOAD_URL="https://nodejs.org/dist/v${NODE_VERSION}/node-v${NODE_VERSION}-${PLATFORM}-${ARCH}.tar.xz"
    INSTALL_DIR="$HOME/.local/nodejs"

    mkdir -p "$INSTALL_DIR"
    echo -e "${CYAN}  Node.js v${NODE_VERSION} 다운로드 중...${NC}"

    curl -fsSL "$DOWNLOAD_URL" | tar -xJ -C "$INSTALL_DIR" --strip-components=1

    if [ -f "$INSTALL_DIR/bin/node" ]; then
        export PATH="$INSTALL_DIR/bin:$PATH"

        # 셸 설정 파일에 PATH 추가
        SHELL_RC=""
        if [ -n "$ZSH_VERSION" ] || [ -f "$HOME/.zshrc" ]; then
            SHELL_RC="$HOME/.zshrc"
        elif [ -n "$BASH_VERSION" ] || [ -f "$HOME/.bashrc" ]; then
            SHELL_RC="$HOME/.bashrc"
        fi

        if [ -n "$SHELL_RC" ]; then
            if ! grep -q "$INSTALL_DIR/bin" "$SHELL_RC" 2>/dev/null; then
                echo "" >> "$SHELL_RC"
                echo "# Node.js" >> "$SHELL_RC"
                echo "export PATH=\"$INSTALL_DIR/bin:\$PATH\"" >> "$SHELL_RC"
            fi
        fi

        echo -e "${GREEN}  ✅ 직접 다운로드로 Node.js 설치 완료${NC}"
        return 0
    fi

    return 1
}

# ====================
# Node.js 확인 및 설치
# ====================
echo -e "${YELLOW}🔍 Node.js 확인 중...${NC}"

# nvm 로드 시도
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js가 설치되어 있지 않습니다.${NC}"

    install_nodejs

    if ! command -v node &> /dev/null; then
        echo ""
        echo -e "${RED}============================================${NC}"
        echo -e "${RED}  자동 설치에 실패했습니다.${NC}"
        echo -e "${RED}============================================${NC}"
        echo ""
        echo -e "${YELLOW}다음 방법 중 하나로 Node.js LTS를 수동 설치해주세요:${NC}"
        echo ""
        echo -e "${CYAN}1. nvm 사용 (권장):${NC}"
        echo "   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash"
        echo "   source ~/.bashrc  # 또는 ~/.zshrc"
        echo "   nvm install --lts"
        echo ""

        case "$OS_TYPE" in
            macos)
                echo -e "${CYAN}2. Homebrew 사용:${NC}"
                echo "   brew install node@20"
                ;;
            debian)
                echo -e "${CYAN}2. apt 사용:${NC}"
                echo "   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -"
                echo "   sudo apt-get install -y nodejs"
                ;;
            redhat)
                echo -e "${CYAN}2. dnf/yum 사용:${NC}"
                echo "   curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -"
                echo "   sudo dnf install -y nodejs"
                ;;
            arch)
                echo -e "${CYAN}2. pacman 사용:${NC}"
                echo "   sudo pacman -S nodejs npm"
                ;;
        esac

        echo ""
        echo -e "${CYAN}3. 공식 사이트에서 다운로드:${NC}"
        echo "   https://nodejs.org/ko/download/"
        echo ""
        echo -e "${YELLOW}설치 후 새 터미널을 열고 이 스크립트를 다시 실행하세요.${NC}"
        exit 1
    fi
fi

NODE_VERSION=$(node -v)
REQUIRED_VERSION="v20.11.0"

# 버전 비교
version_ge() {
    [ "$(printf '%s\n' "$1" "$2" | sort -V | head -n1)" = "$2" ]
}

if version_ge "$NODE_VERSION" "$REQUIRED_VERSION"; then
    echo -e "${GREEN}✅ Node.js $NODE_VERSION 확인됨${NC}"
else
    echo -e "${YELLOW}⚠️  Node.js 버전이 낮습니다. (현재: $NODE_VERSION, 권장: $REQUIRED_VERSION 이상)${NC}"
    echo -e "${YELLOW}   nvm install --lts 또는 Node.js 업그레이드를 권장합니다.${NC}"
fi

# ====================
# npm 확인
# ====================
echo ""
echo -e "${YELLOW}🔍 npm 확인 중...${NC}"

if ! command -v npm &> /dev/null; then
    echo -e "${RED}❌ npm을 찾을 수 없습니다. Node.js 설치에 문제가 있을 수 있습니다.${NC}"
    echo -e "${YELLOW}새 터미널을 열고 다시 시도해주세요.${NC}"
    exit 1
fi

NPM_VERSION=$(npm -v)
echo -e "${GREEN}✅ npm v$NPM_VERSION 확인됨${NC}"

# ====================
# Git 확인 (선택사항)
# ====================
echo ""
echo -e "${YELLOW}🔍 Git 확인 중...${NC}"

if ! command -v git &> /dev/null; then
    echo -e "${YELLOW}⚠️  Git이 설치되어 있지 않습니다. (선택사항)${NC}"

    case "$OS_TYPE" in
        macos)
            echo -e "${CYAN}   Git 설치: xcode-select --install${NC}"
            ;;
        debian)
            echo -e "${CYAN}   Git 설치: sudo apt install git${NC}"
            ;;
        redhat)
            echo -e "${CYAN}   Git 설치: sudo dnf install git${NC}"
            ;;
        arch)
            echo -e "${CYAN}   Git 설치: sudo pacman -S git${NC}"
            ;;
        *)
            echo -e "${CYAN}   Git 설치: https://git-scm.com/downloads${NC}"
            ;;
    esac
else
    GIT_VERSION=$(git --version)
    echo -e "${GREEN}✅ $GIT_VERSION 확인됨${NC}"
fi

# ====================
# 의존성 설치
# ====================
echo ""
echo -e "${YELLOW}📦 프로젝트 의존성 설치 중...${NC}"
echo -e "${GRAY}   경로: $PROJECT_ROOT${NC}"

cd "$PROJECT_ROOT"
npm install

if [ $? -eq 0 ]; then
    echo ""
    echo -e "${GREEN}============================================${NC}"
    echo -e "${GREEN}  ✅ 설치 완료!${NC}"
    echo -e "${GREEN}============================================${NC}"
    echo ""
    echo -e "${CYAN}🚀 다음 명령어로 개발 서버를 시작하세요:${NC}"
    echo ""
    echo "   cd $PROJECT_ROOT"
    echo "   npm run electron:dev"
    echo ""

    # nvm 사용 시 안내
    if [ -s "$NVM_DIR/nvm.sh" ]; then
        echo -e "${GRAY}💡 팁: nvm을 사용 중입니다. 새 터미널에서는 다음 명령어를 먼저 실행하세요:${NC}"
        echo -e "${GRAY}   nvm use --lts${NC}"
        echo ""
    fi
else
    echo ""
    echo -e "${RED}============================================${NC}"
    echo -e "${RED}  ❌ 의존성 설치 중 오류가 발생했습니다.${NC}"
    echo -e "${RED}============================================${NC}"
    echo ""
    echo -e "${YELLOW}다음을 확인해주세요:${NC}"
    echo "  - 인터넷 연결 상태"
    echo "  - 프록시/방화벽 설정"
    echo "  - npm cache clean --force 후 재시도"
    exit 1
fi
