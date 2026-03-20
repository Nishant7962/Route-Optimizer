#!/bin/bash

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

echo ""
echo -e "${BLUE}${BOLD}▶ Stopping RouteOptimizer...${NC}"
echo ""

# Kill Node processes
for pidfile in .pids/api.pid .pids/worker.pid .pids/client.pid; do
  if [ -f "$pidfile" ]; then
    PID=$(cat $pidfile)
    if kill -0 $PID 2>/dev/null; then
      kill $PID 2>/dev/null
      echo -e "${GREEN}✔  Stopped $(basename $pidfile .pid)${NC}"
    fi
    rm -f $pidfile
  fi
done

# Also kill by port in case PIDs drifted
lsof -ti:8000 | xargs kill -9 2>/dev/null && echo -e "${GREEN}✔  Cleared port 8000${NC}" || true
lsof -ti:5173 | xargs kill -9 2>/dev/null && echo -e "${GREEN}✔  Cleared port 5173${NC}" || true

# Stop Docker
echo ""
docker-compose stop postgres redis
echo -e "${GREEN}✔  PostgreSQL and Redis stopped${NC}"

echo ""
echo -e "${GREEN}${BOLD}  All services stopped.${NC}"
echo -e "  ${CYAN}Data is preserved. Run bash start.sh to restart.${NC}"
echo ""
