# RouteOptimizer Backend

Production-ready multi-truck delivery route optimizer API built with Node.js 20, Express 5, Prisma, BullMQ, and Socket.IO.

> **No Docker Required!**
> This project uses **Neon** (cloud PostgreSQL) and **Upstash** (cloud Redis).
> Just clone, install, and run — no local database setup needed.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Generate Prisma client
npx prisma generate

# 3. Run database migrations (connects to Neon automatically)
npx prisma migrate deploy

# 4. Start API server (Terminal 1)
npm run dev

# 5. Start BullMQ optimization worker (Terminal 2)
npm run worker
```

API is now available at **http://localhost:8000**

## Environment Variables

The `.env` file is pre-configured with cloud services:

| Variable | Value |
|---|---|
| `DATABASE_URL` | Neon (cloud PostgreSQL) — pre-configured |
| `REDIS_URL` | Upstash (cloud Redis) — pre-configured |
| `JWT_SECRET` | Change in production! |
| `PORT` | 8000 (default) |

> No changes to `.env` are needed to run locally after cloning.

## Get a Dev JWT Token

```bash
curl -X POST http://localhost:8000/v1/auth/token \
  -H "Content-Type: application/json" \
  -d '{"clientId":"routeoptimizer-dev"}'
```

Copy the `accessToken` — use as `Authorization: Bearer <token>` in all subsequent requests.

## Create a Session + Load Sample Stops

```bash
# Create session
SESSION=$(curl -s -X POST http://localhost:8000/v1/sessions \
  -H "Authorization: Bearer <YOUR_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"depotAddress":"Pune Railway Station","depotLat":18.5281,"depotLng":73.8745,"truckCount":3}' \
  | jq -r '.sessionId')

# Load 15 sample Pune stops
curl http://localhost:8000/v1/sessions/$SESSION/stops/samples

# Optimize
curl -X POST http://localhost:8000/v1/sessions/$SESSION/optimize \
  -H "Authorization: Bearer <YOUR_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"algorithm":"nearest_neighbour_2opt","truckCount":3,"depotLat":18.5281,"depotLng":73.8745,"optimizationGoal":"minimize_total_distance"}'
```

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/v1/auth/token` | Get dev JWT |
| POST | `/v1/sessions` | Create session |
| GET | `/v1/sessions/:id` | Get session state |
| PATCH | `/v1/sessions/:id` | Update session |
| DELETE | `/v1/sessions/:id` | Delete session |
| GET | `/v1/sessions/:id/stops` | List stops |
| POST | `/v1/sessions/:id/stops` | Add stop (auto-geocodes) |
| PUT | `/v1/sessions/:id/stops/:stopId` | Update stop |
| DELETE | `/v1/sessions/:id/stops/:stopId` | Delete stop |
| PUT | `/v1/sessions/:id/stops/reorder` | Reorder stops |
| GET | `/v1/sessions/:id/stops/samples` | Load 15 Pune demo stops |
| GET | `/v1/sessions/:id/trucks` | List trucks |
| PATCH | `/v1/sessions/:id/trucks/:truckId` | Update truck |
| GET | `/v1/geocode?address=` | Address → coords |
| GET | `/v1/reverse-geocode?lat=&lng=` | Coords → address |
| POST | `/v1/sessions/:id/optimize` | Start optimization job |
| GET | `/v1/sessions/:id/optimization/status` | Poll job status |
| GET | `/v1/sessions/:id/routes` | Get optimized routes |
| POST | `/v1/sessions/:id/export/pdf` | Export PDF |
| POST | `/v1/sessions/:id/share` | Generate share link |
| GET | `/v1/share/:token` | View shared session (public) |
| WS | `ws://localhost:8000` | Real-time Socket.IO events |

## WebSocket Events

Connect: `io('http://localhost:8000', { auth: { token }, query: { sessionId } })`

**Server → Client:**
- `optimization:progress` — `{ progressPercent, phase, message }`
- `optimization:completed` — `{ result: { routes, analytics } }`
- `optimization:failed` — `{ error, code }`
- `truck:position_update` — `{ truckId, lat, lng, speedKmh, etaMinutes }`
- `stop:status_updated` — `{ stopId, truckId, status, completedAt }`
- `analytics:updated` — `{ stopsCompleted, stopsRemaining, efficiencyPercent }`
