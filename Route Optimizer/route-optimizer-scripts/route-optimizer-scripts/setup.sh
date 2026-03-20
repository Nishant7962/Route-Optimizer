#!/bin/bash

# ============================================================
#  RouteOptimizer — First-Time Setup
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

step()    { echo -e "\n${BLUE}${BOLD}[$1/7] $2${NC}"; }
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
echo -e "  This script sets up both frontend and backend."
echo -e "  Takes about ${BOLD}2–3 minutes${NC} on first run.\n"
read -p "  Press ENTER to start, or Ctrl+C to cancel... "

# ── Detect project root ──────────────────────────────────────
# Works whether called from repo root or scripts/ subfolder
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$SCRIPT_DIR"

# If scripts are in a subdirectory, go up one level
if [ ! -f "$ROOT_DIR/package.json" ] && [ ! -d "$ROOT_DIR/src" ]; then
  ROOT_DIR="$(dirname "$SCRIPT_DIR")"
fi

# Detect monorepo vs split-repo layout
# Your structure: frontend root + backend in route-optimizer-backend/
if [ -d "$ROOT_DIR/route-optimizer-backend" ]; then
  FRONTEND_DIR="$ROOT_DIR"
  BACKEND_DIR="$ROOT_DIR/route-optimizer-backend"
elif [ -d "$ROOT_DIR/backend" ]; then
  FRONTEND_DIR="$ROOT_DIR/frontend"
  BACKEND_DIR="$ROOT_DIR/backend"
elif [ -f "$ROOT_DIR/src/app/App.tsx" ]; then
  # We are inside the frontend repo
  FRONTEND_DIR="$ROOT_DIR"
  BACKEND_DIR="$ROOT_DIR/../route-optimizer-backend"
else
  FRONTEND_DIR="$ROOT_DIR"
  BACKEND_DIR="$ROOT_DIR/route-optimizer-backend"
fi

echo -e "\n  ${BOLD}Detected layout:${NC}"
info "Frontend → $FRONTEND_DIR"
info "Backend  → $BACKEND_DIR"

if [ ! -d "$BACKEND_DIR" ]; then
  fail "Backend directory not found at: $BACKEND_DIR\n\n  Make sure both repos are in the same parent folder:\n    parent/\n    ├── route-optimizer/          ← frontend\n    └── route-optimizer-backend/  ← backend\n\n  Or clone the backend first:\n    git clone https://github.com/YOUR_USERNAME/route-optimizer-backend.git"
fi

# ── Step 1: Check Prerequisites ──────────────────────────────
step 1 "Checking prerequisites"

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

check_cmd node   "https://nodejs.org"
check_cmd npm    "https://nodejs.org"
check_cmd docker "https://docker.com/products/docker-desktop"
check_cmd git    "https://git-scm.com"

# Node version check (need 18+)
NODE_MAJOR=$(node --version | sed 's/v//' | cut -d. -f1)
if [ "$NODE_MAJOR" -lt 18 ]; then
  fail "Node.js 18+ required. You have $(node --version).\n  Download latest: https://nodejs.org"
fi
success "Node.js version OK (v$NODE_MAJOR)"

# Docker daemon running?
if ! docker info &>/dev/null 2>&1; then
  fail "Docker is installed but NOT running.\n  Please open Docker Desktop and wait for it to start,\n  then run this script again."
fi
success "Docker daemon is running"

# ── Step 2: Environment Files ─────────────────────────────────
step 2 "Creating environment files"

# Generate a secure JWT secret
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")

# ── Backend .env ──
if [ ! -f "$BACKEND_DIR/.env" ]; then
  if [ -f "$BACKEND_DIR/.env.example" ]; then
    cp "$BACKEND_DIR/.env.example" "$BACKEND_DIR/.env"
    # Inject the generated JWT secret
    if [[ "$OSTYPE" == "darwin"* ]]; then
      sed -i '' "s/JWT_SECRET=.*/JWT_SECRET=${JWT_SECRET}/" "$BACKEND_DIR/.env"
    else
      sed -i "s/JWT_SECRET=.*/JWT_SECRET=${JWT_SECRET}/" "$BACKEND_DIR/.env"
    fi
    success "Backend .env created from .env.example"
    info "JWT_SECRET auto-generated (crypto.randomBytes 32)"
  else
    # Create from scratch if no .env.example
    cat > "$BACKEND_DIR/.env" << EOF
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/routeoptimizer
REDIS_URL=redis://localhost:6379
JWT_SECRET=${JWT_SECRET}
JWT_EXPIRES_IN=24h
PORT=8000
CORS_ORIGINS=http://localhost:5173,http://localhost:5174
NOMINATIM_USER_AGENT=RouteOptimizer/1.0 (demo@routeoptimizer.com)
AVG_SPEED_KMH=30
CLIENT_URL=http://localhost:5173
NODE_ENV=development
EOF
    success "Backend .env created (fresh)"
  fi
