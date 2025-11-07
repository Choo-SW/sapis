#!/bin/bash

# SAP JCo Bridge Server - Linux Startup Script
# 리눅스 환경에서 서버를 시작하는 스크립트

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}=====================================${NC}"
echo -e "${GREEN}SAP JCo Bridge Server - Linux${NC}"
echo -e "${GREEN}=====================================${NC}"

# 1. Node.js 버전 확인
echo -e "\n${YELLOW}[1/5] Checking Node.js version...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js is not installed${NC}"
    exit 1
fi

NODE_VERSION=$(node -v)
echo -e "${GREEN}✓ Node.js version: ${NODE_VERSION}${NC}"

# 2. Java 버전 확인
echo -e "\n${YELLOW}[2/5] Checking Java version...${NC}"
if ! command -v java &> /dev/null; then
    echo -e "${RED}Error: Java is not installed${NC}"
    echo -e "${YELLOW}Please install Java 21 LTS:${NC}"
    echo "  sudo apt install openjdk-21-jdk (Ubuntu/Debian)"
    echo "  sudo yum install java-21-openjdk (RHEL/CentOS)"
    exit 1
fi

JAVA_VERSION=$(java -version 2>&1 | head -n 1)
echo -e "${GREEN}✓ Java version: ${JAVA_VERSION}${NC}"

# 3. 환경 변수 파일 확인
echo -e "\n${YELLOW}[3/5] Checking environment file...${NC}"
if [ ! -f .env ]; then
    echo -e "${RED}Error: .env file not found${NC}"
    echo -e "${YELLOW}Creating from .env.example...${NC}"
    if [ -f .env.example ]; then
        cp .env.example .env
        echo -e "${GREEN}✓ Created .env file${NC}"
        echo -e "${YELLOW}⚠ Please edit .env file with your SAP credentials${NC}"
        exit 1
    else
        echo -e "${RED}Error: .env.example not found${NC}"
        exit 1
    fi
fi

# 4. JCo 네이티브 라이브러리 확인
echo -e "\n${YELLOW}[4/5] Checking SAP JCo libraries...${NC}"
if [ ! -f ./lib/libsapjco3.so ]; then
    echo -e "${RED}Error: libsapjco3.so not found in ./lib/${NC}"
    echo -e "${YELLOW}Please download SAP JCo 3.1 for Linux from SAP Service Marketplace${NC}"
    echo "  Required files:"
    echo "    - libsapjco3.so"
    echo "    - sapjco3.jar"
    exit 1
fi

if [ ! -f ./lib/sapjco3.jar ]; then
    echo -e "${RED}Error: sapjco3.jar not found in ./lib/${NC}"
    exit 1
fi

echo -e "${GREEN}✓ SAP JCo libraries found${NC}"

# 5. LD_LIBRARY_PATH 설정
echo -e "\n${YELLOW}[5/5] Setting LD_LIBRARY_PATH...${NC}"
export LD_LIBRARY_PATH="$(pwd)/lib:${LD_LIBRARY_PATH}"
echo -e "${GREEN}✓ LD_LIBRARY_PATH=${LD_LIBRARY_PATH}${NC}"

# 6. 서버 시작
echo -e "\n${GREEN}=====================================${NC}"
echo -e "${GREEN}Starting SAP JCo Bridge Server...${NC}"
echo -e "${GREEN}=====================================${NC}\n"

# 프로덕션 모드로 시작
npm start
