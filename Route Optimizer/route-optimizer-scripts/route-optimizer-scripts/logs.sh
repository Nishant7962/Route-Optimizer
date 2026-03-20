#!/bin/bash

# ============================================================
#  RouteOptimizer — Live Log Viewer
#  Shows logs from API, Worker, and React client together
# ============================================================

CYAN='\033[0;36m'
BLUE='\033[0;34m'
BOLD='\033[1m'
NC='\033[0m'

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_DIR="$SCRIPT_DIR/.logs"

mkdir -p "$LOG_DIR"
touch "$LOG_DIR/api.log" "$LOG_DIR/worker.log" "$LOG_DIR/client.log" 2>/dev/null

echo -e "\n${BLUE}${BOLD}  RouteOptimizer — Live Logs${NC}"
echo -e "  ${CYAN}Ctrl+C to stop watching${NC}\n"
echo -e "  Watching:"
echo -e "  ${CYAN}$LOG_DIR/api.log${NC}     ← Express API"
echo -e "  ${CYAN}$LOG_DIR/worker.log${NC}  ← BullMQ optimizer"
echo -e "  ${CYAN}$LOG_DIR/client.log${NC}  ← Vite React app"
echo -e "\n  ─────────────────────────────────────────────\n"

# Tail all three with labels
tail -f \
  "$LOG_DIR/api.log" \
  "$LOG_DIR/worker.log" \
  "$LOG_DIR/client.log" \
  2>/dev/null

# If tail -f with multiple files isn't supported (some shells)
# fallback:
# while true; do
#   echo "=== API ===" && tail -20 "$LOG_DIR/api.log"
#   echo "=== WORKER ===" && tail -20 "$LOG_DIR/worker.log"
#   sleep 3
# done