else
  warn "Backend .env already exists — keeping it as-is"
fi

# ── Frontend .env ──
FRONTEND_ENV="$FRONTEND_DIR/.env"
if [ ! -f "$FRONTEND_ENV" ] && [ ! -f "$FRONTEND_DIR/.env.local" ]; then
  cat > "$FRONTEND_ENV" << EOF
VITE_API_URL=http://localhost:8000/v1
VITE_WS_URL=http://localhost:8000
EOF
  success "Frontend .env created"
else
  warn "Frontend .env already exists — keeping it as-is"
fi

# ── Step 3: Start Infrastructure ─────────────────────────────
step 3 "Starting PostgreSQL + Redis (Docker)"

cd "$BACKEND_DIR"

# Use dev compose if it exists, otherwise default
COMPOSE_FILE="docker-compose.yml"
if [ -f "docker-compose.dev.yml" ]; then
  COMPOSE_FILE="docker-compose.dev.yml"
  info "Using docker-compose.dev.yml"
fi

docker-compose -f "$COMPOSE_FILE" up -d postgres redis

# Wait for Postgres to be healthy
info "Waiting for PostgreSQL to be ready..."
RETRIES=30
until docker-compose -f "$COMPOSE_FILE" exec -T postgres \
  pg_isready -U postgres -d routeoptimizer &>/dev/null 2>&1 \
  || [ $RETRIES -eq 0 ]; do
  printf "  ${CYAN}.${NC}"
  sleep 1
  RETRIES=$((RETRIES - 1))
done
echo ""

[ $RETRIES -eq 0 ] && fail "PostgreSQL did not become ready in time.\n  Check logs: docker-compose logs postgres"
success "PostgreSQL is ready on port 5432"

# Wait for Redis
info "Waiting for Redis to be ready..."
RETRIES=15
until docker-compose -f "$COMPOSE_FILE" exec -T redis \
  redis-cli ping 2>/dev/null | grep -q PONG \
  || [ $RETRIES -eq 0 ]; do
  sleep 1
  RETRIES=$((RETRIES - 1))
done

[ $RETRIES -eq 0 ] && fail "Redis did not become ready.\n  Check logs: docker-compose logs redis"
success "Redis is ready on port 6379"

cd "$ROOT_DIR"

# ── Step 4: Backend Dependencies ──────────────────────────────
step 4 "Installing backend dependencies"

cd "$BACKEND_DIR"
info "Running npm install in route-optimizer-backend/ ..."
npm install --silent 2>&1 | tail -3
success "Backend node_modules installed"

# ── Step 5: Prisma ────────────────────────────────────────────
step 5 "Setting up database (Prisma)"

info "Generating Prisma client..."
npx prisma generate --silent
success "Prisma client generated"

info "Running migrations..."
# Try deploy first (for existing migrations), fall back to dev
if npx prisma migrate deploy 2>/dev/null; then
  success "Migrations applied (prisma migrate deploy)"
else
  npx prisma migrate dev --name init --skip-seed 2>/dev/null \
    && success "Migrations created and applied (prisma migrate dev)" \
    || fail "Migration failed.\n  Try manually: cd route-optimizer-backend && npx prisma migrate dev"
fi

cd "$ROOT_DIR"

# ── Step 6: Frontend Dependencies ────────────────────────────
step 6 "Installing frontend dependencies"

cd "$FRONTEND_DIR"
info "Running npm install in frontend/ ..."
npm install --silent 2>&1 | tail -3
success "Frontend node_modules installed"

cd "$ROOT_DIR"

# ── Step 7: Done ──────────────────────────────────────────────
step 7 "Setup complete!"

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
