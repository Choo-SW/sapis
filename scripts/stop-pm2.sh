#!/bin/bash

# SAP JCo Bridge - PM2 Stop Script

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}  SAP JCo Bridge - PM2 Stop Script${NC}"
echo -e "${GREEN}========================================${NC}"

# Check PM2
if ! command -v pm2 &> /dev/null; then
    echo -e "${RED}Error: PM2 is not installed${NC}"
    exit 1
fi

# Stop application
echo -e "\n${GREEN}Stopping SAP JCo Bridge...${NC}"
pm2 stop sap-jco-bridge 2>/dev/null || echo -e "${YELLOW}Application not running${NC}"

# Show status
echo -e "\n${GREEN}Current PM2 status:${NC}"
pm2 status

echo -e "\n${GREEN}Application stopped${NC}"
echo -e "${YELLOW}To start again: ./scripts/start-pm2.sh${NC}"
