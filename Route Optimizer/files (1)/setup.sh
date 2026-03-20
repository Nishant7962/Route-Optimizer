#!/bin/bash

# ============================================================
#  RouteOptimizer — One-Command Setup Script
#  NO DOCKER REQUIRED — uses Neon (PostgreSQL) + Upstash (Redis)
#  Run this ONCE after cloning the repo
#  Works on macOS, Linux, Windows (Git Bash / WSL)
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

step()    { echo -e "\n${BLUE}${BOLD}[$1/5] $2${NC}"; }
success() { echo -e "  ${GREEN}✔  $1${NC}"; }
warn()    { echo -e "  ${YELLOW}⚠  $1${NC}"; }
fail()    { echo -e "\n${RED}${BOLD}✖  ERROR: $1${NC}\n"; exit 1; }
info()    { echo -e "  ${CYAN}→  $1${NC}"; }

# ── Banner ───────────────────────────────────────────────────
clear
echo -e "${CYAN}${BOLD}"
echo "  ╔══════════════════════════════════════════╗"
echo "  ║   🚚  RouteOptimizer — Setup             ║"
echo "  ║   Multi-Truck Delivery Route Planner     ║"
echo "  ╚══════════════════════════════════════════╝"
echo -e "${NC}"
echo -e "  ${GREEN}${BOLD}✔  No Docker required!${NC}"
echo -e "  Uses Neon (cloud PostgreSQL) + Upstash (cloud Redis)"
echo -e "  Takes about ${BOLD}1–2 minutes${NC} on first run.\n"
read -p "  Press ENTER to start, or Ctrl+C to cancel... "

# ── Detect project root ──────────────────────────────────────
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$SCRIPT_DIR"

# If scripts are in a subdirectory, go up
if [ ! -f "$ROOT_DIR/package.json" ] && [ ! -d "$ROOT_DIR/src" ]; then
  ROOT_DIR="$(dirname "$SCRIPT_DIR")"
fi
if [ ! -f "$ROOT_DIR/package.json" ] && [ ! -d "$ROOT_DIR/src" ]; then
  ROOT_DIR="$(dirname "$ROOT_DIR")"
fi

# Detect layout
if [ -d "$ROOT_DIR/route-optimizer-backend" ]; then
  FRONTEND_DIR="$ROOT_DIR"
  BACKEND_DIR="$ROOT_DIR/route-optimizer-backend"
elif [ -d "$ROOT_DIR/backend" ]; then
  FRONTEND_DIR="$ROOT_DIR/frontend"
  BACKEND_DIR="$ROOT_DIR/backend"
else
  FRONTEND_DIR="$ROOT_DIR"
  BACKEND_DIR="$ROOT_DIR/route-optimizer-backend"
fi

echo -e "\n  ${BOLD}Detected layout:${NC}"
info "Frontend → $FRONTEND_DIR"
info "Backend  → $BACKEND_DIR"

if [ ! -d "$BACKEND_DIR" ]; then
  fail "Backend directory not found at: $BACKEND_DIR\n\n  Make sure both repos are in the same parent folder:\n    parent/\n    ├── Route Optimizer/           ← frontend\n    └── route-optimizer-backend/   ← backend"
fi

# ── Step 1: Check Prerequisites ──────────────────────────────
step 1 "Checking prerequisites (Node.js + npm only)"

check_cmd() {
  local cmd=$1 url=$2
  if command -v "$cmd" &>/dev/null; then
    local ver
    ver=$("$cmd" --version 2>&1 | head -1)
    success "$cmd found  ($ver)"
  else
    fail "$cmd is not installed.\n  Install it from: $url"
  fi
}

check_cmd node  "https://nodejs.org"
check_cmd npm   "https://nodejs.org"
check_cmd git   "https://git-scm.com"

# Node version check (need 18+)
NODE_MAJOR=$(node --version | sed 's/v//' | cut -d. -f1)
if [ "$NODE_MAJOR" -lt 18 ]; then
  fail "Node.js 18+ required. You have $(node --version).\n  Download latest: https://nodejs.org"
fi
success "Node.js version OK (v$NODE_MAJOR)"

# ── Step 2: Backend Dependencies ──────────────────────────────
step 2 "Installing backend dependencies"

cd "$BACKEND_DIR"
info "Running npm install in route-optimizer-backend/ ..."
npm install --silent 2>&1 | tail -3
success "Backend node_modules installed"

if [ ! -f ".env" ] && [ -f ".env.example" ]; then
  info "Copying .env.example to .env..."
  cp .env.example .env
  success "Created .env file"
fi

# ── Step 3: Prisma Setup ──────────────────────────────────────
step 3 "Setting up database (Prisma + Neon cloud DB)"

info "Generating Prisma client..."
npx prisma generate --silent
success "Prisma client generated"

info "Running migrations against Neon cloud database..."
if npx prisma migrate deploy 2>/dev/null; then
  success "Migrations applied (prisma migrate deploy)"
else
  npx prisma migrate dev --name init --skip-seed 2>/dev/null \
    && success "Migrations created and applied (prisma migrate dev)" \
    || fail "Migration failed.\n  Try manually: cd route-optimizer-backend && npx prisma migrate dev"
fi

cd "$ROOT_DIR"

# ── Step 4: Frontend Dependencies ────────────────────────────
step 4 "Installing frontend dependencies"

cd "$FRONTEND_DIR"
info "Running npm install in frontend/ ..."
npm install --silent 2>&1 | tail -3
success "Frontend node_modules installed"

cd "$ROOT_DIR"

# ── Step 5: Done ──────────────────────────────────────────────
step 5 "Setup complete!"

echo ""
echo -e "${GREEN}${BOLD}  ╔══════════════════════════════════════════╗"
echo -e "  ║   ✔  Setup finished successfully!       ║"
echo -e "  ╚══════════════════════════════════════════╝${NC}"
echo ""
echo -e "  ${BOLD}Next step — start the app:${NC}"
echo ""
echo -e "  ${CYAN}${BOLD}  bash start.sh${NC}"
echo ""
echo -e "  Then open ${CYAN}http://localhost:5173${NC} in your browser."
echo ""
