#!/bin/bash

# ============================================================
#  RouteOptimizer — Root setup script (macOS / Linux / Git Bash)
#  Delegates to the full setup script
# ============================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
bash "$SCRIPT_DIR/Route Optimizer/files (1)/setup.sh"
