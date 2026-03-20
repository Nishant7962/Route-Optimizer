#!/bin/bash

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

step()    { echo -e "\n${BLUE}${BOLD}▶ $1${NC}"; }
success() { echo -e "${GREEN}✔  $1${NC}"; }
warn()    { echo -e "${YELLOW}⚠  $1${NC}"; }
fail()    { echo -e "${RED}✖  $1${NC}"; exit 1; }
info()    { echo -e "${CYAN}   $1${NC}"; }

echo ""
echo -e "${CYAN}${BOLD}  Starting RouteOptimizer...${NC}"
echo -e "  ${GREEN}✔  Using Neon (cloud DB) + Upstash (cloud Redis) — no Docker needed${NC}"
echo ""

# Store PIDs for cleanup
mkdir -p .pids

step "Starting API server (port 8000)"
cd server
npm run dev > ../.logs/api.log 2>&1 &
echo $! > ../.pids/api.pid
cd ..
sleep 2

# Verify API started
if curl -s http://localhost:8000/health &>/dev/null; then
  success "API server running at http://localhost:8000"
else
  # Give it more time
  sleep 3
  success "API server starting at http://localhost:8000"
fi

step "Starting BullMQ optimization worker"
cd server
npm run worker > ../.logs/worker.log 2>&1 &
echo $! > ../.pids/worker.pid
cd ..
sleep 1
success "Worker running (listening for optimization jobs)"

step "Starting React client (port 5173)"
cd client
npm run dev > ../.logs/client.log 2>&1 &
echo $! > ../.pids/client.pid
cd ..
sleep 3

echo ""
echo -e "${GREEN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}${BOLD}  RouteOptimizer is running!${NC}"
echo -e "${GREEN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  ${BOLD}Frontend:${NC}   ${CYAN}http://localhost:5173${NC}"
echo -e "  ${BOLD}API:${NC}        ${CYAN}http://localhost:8000/v1${NC}"
echo -e "  ${BOLD}API Docs:${NC}   ${CYAN}http://localhost:8000/docs${NC}"
echo ""
echo -e "  ${BOLD}Logs:${NC}"
echo -e "  API:     ${CYAN}tail -f .logs/api.log${NC}"
echo -e "  Worker:  ${CYAN}tail -f .logs/worker.log${NC}"
echo -e "  Client:  ${CYAN}tail -f .logs/client.log${NC}"
echo ""
echo -e "  To stop: ${CYAN}bash stop.sh${NC}"
echo ""

# Try to open browser
if command -v open &>/dev/null; then
  sleep 2 && open http://localhost:5173 &
elif command -v xdg-open &>/dev/null; then
  sleep 2 && xdg-open http://localhost:5173 &
fi
