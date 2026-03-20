#!/bin/bash

# ============================================================
#  RouteOptimizer — One-Command Setup Script
#  NO DOCKER REQUIRED — uses Neon (PostgreSQL) + Upstash (Redis)
#  Usage: bash setup.sh
# ============================================================

set -e

# ── Colors ──────────────────────────────────────────────────
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

# ── Helpers ─────────────────────────────────────────────────
step()    { echo -e "\n${BLUE}${BOLD}▶ $1${NC}"; }
success() { echo -e "${GREEN}✔  $1${NC}"; }
warn()    { echo -e "${YELLOW}⚠  $1${NC}"; }
fail()    { echo -e "${RED}✖  $1${NC}"; exit 1; }
info()    { echo -e "${CYAN}   $1${NC}"; }

# ── Banner ───────────────────────────────────────────────────
echo ""
echo -e "${CYAN}${BOLD}"
echo "  ██████╗  ██████╗ ██╗   ██╗████████╗███████╗"
echo "  ██╔══██╗██╔═══██╗██║   ██║╚══██╔══╝██╔════╝"
echo "  ██████╔╝██║   ██║██║   ██║   ██║   █████╗  "
echo "  ██╔══██╗██║   ██║██║   ██║   ██║   ██╔══╝  "
echo "  ██║  ██║╚██████╔╝╚██████╔╝   ██║   ███████╗"
echo "  ╚═╝  ╚═╝ ╚═════╝  ╚═════╝    ╚═╝   ╚══════╝"
echo ""
echo "   Optimizer — Multi-Truck Delivery Route Planner"
echo -e "${NC}"
echo -e "  ${BOLD}This script will:${NC}"
echo "   1. Check prerequisites (Node.js + npm only)"
echo "   2. Install all dependencies"
echo "   3. Run database migrations (Neon cloud DB)"
echo "   4. Start the full stack"
echo ""
echo -e "  ${GREEN}✔  No Docker needed — uses cloud Neon DB + Upstash Redis${NC}"
echo ""
read -p "  Press ENTER to begin setup, or Ctrl+C to cancel..."

# ── Step 1: Check Prerequisites ──────────────────────────────
step "Checking prerequisites"

check_cmd() {
  if command -v $1 &>/dev/null; then
    success "$1 found ($(${1} --version 2>&1 | head -1))"
  else
    fail "$1 is not installed. Please install it first.\n  → $2"
  fi
}

check_cmd node  "https://nodejs.org"
check_cmd npm   "https://nodejs.org"
check_cmd git   "https://git-scm.com"

# Node version check
NODE_VER=$(node --version | sed 's/v//' | cut -d. -f1)
if [ "$NODE_VER" -lt 18 ]; then
  fail "Node.js 18+ required. You have $(node --version). Please upgrade."
fi
success "Node.js version OK (v$NODE_VER)"

# ── Step 2: Detect directories ────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$SCRIPT_DIR"

if [ ! -d "$ROOT_DIR/route-optimizer-backend" ]; then
  ROOT_DIR="$(dirname "$SCRIPT_DIR")"
fi

if [ -d "$ROOT_DIR/route-optimizer-backend" ]; then
  FRONTEND_DIR="$ROOT_DIR"
  BACKEND_DIR="$ROOT_DIR/route-optimizer-backend"
else
  FRONTEND_DIR="$ROOT_DIR"
  BACKEND_DIR="$ROOT_DIR/route-optimizer-backend"
fi

info "Frontend → $FRONTEND_DIR"
info "Backend  → $BACKEND_DIR"

if [ ! -d "$BACKEND_DIR" ]; then
  fail "Backend directory not found at: $BACKEND_DIR"
fi

# ── Step 3: Install Backend Dependencies ────────────────────
step "Installing backend dependencies"
cd "$BACKEND_DIR"
npm install --silent
success "Backend dependencies installed"

if [ ! -f ".env" ] && [ -f ".env.example" ]; then
  info "Copying .env.example to .env..."
  cp .env.example .env
  success "Created .env file"
fi

# ── Step 4: Prisma Setup ──────────────────────────────────────
step "Setting up database (Prisma + Neon)"
info "Generating Prisma client..."
npx prisma generate --silent
success "Prisma client generated"

info "Running migrations against Neon cloud DB..."
if npx prisma migrate deploy 2>/dev/null; then
  success "Migrations applied (prisma migrate deploy)"
else
  npx prisma migrate dev --name init --skip-seed 2>/dev/null \
    && success "Migrations created and applied (prisma migrate dev)" \
    || fail "Migration failed.\n  Try manually: cd route-optimizer-backend && npx prisma migrate dev"
fi

cd "$ROOT_DIR"

# ── Step 5: Install Frontend Dependencies ────────────────────
step "Installing frontend dependencies"
cd "$FRONTEND_DIR"
npm install --silent
success "Frontend dependencies installed"

cd "$ROOT_DIR"

# ── Done ──────────────────────────────────────────────────────
echo ""
echo -e "${GREEN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}${BOLD}  ✔  Setup complete! Run the app:${NC}"
echo -e "${GREEN}${BOLD}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  ${BOLD}Option A — One command (recommended):${NC}"
echo -e "  ${CYAN}bash start.sh${NC}"
echo ""
echo -e "  ${BOLD}Option B — Manual (3 terminals):${NC}"
echo -e "  Terminal 1: ${CYAN}cd route-optimizer-backend && npm run dev${NC}"
echo -e "  Terminal 2: ${CYAN}cd route-optimizer-backend && npm run worker${NC}"
echo -e "  Terminal 3: ${CYAN}cd \"Route Optimizer\" && npm run dev${NC}"
echo ""
echo -e "  ${BOLD}Then open:${NC} ${CYAN}http://localhost:5173${NC}"
echo ""
