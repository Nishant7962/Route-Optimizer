# 🚚 RouteOptimizer

> Multi-truck delivery route planner — React + Leaflet map, real-time WebSocket progress, Nearest-Neighbour + 2-opt optimization engine, PDF export.

![Node](https://img.shields.io/badge/node-20%2B-green.svg)
![React](https://img.shields.io/badge/react-18-61dafb.svg)
![TypeScript](https://img.shields.io/badge/typescript-5-blue.svg)
![PostgreSQL](https://img.shields.io/badge/postgres-15-336791.svg)
![Redis](https://img.shields.io/badge/redis-7-red.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)

---

## ⚡ Quick Start

> Prerequisites: **Node.js 20+**, **Docker Desktop** (running), **Git**

```bash
# 1. Clone both repos into the same folder
git clone https://github.com/YOUR_USERNAME/route-optimizer.git
git clone https://github.com/YOUR_USERNAME/route-optimizer-backend.git

# 2. Go into the frontend repo (scripts live here)
cd route-optimizer

# 3. First-time setup  (~2 min)
bash setup.sh

# 4. Start everything
bash start.sh
```

**Open → http://localhost:5173**

That's it. No manual config, no separate terminals, no env file editing.

---

## 📋 All Commands

| Command | Purpose |
|---|---|
| `bash setup.sh` | **Run once** — installs deps, runs DB migrations, creates .env files |
| `bash start.sh` | **Run daily** — starts Postgres, Redis, API, Worker, React app |
| `bash stop.sh` | Gracefully stops everything |
| `bash logs.sh` | Live tail of API + Worker + React logs |
| `bash get-token.sh` | Get a dev JWT token (auto-copies to clipboard) |
| `bash reset.sh` | Full wipe — DB, cache, node_modules |

---

## 📦 Prerequisites

| Tool | Min Version | Download |
|---|---|---|
| Node.js | 20+ | [nodejs.org](https://nodejs.org) |
| Docker Desktop | Latest | [docker.com](https://docker.com/products/docker-desktop) |
| Git | Any | [git-scm.com](https://git-scm.com) |

> **Docker Desktop must be open and running** before you run any script.

---

## 🗂 Repository Layout

This project is split across two repos that live in the **same parent folder**:

```
parent-folder/
├── route-optimizer/              ← THIS REPO — React frontend
│   ├── setup.sh                  ← Run once
│   ├── start.sh                  ← Run daily
│   ├── stop.sh
│   ├── logs.sh
│   ├── get-token.sh
│   ├── reset.sh
│   └── src/
│       ├── app/
│       │   └── components/
│       │       ├── CenterPanel.tsx     ← Leaflet map + route polylines
│       │       ├── LeftPanel.tsx       ← Stop management + truck fleet
│       │       ├── RightPanel.tsx      ← Analytics charts (Recharts)
│       │       └── ComponentSheet.tsx
│       ├── lib/
│       │   ├── api.ts                  ← Axios REST client
│       │   └── socket.ts               ← Socket.IO client
│       └── styles/
│
└── route-optimizer-backend/      ← Backend repo — Express API
    ├── src/
    │   ├── server.js             ← Entry point (port 8000)
    │   ├── routers/              ← sessions, stops, trucks, optimize, share
    │   ├── services/
    │   │   ├── optimizer.js      ← VRP + Nearest-Neighbour + 2-opt
    │   │   ├── geocoder.js       ← Nominatim + Redis cache
    │   │   ├── analytics.js      ← Distance / efficiency metrics
    │   │   └── pdfExporter.js    ← pdfkit PDF schedule
    │   ├── workers/
    │   │   └── optimizationWorker.js  ← BullMQ async job
    │   └── core/
    │       └── websocket.js      ← Socket.IO rooms
    └── prisma/
        └── schema.prisma         ← DB models
```

---

## 🛠 Tech Stack

### Frontend
| Library | Purpose |
|---|---|
| React 18 + Vite + TypeScript | UI framework |
| Leaflet.js | Interactive map, draggable markers, route polylines |
| Recharts | Distance/efficiency analytics charts |
| Socket.IO client | Real-time WebSocket — optimization progress |
| Tailwind CSS + shadcn/ui | Dark-themed component library |
| Axios | REST API client (`src/lib/api.ts`) |

### Backend
| Library | Purpose |
|---|---|
| Express 5 (Node.js 20) | REST API + middleware |
| Prisma ORM | PostgreSQL access + schema migrations |
| PostgreSQL 15 | Sessions, stops, trucks, routes |
| Redis 7 (ioredis) | Job state, geocode cache (TTL 24h), pub/sub |
| BullMQ | Async optimization job queue |
| Socket.IO 4 | WebSocket server, rooms keyed by session ID |
| Zod | Request body validation |
| jsonwebtoken | JWT auth |
| pdfkit | Route schedule PDF generation |
| Nominatim (OpenStreetMap) | Geocoding — free, no API key needed |

---

## 🔄 How It Works

```
User clicks "Optimize Routes"
        │
        ▼
POST /v1/sessions/:id/optimize
        │  returns 202 immediately
        ▼
BullMQ job enqueued in Redis
        │
        ▼
Worker process picks up job:
  0%  → Loading stops from DB
  15% → k-means geographic clustering (stops → trucks)
  40% → Nearest-Neighbour greedy route per truck
  55% → 2-opt improvement pass 1 (remove crossings)
  75% → 2-opt improvement pass 2 (convergence)
  90% → Analytics calculation
  100%→ Emit optimization:completed via Socket.IO
        │
        ▼  WebSocket pushes result to React
Map redraws with colour-coded polylines per truck
Stats: 142 km · 23% saved · 87% efficiency
```

---

## 🌐 Running Services

After `bash start.sh`:

| Service | URL | Description |
|---|---|---|
| React app | http://localhost:5173 | Main UI |
| Express API | http://localhost:8000/v1 | REST endpoints |
| Swagger docs | http://localhost:8000/docs | Interactive API explorer |
| PostgreSQL | localhost:5432 | Database |
| Redis | localhost:6379 | Cache + queue |

---

## 🔐 API Authentication

All API endpoints require a Bearer JWT. Get one instantly:

```bash
bash get-token.sh
# Token is auto-copied to your clipboard
```

Or manually:
```bash
curl -X POST http://localhost:8000/v1/auth/token \
  -H "Content-Type: application/json" \
  -d '{"clientId": "routeoptimizer-dev"}'
```

Use in requests:
```
Authorization: Bearer eyJhbGci...
```

---

## 📍 Load Sample Data

After the app is running, load 15 real Pune delivery stops:

**Click "Load Sample Stops" in the UI**, or via API:

```bash
TOKEN=$(cat .token)
SESSION_ID="your-session-id-here"

curl http://localhost:8000/v1/sessions/$SESSION_ID/stops/samples \
  -H "Authorization: Bearer $TOKEN"
```

Sample stops include: Shivajinagar, FC Road, Koregaon Park, Viman Nagar, Hadapsar, Kothrud, Hinjewadi, Baner, Aundh, Wakad, Magarpatta, Camp, Deccan, Katraj, Pimpri.

---

## 🔧 Troubleshooting

**"Docker is not running"**
Open Docker Desktop. Wait for the whale icon to stop animating. Then re-run.

**"Backend directory not found"**
Both repos must be in the same parent folder:
```bash
ls ../
# Should show both: route-optimizer/  route-optimizer-backend/
```

**Port 8000 or 5173 already in use**
`bash stop.sh` clears both ports automatically. Or manually:
```bash
lsof -ti:8000 | xargs kill -9
lsof -ti:5173 | xargs kill -9
```

**Optimization button does nothing / hangs**
The BullMQ worker must be running. Check:
```bash
tail -f .logs/worker.log
# Should show: "BullMQ worker connected. Waiting for jobs..."
```
If it's not running: `cd route-optimizer-backend && npm run worker`

**Prisma migration fails**
```bash
docker-compose ps          # Check postgres is healthy
docker-compose restart postgres
cd route-optimizer-backend && npx prisma migrate dev
```

**Geocoding returns no results**
Nominatim needs internet access. Try a more specific address (include city + country).

---

## 📄 License

MIT © 2026
