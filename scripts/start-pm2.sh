#!/bin/bash

# SAP JCo Bridge - Linux Start Script with PM2
# Ubuntu/RHEL/CentOS Compatible

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  SAP JCo Bridge - PM2 Start Script${NC}"
echo -e "${GREEN}========================================${NC}"

# Check if running as root
if [ "$EUID" -eq 0 ]; then 
   echo -e "${YELLOW}Warning: Running as root is not recommended${NC}"
fi

# Get script directory
SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_ROOT"

echo -e "\n${GREEN}Project root: $PROJECT_ROOT${NC}"

# Check Node.js
echo -e "\n${GREEN}[1/7] Checking Node.js...${NC}"
if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: Node.js is not installed${NC}"
    echo "Please install Node.js 18.x or higher"
    exit 1
fi

NODE_VERSION=$(node -v)
echo -e "${GREEN}✓ Node.js version: $NODE_VERSION${NC}"

# Check Java
echo -e "\n${GREEN}[2/7] Checking Java...${NC}"
if [ -z "$JAVA_HOME" ]; then
    echo -e "${YELLOW}Warning: JAVA_HOME not set, trying system java${NC}"
    JAVA_CMD="java"
else
    JAVA_CMD="$JAVA_HOME/bin/java"
fi

if ! command -v $JAVA_CMD &> /dev/null; then
    echo -e "${RED}Error: Java is not installed${NC}"
    echo "Please install Java 21 LTS"
    exit 1
fi

JAVA_VERSION=$($JAVA_CMD -version 2>&1 | grep version | awk '{print $3}' | tr -d '"')
echo -e "${GREEN}✓ Java version: $JAVA_VERSION${NC}"

# Check PM2
echo -e "\n${GREEN}[3/7] Checking PM2...${NC}"
if ! command -v pm2 &> /dev/null; then
    echo -e "${YELLOW}PM2 not found. Installing globally...${NC}"
    npm install -g pm2
fi

PM2_VERSION=$(pm2 -v)
echo -e "${GREEN}✓ PM2 version: $PM2_VERSION${NC}"

# Check .env file
echo -e "\n${GREEN}[4/7] Checking environment configuration...${NC}"
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}Warning: .env file not found${NC}"
    if [ -f ".env.example" ]; then
        echo -e "${YELLOW}Copying .env.example to .env${NC}"
        cp .env.example .env
        echo -e "${RED}Please edit .env file with your SAP credentials${NC}"
        exit 1
    else
        echo -e "${RED}Error: No .env or .env.example file found${NC}"
        exit 1
    fi
fi
echo -e "${GREEN}✓ .env file exists${NC}"

# Check JCo libraries
echo -e "\n${GREEN}[5/7] Checking SAP JCo libraries...${NC}"
if [ ! -f "lib/sapjco3.jar" ]; then
    echo -e "${RED}Error: lib/sapjco3.jar not found${NC}"
    echo "Please download SAP JCo 3.1 from SAP Service Marketplace"
    exit 1
fi

if [ ! -f "lib/libsapjco3.so" ]; then
    echo -e "${RED}Error: lib/libsapjco3.so not found${NC}"
    echo "Please download SAP JCo 3.1 native library for Linux"
    exit 1
fi

if [ ! -f "lib/bridge.jar" ]; then
    echo -e "${YELLOW}Warning: lib/bridge.jar not found${NC}"
    echo -e "${YELLOW}Building Java bridge...${NC}"
    cd java-bridge
    mvn clean package
    cd ..
    cp java-bridge/target/jco-bridge-1.0.0.jar lib/bridge.jar
fi

echo -e "${GREEN}✓ All JCo libraries present${NC}"

# Set LD_LIBRARY_PATH for JCo native library
echo -e "\n${GREEN}[6/7] Setting up library paths...${NC}"
export LD_LIBRARY_PATH="$PROJECT_ROOT/lib:$LD_LIBRARY_PATH"
echo -e "${GREEN}✓ LD_LIBRARY_PATH=$LD_LIBRARY_PATH${NC}"

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
    echo -e "\n${GREEN}[7/7] Installing Node.js dependencies...${NC}"
    npm install
else
    echo -e "\n${GREEN}[7/7] Node.js dependencies already installed${NC}"
fi

# Stop existing PM2 process if running
echo -e "\n${GREEN}Stopping existing PM2 process...${NC}"
pm2 stop sap-jco-bridge 2>/dev/null || true
pm2 delete sap-jco-bridge 2>/dev/null || true

# Start with PM2
echo -e "\n${GREEN}Starting SAP JCo Bridge with PM2...${NC}"
pm2 start ecosystem.config.json --env production

# Save PM2 process list
echo -e "\n${GREEN}Saving PM2 process list...${NC}"
pm2 save

# Show status
echo -e "\n${GREEN}========================================${NC}"
echo -e "${GREEN}  Application Status${NC}"
echo -e "${GREEN}========================================${NC}"
pm2 status

echo -e "\n${GREEN}========================================${NC}"
echo -e "${GREEN}  Useful PM2 Commands${NC}"
echo -e "${GREEN}========================================${NC}"
echo -e "View logs:     ${YELLOW}pm2 logs sap-jco-bridge${NC}"
echo -e "Monitor:       ${YELLOW}pm2 monit${NC}"
echo -e "Restart:       ${YELLOW}pm2 restart sap-jco-bridge${NC}"
echo -e "Stop:          ${YELLOW}pm2 stop sap-jco-bridge${NC}"
echo -e "Delete:        ${YELLOW}pm2 delete sap-jco-bridge${NC}"
echo -e "\n${GREEN}To start on system boot:${NC}"
echo -e "${YELLOW}pm2 startup${NC}  (follow the instructions)"
echo -e "${YELLOW}pm2 save${NC}"

echo -e "\n${GREEN}========================================${NC}"
echo -e "${GREEN}  SAP JCo Bridge Started Successfully!${NC}"
echo -e "${GREEN}========================================${NC}"
