#!/bin/bash

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

echo ""
echo -e "${YELLOW}${BOLD}  ⚠  Reset RouteOptimizer${NC}"
echo ""
echo "  This will:"
echo "   - Stop all running services"
echo "   - Wipe the PostgreSQL database"
echo "   - Clear Redis cache"
echo "   - Remove node_modules"
echo "   - Keep your .env files"
echo ""
read -p "  Are you sure? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
  echo "  Cancelled."
  exit 0
fi

echo ""
echo -e "${BLUE}${BOLD}▶ Stopping services...${NC}"
bash stop.sh 2>/dev/null || true

echo -e "${BLUE}${BOLD}▶ Wiping database and cache...${NC}"
docker-compose down -v
echo -e "${GREEN}✔  Database wiped${NC}"

echo -e "${BLUE}${BOLD}▶ Removing node_modules...${NC}"
rm -rf server/node_modules client/node_modules
rm -rf .logs .pids
echo -e "${GREEN}✔  Dependencies cleared${NC}"

echo ""
echo -e "${GREEN}${BOLD}  Reset complete. Run bash setup.sh to start fresh.${NC}"
echo ""
