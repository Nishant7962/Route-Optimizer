#!/bin/bash

# ============================================================
#  RouteOptimizer — Root start script (macOS / Linux / Git Bash)
#  NO DOCKER REQUIRED — Neon + Upstash cloud services
# ============================================================

RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/route-optimizer-backend"
FRONTEND_DIR="$SCRIPT_DIR/Route Optimizer"

echo ""
echo -e "${CYAN}${BOLD}  RouteOptimizer — Starting all services...${NC}"
echo -e "  ${GREEN}✔  Neon (cloud DB) + Upstash (cloud Redis) — no Docker needed${NC}"
echo ""

if [ ! -d "$BACKEND_DIR/node_modules" ]; then
  echo -e "${RED}  ERROR: Backend not set up. Please run: bash setup.sh first.${NC}"
  exit 1
fi

if [ ! -d "$FRONTEND_DIR/node_modules" ]; then
  echo -e "${RED}  ERROR: Frontend not set up. Please run: bash setup.sh first.${NC}"
  exit 1
fi

mkdir -p "$SCRIPT_DIR/.logs"

echo -e "${BLUE}${BOLD}▶ Starting Backend API (port 8000)...${NC}"
cd "$BACKEND_DIR"
npm run dev > "$SCRIPT_DIR/.logs/api.log" 2>&1 &
API_PID=$!
echo "  PID: $API_PID"
sleep 2

echo -e "${BLUE}${BOLD}▶ Starting Optimization Worker...${NC}"
npm run worker > "$SCRIPT_DIR/.logs/worker.log" 2>&1 &
WORKER_PID=$!
echo "  PID: $WORKER_PID"
sleep 1

echo -e "${BLUE}${BOLD}▶ Starting Frontend (port 5173)...${NC}"
cd "$FRONTEND_DIR"
npm run dev > "$SCRIPT_DIR/.logs/client.log" 2>&1 &
CLIENT_PID=$!
echo "  PID: $CLIENT_PID"
sleep 3

echo ""
echo -e "${GREEN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}${BOLD}  RouteOptimizer is running!${NC}"
echo -e "${GREEN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  ${BOLD}Frontend:${NC}  ${CYAN}http://localhost:5173${NC}"
echo -e "  ${BOLD}API:${NC}       ${CYAN}http://localhost:8000/v1${NC}"
echo -e "  ${BOLD}Health:${NC}    ${CYAN}http://localhost:8000/health${NC}"
echo ""
echo -e "  ${BOLD}Logs:${NC}"
echo -e "  API:     ${CYAN}tail -f .logs/api.log${NC}"
echo -e "  Worker:  ${CYAN}tail -f .logs/worker.log${NC}"
echo -e "  Client:  ${CYAN}tail -f .logs/client.log${NC}"
echo ""
echo -e "  Press ${BOLD}Ctrl+C${NC} to stop all services."
echo ""

# Open browser
command -v open &>/dev/null && sleep 2 && open http://localhost:5173 &
command -v xdg-open &>/dev/null && sleep 2 && xdg-open http://localhost:5173 &

# Wait for Ctrl+C
trap "echo ''; echo 'Stopping all services...'; kill $API_PID $WORKER_PID $CLIENT_PID 2>/dev/null; exit" INT
wait
