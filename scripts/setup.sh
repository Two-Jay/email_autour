#!/bin/bash
set -e

echo ""
echo "============================================"
echo "  Email Autour - 개발 환경 설정"
echo "============================================"
echo ""

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# Node.js 확인
echo -e "${YELLOW}🔍 Node.js 확인 중...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js가 설치되어 있지 않습니다.${NC}"
    echo -e "${YELLOW}📦 nvm을 통해 Node.js LTS 설치 중...${NC}"

    # nvm 설치
    curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash

    # nvm 로드
    export NVM_DIR="$HOME/.nvm"
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
    [ -s "$NVM_DIR/bash_completion" ] && \. "$NVM_DIR/bash_completion"

    # Node.js LTS 설치
    nvm install --lts
    nvm use --lts

    echo -e "${GREEN}✅ Node.js $(node -v) 설치됨${NC}"
else
    NODE_VERSION=$(node -v)
    REQUIRED_VERSION="v20.11.0"

    # 버전 비교
    if [ "$(printf '%s\n' "$REQUIRED_VERSION" "$NODE_VERSION" | sort -V | head -n1)" = "$REQUIRED_VERSION" ]; then
        echo -e "${GREEN}✅ Node.js $NODE_VERSION 확인됨${NC}"
    else
        echo -e "${YELLOW}⚠️  Node.js 버전이 낮습니다. (현재: $NODE_VERSION, 필요: $REQUIRED_VERSION 이상)${NC}"
        echo -e "${YELLOW}nvm use --lts 또는 Node.js 업그레이드를 권장합니다.${NC}"
    fi
fi

# npm 확인
echo ""
echo -e "${YELLOW}🔍 npm 확인 중...${NC}"
NPM_VERSION=$(npm -v)
echo -e "${GREEN}✅ npm v$NPM_VERSION 확인됨${NC}"

# Git 확인
echo ""
echo -e "${YELLOW}🔍 Git 확인 중...${NC}"
if ! command -v git &> /dev/null; then
    echo -e "${YELLOW}⚠️  Git이 설치되어 있지 않습니다.${NC}"

    # OS별 설치 안내
    if [[ "$OSTYPE" == "darwin"* ]]; then
        echo -e "${CYAN}macOS에서 Git 설치: xcode-select --install${NC}"
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        echo -e "${CYAN}Ubuntu/Debian: sudo apt install git${NC}"
        echo -e "${CYAN}Fedora: sudo dnf install git${NC}"
    fi
else
    GIT_VERSION=$(git --version)
    echo -e "${GREEN}✅ $GIT_VERSION 확인됨${NC}"
fi

# 의존성 설치
echo ""
echo -e "${YELLOW}📦 의존성 설치 중...${NC}"
npm install

echo ""
echo -e "${GREEN}============================================${NC}"
echo -e "${GREEN}  ✅ 설치 완료!${NC}"
echo -e "${GREEN}============================================${NC}"
echo ""
echo -e "${CYAN}🚀 다음 명령어로 개발 서버를 시작하세요:${NC}"
echo "   npm run electron:dev"
echo ""
