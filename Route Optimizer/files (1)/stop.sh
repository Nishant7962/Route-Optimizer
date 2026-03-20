#!/bin/bash

# ============================================================
#  RouteOptimizer — Stop All Services
# ============================================================

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$SCRIPT_DIR"

echo -e "\n${BLUE}${BOLD}  Stopping RouteOptimizer...${NC}\n"

# ── Kill Node processes by saved PID ─────────────────────────
kill_pid() {
  local name=$1 pidfile="$ROOT_DIR/.pids/$2.pid"
  if [ -f "$pidfile" ]; then
    PID=$(cat "$pidfile")
    if kill -0 "$PID" 2>/dev/null; then
      kill "$PID" 2>/dev/null
      echo -e "  ${GREEN}✔  $name stopped${NC}  (was PID $PID)"
    else
      echo -e "  ${YELLOW}⚠  $name was not running${NC}"
    fi
    rm -f "$pidfile"
  fi
}

kill_pid "API server"   "api"
kill_pid "BullMQ worker" "worker"
kill_pid "React app"    "client"

# ── Fallback: kill by port ────────────────────────────────────
for port in 8000 5173; do
  PIDS=$(lsof -ti:"$port" 2>/dev/null || true)
  if [ -n "$PIDS" ]; then
    echo "$PIDS" | xargs kill -9 2>/dev/null || true
    echo -e "  ${GREEN}✔  Cleared port $port${NC}"
  fi
done

# ── Stop Docker services ──────────────────────────────────────
if [ -d "$ROOT_DIR/route-optimizer-backend" ]; then
  BACKEND_DIR="$ROOT_DIR/route-optimizer-backend"
else
  BACKEND_DIR="$ROOT_DIR/../route-optimizer-backend"
fi

if [ -d "$BACKEND_DIR" ]; then
  cd "$BACKEND_DIR"
  COMPOSE_FILE="docker-compose.yml"
  [ -f "docker-compose.dev.yml" ] && COMPOSE_FILE="docker-compose.dev.yml"
  docker-compose -f "$COMPOSE_FILE" stop postgres redis > /dev/null 2>&1
  echo -e "  ${GREEN}✔  PostgreSQL stopped${NC}"
  echo -e "  ${GREEN}✔  Redis stopped${NC}"
fi

echo ""
echo -e "  ${GREEN}${BOLD}All services stopped.${NC}"
echo -e "  ${CYAN}Data is preserved. Run bash start.sh to restart.${NC}"
echo ""
