@echo off
setlocal EnableDelayedExpansion

:: ============================================================
::  RouteOptimizer - One-Command Setup
::  NO DOCKER REQUIRED - Uses Neon (PostgreSQL) + Upstash (Redis)
::  Run this ONCE after cloning the repo
:: ============================================================

title RouteOptimizer - Setup

echo.
echo  ============================================================
echo   RouteOptimizer - Multi-Truck Delivery Route Planner
echo   NO DOCKER REQUIRED - cloud DB + Redis included
echo  ============================================================
echo.
echo  This script will:
echo    1. Check Node.js is installed
echo    2. Install backend dependencies
echo    3. Generate Prisma client + run DB migrations (Neon)
echo    4. Install frontend dependencies
echo.
echo  Press any key to begin, or Ctrl+C to cancel...
pause >nul

:: ── Step 1: Check Node.js ─────────────────────────────────────
echo.
echo [1/4] Checking prerequisites...
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo.
    echo  ERROR: Node.js is not installed!
    echo  Download it from: https://nodejs.org
    echo.
    pause
    exit /b 1
)

for /f "tokens=*" %%v in ('node --version') do set NODE_VER=%%v
echo   [OK] Node.js found: %NODE_VER%

where npm >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo  ERROR: npm not found. Reinstall Node.js from https://nodejs.org
    pause
    exit /b 1
)
echo   [OK] npm found

:: ── Step 2: Backend Dependencies ───────────────────────────────
echo.
echo [2/4] Installing backend dependencies...
cd route-optimizer-backend
call npm install
if %ERRORLEVEL% neq 0 (
    echo  ERROR: npm install failed in route-optimizer-backend
    pause
    exit /b 1
)
echo   [OK] Backend dependencies installed

if not exist ".env" (
    echo   Copying .env.example to .env...
    copy .env.example .env >nul
)

:: ── Step 3: Prisma Setup ────────────────────────────────────────
echo.
echo [3/4] Setting up database (Prisma + Neon cloud DB)...
echo   Generating Prisma client...
call npx prisma generate
if %ERRORLEVEL% neq 0 (
    echo  ERROR: prisma generate failed
    pause
    exit /b 1
)
echo   [OK] Prisma client generated

echo   Running migrations against Neon cloud database...
call npx prisma migrate deploy
if %ERRORLEVEL% neq 0 (
    echo   Trying prisma migrate dev instead...
    call npx prisma migrate dev --name init --skip-seed
    if %ERRORLEVEL% neq 0 (
        echo  ERROR: Database migration failed!
        echo  Check your DATABASE_URL in route-optimizer-backend\.env
        pause
        exit /b 1
    )
)
echo   [OK] Database migrations complete

cd ..

:: ── Step 4: Frontend Dependencies ──────────────────────────────
echo.
echo [4/4] Installing frontend dependencies...
cd "Route Optimizer"
call npm install
if %ERRORLEVEL% neq 0 (
    echo  ERROR: npm install failed in Route Optimizer
    pause
    exit /b 1
)
echo   [OK] Frontend dependencies installed
cd ..

:: ── Done ────────────────────────────────────────────────────────
echo.
echo  ============================================================
echo   [OK] Setup complete! 
echo  ============================================================
echo.
echo   Next step - start the app:
echo.
echo     start.bat
echo.
echo   Then open: http://localhost:5173
echo.
pause
