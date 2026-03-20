#!/bin/bash

# ============================================================
#  RouteOptimizer — Full Reset
#  Wipes database, cache, node_modules. Run setup.sh after.
# ============================================================

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$SCRIPT_DIR"

if [ -d "$ROOT_DIR/route-optimizer-backend" ]; then
  BACKEND_DIR="$ROOT_DIR/route-optimizer-backend"
  FRONTEND_DIR="$ROOT_DIR"
else
  BACKEND_DIR="$ROOT_DIR/../route-optimizer-backend"
  FRONTEND_DIR="$ROOT_DIR"
fi

echo ""
echo -e "${YELLOW}${BOLD}  ⚠  Full Reset — RouteOptimizer${NC}"
echo ""
echo -e "  This will ${RED}permanently${NC} delete:"
echo "   • PostgreSQL database (all sessions, stops, routes)"
echo "   • Redis cache and job queue"
echo "   • node_modules (both frontend + backend)"
echo "   • Log files"
echo ""
echo -e "  ${BOLD}Your .env files will be kept.${NC}"
echo ""
read -p "  Type 'yes' to confirm reset: " CONFIRM
echo ""

if [ "$CONFIRM" != "yes" ]; then
  echo "  Cancelled — nothing was changed."
  exit 0
fi

# ── Stop everything first ─────────────────────────────────────
echo -e "${BLUE}${BOLD}  Stopping all services...${NC}"
bash "$ROOT_DIR/stop.sh" 2>/dev/null || true

# ── Wipe Docker volumes ───────────────────────────────────────
echo -e "\n${BLUE}${BOLD}  Wiping PostgreSQL + Redis data...${NC}"
if [ -d "$BACKEND_DIR" ]; then
  cd "$BACKEND_DIR"
  COMPOSE_FILE="docker-compose.yml"
  [ -f "docker-compose.dev.yml" ] && COMPOSE_FILE="docker-compose.dev.yml"
  docker-compose -f "$COMPOSE_FILE" down -v > /dev/null 2>&1
  echo -e "  ${GREEN}✔  Database wiped${NC}"
  echo -e "  ${GREEN}✔  Redis cleared${NC}"
  cd "$ROOT_DIR"
fi

# ── Remove node_modules ───────────────────────────────────────
echo -e "\n${BLUE}${BOLD}  Removing node_modules...${NC}"

if [ -d "$BACKEND_DIR/node_modules" ]; then
  rm -rf "$BACKEND_DIR/node_modules"
  echo -e "  ${GREEN}✔  Backend node_modules removed${NC}"
fi

if [ -d "$FRONTEND_DIR/node_modules" ]; then
  rm -rf "$FRONTEND_DIR/node_modules"
  echo -e "  ${GREEN}✔  Frontend node_modules removed${NC}"
fi

# ── Remove Prisma client ──────────────────────────────────────
if [ -d "$BACKEND_DIR/node_modules/.prisma" ]; then
  rm -rf "$BACKEND_DIR/node_modules/.prisma"
fi

# ── Clean logs and pids ───────────────────────────────────────
rm -rf "$ROOT_DIR/.logs" "$ROOT_DIR/.pids" "$ROOT_DIR/.token"
echo -e "  ${GREEN}✔  Logs and temp files cleared${NC}"

echo ""
echo -e "${GREEN}${BOLD}  ╔══════════════════════════════════════╗"
echo -e "  ║   ✔  Reset complete!                 ║"
echo -e "  ╚══════════════════════════════════════╝${NC}"
echo ""
echo -e "  Run setup again to start fresh:"
echo -e "  ${CYAN}bash setup.sh${NC}"
echo ""
