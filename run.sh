#!/bin/bash

# ============================================================
#  RouteOptimizer — The Ultimate One-Click Run Script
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
echo -e "${CYAN}${BOLD}  RouteOptimizer — Multi-Truck Delivery Route Planner${NC}"
echo -e "  ${GREEN}✔  Using Neon (cloud DB) + Upstash (cloud Redis) — no Docker needed${NC}"
echo ""

# ── Check Prerequisites ───────────────────────────────────────
if ! command -v node &>/dev/null; then
  echo -e "${RED}  ERROR: Node.js is not installed!${NC}"
  echo -e "  Please download it from: https://nodejs.org"
  exit 1
fi

# ── Dynamic Setup ──────────────────────────────────────────────
if [ ! -d "$BACKEND_DIR/node_modules" ]; then
  echo -e "${YELLOW}${BOLD}  [!] First time running: Performing automatic setup...${NC}"
  echo ""
  
  echo -e "${BLUE}${BOLD}  [1/4] Installing backend dependencies...${NC}"
  cd "$BACKEND_DIR"
  npm install --silent

  if [ ! -f ".env" ] && [ -f ".env.example" ]; then
    echo "  Copying .env.example to .env..."
    cp .env.example .env
  fi

  echo -e "${BLUE}${BOLD}  [2/4] Setting up database (Prisma + Neon cloud DB)...${NC}"
  npx prisma generate --silent
  if ! npx prisma migrate deploy 2>/dev/null; then
    npx prisma migrate dev --name init --skip-seed
  fi

  echo -e "${BLUE}${BOLD}  [3/4] Installing frontend dependencies...${NC}"
  cd "$FRONTEND_DIR"
  npm install --silent

  echo -e "${GREEN}${BOLD}  [4/4] Setup Complete! Starting application...${NC}"
  echo ""
  sleep 2
else
  echo -e "${GREEN}  [OK] Setup already complete. Starting the application...${NC}"
  echo ""
fi

# ── Start Services ────────────────────────────────────────────
mkdir -p "$SCRIPT_DIR/.logs"

echo -e "${BLUE}${BOLD}▶ Starting Backend API (port 8000)...${NC}"
cd "$BACKEND_DIR"
npm run dev > "$SCRIPT_DIR/.logs/api.log" 2>&1 &
API_PID=$!
sleep 2

echo -e "${BLUE}${BOLD}▶ Starting Optimization Worker...${NC}"
npm run worker > "$SCRIPT_DIR/.logs/worker.log" 2>&1 &
WORKER_PID=$!
sleep 1

echo -e "${BLUE}${BOLD}▶ Starting Frontend (port 5173)...${NC}"
cd "$FRONTEND_DIR"
npm run dev > "$SCRIPT_DIR/.logs/client.log" 2>&1 &
CLIENT_PID=$!
sleep 3

echo ""
echo -e "${GREEN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}${BOLD}  RouteOptimizer is running!${NC}"
echo -e "${GREEN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  ${BOLD}Frontend:${NC}  ${CYAN}http://localhost:5173${NC}"
echo -e "  ${BOLD}API:${NC}       ${CYAN}http://localhost:8000/v1${NC}"
echo ""
echo -e "  ${BOLD}Logs:${NC}"
echo -e "  API:     ${CYAN}tail -f .logs/api.log${NC}"
echo -e "  Worker:  ${CYAN}tail -f .logs/worker.log${NC}"
echo -e "  Client:  ${CYAN}tail -f .logs/client.log${NC}"
echo ""
echo -e "  Press ${BOLD}Ctrl+C${NC} to stop all services."
echo ""

# Open browser
if command -v open &>/dev/null; then
  sleep 2 && open http://localhost:5173 &
elif command -v xdg-open &>/dev/null; then
  sleep 2 && xdg-open http://localhost:5173 &
fi

# Wait for Ctrl+C
trap "echo ''; echo 'Stopping all services...'; kill $API_PID $WORKER_PID $CLIENT_PID 2>/dev/null; exit" INT
wait
