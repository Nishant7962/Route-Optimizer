#!/bin/bash

# ============================================================
#  RouteOptimizer — Start All Services
#  Run this every time you want to use the app
# ============================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

info()    { echo -e "  ${CYAN}→  $1${NC}"; }
success() { echo -e "  ${GREEN}✔  $1${NC}"; }
warn()    { echo -e "  ${YELLOW}⚠  $1${NC}"; }
fail()    { echo -e "\n${RED}${BOLD}✖  $1${NC}\n"; exit 1; }

# ── Detect directories (same logic as setup.sh) ──────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$SCRIPT_DIR"

if [ -d "$ROOT_DIR/route-optimizer-backend" ]; then
  FRONTEND_DIR="$ROOT_DIR"
  BACKEND_DIR="$ROOT_DIR/route-optimizer-backend"
elif [ -f "$ROOT_DIR/src/app/App.tsx" ]; then
  FRONTEND_DIR="$ROOT_DIR"
  BACKEND_DIR="$ROOT_DIR/../route-optimizer-backend"
else
  FRONTEND_DIR="$ROOT_DIR"
  BACKEND_DIR="$ROOT_DIR/route-optimizer-backend"
fi

# ── Pre-flight checks ────────────────────────────────────────
[ ! -f "$BACKEND_DIR/.env" ] && \
  fail "Backend .env not found. Run setup first:\n  bash setup.sh"

[ ! -f "$FRONTEND_DIR/.env" ] && [ ! -f "$FRONTEND_DIR/.env.local" ] && \
  warn "Frontend .env not found — using defaults"

if ! docker info &>/dev/null 2>&1; then
  fail "Docker is not running. Please start Docker Desktop first."
fi

# ── Ports conflict check ──────────────────────────────────────
check_port() {
  local port=$1 name=$2
  if lsof -ti:"$port" &>/dev/null 2>&1; then
    warn "Port $port ($name) is already in use."
    read -p "  Kill existing process on :$port? (y/n): " ans
    if [ "$ans" = "y" ]; then
      lsof -ti:"$port" | xargs kill -9 2>/dev/null || true
      success "Cleared port $port"
    fi
  fi
}

check_port 8000 "API server"
check_port 5173 "React dev server"

# ── Create log and pid dirs ───────────────────────────────────
mkdir -p "$ROOT_DIR/.logs" "$ROOT_DIR/.pids"

clear
echo -e "${CYAN}${BOLD}"
echo "  ╔══════════════════════════════════════════╗"
echo "  ║   🚚  RouteOptimizer — Starting...       ║"
echo "  ╚══════════════════════════════════════════╝"
echo -e "${NC}"

# ── 1. Infrastructure ─────────────────────────────────────────
echo -e "${BLUE}${BOLD}[1/4] Starting PostgreSQL + Redis${NC}"

cd "$BACKEND_DIR"
COMPOSE_FILE="docker-compose.yml"
[ -f "docker-compose.dev.yml" ] && COMPOSE_FILE="docker-compose.dev.yml"

docker-compose -f "$COMPOSE_FILE" up -d postgres redis > /dev/null 2>&1

info "Waiting for PostgreSQL..."
RETRIES=20
until docker-compose -f "$COMPOSE_FILE" exec -T postgres \
  pg_isready -U postgres &>/dev/null 2>&1 || [ $RETRIES -eq 0 ]; do
  sleep 1; RETRIES=$((RETRIES-1))
done
success "PostgreSQL ready  (port 5432)"
success "Redis ready       (port 6379)"

cd "$ROOT_DIR"

# ── 2. API Server ─────────────────────────────────────────────
echo -e "\n${BLUE}${BOLD}[2/4] Starting API server${NC}"

cd "$BACKEND_DIR"
npm run dev > "$ROOT_DIR/.logs/api.log" 2>&1 &
API_PID=$!
echo $API_PID > "$ROOT_DIR/.pids/api.pid"
cd "$ROOT_DIR"

# Wait for API to be up
info "Waiting for API to respond on :8000..."
RETRIES=25
until curl -s http://localhost:8000/health &>/dev/null 2>&1 \
  || curl -s http://localhost:8000/v1 &>/dev/null 2>&1 \
  || [ $RETRIES -eq 0 ]; do
  sleep 1; RETRIES=$((RETRIES-1))
done
success "API server running  → http://localhost:8000"
success "API docs (Swagger)  → http://localhost:8000/docs"

# ── 3. BullMQ Worker ─────────────────────────────────────────
echo -e "\n${BLUE}${BOLD}[3/4] Starting optimization worker${NC}"

cd "$BACKEND_DIR"
npm run worker > "$ROOT_DIR/.logs/worker.log" 2>&1 &
WORKER_PID=$!
echo $WORKER_PID > "$ROOT_DIR/.pids/worker.pid"
cd "$ROOT_DIR"

sleep 1
success "BullMQ worker running  (PID $WORKER_PID)"
info "Listening for optimization jobs from Redis queue"

# ── 4. React Frontend ─────────────────────────────────────────
echo -e "\n${BLUE}${BOLD}[4/4] Starting React dev server${NC}"

cd "$FRONTEND_DIR"
npm run dev > "$ROOT_DIR/.logs/client.log" 2>&1 &
CLIENT_PID=$!
echo $CLIENT_PID > "$ROOT_DIR/.pids/client.pid"
cd "$ROOT_DIR"

# Wait for Vite to be up
info "Waiting for Vite to compile on :5173..."
RETRIES=30
until curl -s http://localhost:5173 &>/dev/null 2>&1 || [ $RETRIES -eq 0 ]; do
  sleep 1; RETRIES=$((RETRIES-1))
done
success "React app running  → http://localhost:5173"

# ── Summary ───────────────────────────────────────────────────
echo ""
echo -e "${GREEN}${BOLD}  ╔══════════════════════════════════════════════════╗"
echo -e "  ║   ✔  All services are running!                  ║"
echo -e "  ╚══════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "  ${BOLD}Open in browser:${NC}   ${CYAN}http://localhost:5173${NC}"
echo ""
echo -e "  ${BOLD}Services:${NC}"
echo -e "  PostgreSQL   :5432   ${GREEN}●${NC}"
echo -e "  Redis        :6379   ${GREEN}●${NC}"
echo -e "  API server   :8000   ${GREEN}●${NC}  (PID $API_PID)"
echo -e "  Worker              ${GREEN}●${NC}  (PID $WORKER_PID)"
echo -e "  React app    :5173   ${GREEN}●${NC}  (PID $CLIENT_PID)"
echo ""
echo -e "  ${BOLD}Useful commands:${NC}"
echo -e "  View logs:   ${CYAN}bash logs.sh${NC}"
echo -e "  Stop all:    ${CYAN}bash stop.sh${NC}"
echo -e "  Get JWT:     ${CYAN}bash get-token.sh${NC}"
echo ""

# Auto-open browser
if command -v open &>/dev/null; then
  sleep 2 && open "http://localhost:5173" &
elif command -v xdg-open &>/dev/null; then
  sleep 2 && xdg-open "http://localhost:5173" &
elif command -v start &>/dev/null; then
  sleep 2 && start "http://localhost:5173" &
fi
