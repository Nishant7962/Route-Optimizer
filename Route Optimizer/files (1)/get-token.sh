#!/bin/bash

# ============================================================
#  RouteOptimizer — Get Dev JWT Token
#  Fetches a 24h token and copies it to clipboard
# ============================================================

GREEN='\033[0;32m'
RED='\033[0;31m'
CYAN='\033[0;36m'
YELLOW='\033[1;33m'
BOLD='\033[1m'
NC='\033[0m'

# Check API is running
if ! curl -s http://localhost:8000 &>/dev/null && \
   ! curl -s http://localhost:8000/v1 &>/dev/null; then
  echo -e "\n${RED}✖  API server is not running.${NC}"
  echo -e "   Start it first: ${CYAN}bash start.sh${NC}\n"
  exit 1
fi

echo -e "\n${CYAN}${BOLD}  Fetching dev JWT token...${NC}\n"

RESPONSE=$(curl -s -X POST http://localhost:8000/v1/auth/token \
  -H "Content-Type: application/json" \
  -d '{"clientId": "routeoptimizer-dev"}')

# Extract token
TOKEN=$(echo "$RESPONSE" | node -e "
  let d='';
  process.stdin.on('data',c=>d+=c);
  process.stdin.on('end',()=>{
    try { console.log(JSON.parse(d).accessToken || ''); }
    catch(e) { console.log(''); }
  });
" 2>/dev/null)

if [ -z "$TOKEN" ]; then
  echo -e "${RED}✖  Could not get token. Raw response:${NC}"
  echo "$RESPONSE"
  exit 1
fi

echo -e "  ${GREEN}✔  Token received (valid 24h)${NC}"
echo ""
echo -e "  ${BOLD}Token:${NC}"
echo -e "  ${CYAN}$TOKEN${NC}"
echo ""

# Try to copy to clipboard
if command -v pbcopy &>/dev/null; then
  echo "$TOKEN" | pbcopy
  echo -e "  ${GREEN}✔  Copied to clipboard (macOS)${NC}"
elif command -v xclip &>/dev/null; then
  echo "$TOKEN" | xclip -selection clipboard
  echo -e "  ${GREEN}✔  Copied to clipboard (Linux)${NC}"
elif command -v clip &>/dev/null; then
  echo "$TOKEN" | clip
  echo -e "  ${GREEN}✔  Copied to clipboard (Windows)${NC}"
fi

echo ""
echo -e "  ${BOLD}Use in API requests:${NC}"
echo -e "  ${CYAN}Authorization: Bearer $TOKEN${NC}"
echo ""
echo -e "  ${BOLD}Test it:${NC}"
echo -e "  ${CYAN}curl http://localhost:8000/v1/sessions \\${NC}"
echo -e "  ${CYAN}  -H \"Authorization: Bearer \$TOKEN\"${NC}"
echo ""

# Save to .token file for convenience
echo "$TOKEN" > "$(dirname "${BASH_SOURCE[0]}")/.token"
echo -e "  Also saved to: ${CYAN}.token${NC}  (gitignored)"
echo ""
