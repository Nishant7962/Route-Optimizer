@echo off
setlocal EnableDelayedExpansion

:: ============================================================
::  RouteOptimizer - The Ultimate One-Click Run Script
::  NO DOCKER REQUIRED - Uses Neon (PostgreSQL) + Upstash (Redis)
:: ============================================================

title RouteOptimizer - One-Click Run Script

echo.
echo  ============================================================
echo   RouteOptimizer - Multi-Truck Delivery Route Planner
echo   NO DOCKER REQUIRED - cloud DB + Redis included
echo  ============================================================
echo.

:: ── Check Prerequisites ───────────────────────────────────────
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo  ERROR: Node.js is not installed!
    echo  Please download it from: https://nodejs.org
    pause
    exit /b 1
)

:: ── Check if First-Time Setup is Needed ───────────────────────
if not exist "route-optimizer-backend\node_modules" (
    echo  [!] First time running: Performing automatic setup...
    echo.
    echo  [1/4] Installing backend dependencies...
    cd route-optimizer-backend
    call npm install --silent
    if %ERRORLEVEL% neq 0 (
        echo  ERROR: Backend npm install failed.
        pause
        exit /b 1
    )
    
    if not exist ".env" (
        echo   Copying .env.example to .env...
        copy .env.example .env >nul
    )

    echo.
    echo  [2/4] Setting up database (Prisma + Neon cloud DB)...
    call npx prisma generate
    call npx prisma migrate deploy
    if %ERRORLEVEL% neq 0 (
        call npx prisma migrate dev --name init --skip-seed
    )
    cd ..

    echo.
    echo  [3/4] Installing frontend dependencies...
    cd "Route Optimizer"
    call npm install --silent
    cd ..
    
    echo.
    echo  [4/4] Setup Complete! Starting application...
    echo.
    timeout /t 2 /nobreak >nul
) else (
    echo  [OK] Setup already complete. Starting the application...
    echo.
)

:: ── Start Backend API ──────────────────────────────────────────
echo  Starting Backend API (port 8000)...
start "RouteOptimizer - Backend API" cmd /k "cd /d "%~dp0route-optimizer-backend" && npm run dev"
timeout /t 2 /nobreak >nul

:: ── Start Optimization Worker ──────────────────────────────────
echo  Starting Background Optimization Worker...
start "RouteOptimizer - Worker" cmd /k "cd /d "%~dp0route-optimizer-backend" && npm run worker"
timeout /t 2 /nobreak >nul

:: ── Start Frontend ─────────────────────────────────────────────
echo  Starting React Frontend (port 5173)...
start "RouteOptimizer - Frontend" cmd /k "cd /d "%~dp0Route Optimizer" && npm run dev"
timeout /t 4 /nobreak >nul

:: ── Open Browser ───────────────────────────────────────────────
echo.
echo  ============================================================
echo   RouteOptimizer is running!
echo  ============================================================
echo.
echo    Frontend:   http://localhost:5173
echo    Backend:    http://localhost:8000/v1
echo.
echo  Three terminal windows have been opened for the services.
echo  Do not close them until you want to stop the application!
echo.
echo  Opening browser...
start http://localhost:5173

echo.
echo  You can safely close this window.
pause >nul
