.PHONY: setup start stop reset logs help

help:
	@echo ""
	@echo "  RouteOptimizer — Available commands:"
	@echo ""
	@echo "  make setup   → First-time setup (run once)"
	@echo "  make start   → Start full stack"
	@echo "  make stop    → Stop all services"
	@echo "  make reset   → Wipe everything and start fresh"
	@echo "  make logs    → Tail all logs"
	@echo ""

setup:
	bash setup.sh

start:
	bash start.sh

stop:
	bash stop.sh

reset:
	bash reset.sh

logs:
	@echo "Tailing all logs (Ctrl+C to exit)..."
	@mkdir -p .logs
	@tail -f .logs/api.log .logs/worker.log .logs/client.log 2>/dev/null || echo "No logs yet. Run: make start"
