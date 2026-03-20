@echo off
setlocal EnableDelayedExpansion

:: ============================================================
::  RouteOptimizer - Start All Services
::  NO DOCKER REQUIRED - Uses Neon (PostgreSQL) + Upstash (Redis)
:: ============================================================

title RouteOptimizer - Starting...

echo.
echo  ============================================================
echo   RouteOptimizer - Starting...
echo   Using Neon (cloud DB) + Upstash (cloud Redis) - no Docker!
echo  ============================================================
echo.

:: Check node_modules exist
if not exist "route-optimizer-backend\node_modules" (
    echo  ERROR: Backend not set up yet. Please run setup.bat first.
    pause
    exit /b 1
)

if not exist "Route Optimizer\node_modules" (
    echo  ERROR: Frontend not set up yet. Please run setup.bat first.
    pause
    exit /b 1
)

:: ── Start Backend API ──────────────────────────────────────────
echo  [1/3] Starting Backend API (port 8000)...
start "RouteOptimizer - Backend API" cmd /k "cd /d "%~dp0route-optimizer-backend" && npm run dev"
timeout /t 2 /nobreak >nul

:: ── Start Optimization Worker ──────────────────────────────────
echo  [2/3] Starting Optimization Worker...
start "RouteOptimizer - Worker" cmd /k "cd /d "%~dp0route-optimizer-backend" && npm run worker"
timeout /t 2 /nobreak >nul

:: ── Start Frontend ─────────────────────────────────────────────
echo  [3/3] Starting Frontend (port 5173)...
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
echo    Health:     http://localhost:8000/health
echo.
echo  Three terminal windows have been opened:
echo    - Backend API     (port 8000)
echo    - Worker          (BullMQ optimization jobs)
echo    - Frontend        (port 5173)
echo.
echo  Opening browser...
start http://localhost:5173

echo.
echo  Press any key to close this window (services keep running)...
pause >nul
