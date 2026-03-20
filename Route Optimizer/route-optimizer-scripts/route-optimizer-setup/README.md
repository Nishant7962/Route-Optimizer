# 🚚 RouteOptimizer

> Multi-truck delivery route planner with real-time map, WebSocket progress, and Nearest-Neighbour + 2-opt optimization.

![Node](https://img.shields.io/badge/node-20%2B-green.svg)
![React](https://img.shields.io/badge/react-18-61dafb.svg)
![PostgreSQL](https://img.shields.io/badge/postgres-15-336791.svg)
![Redis](https://img.shields.io/badge/redis-7-red.svg)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

---

## ⚡ Quick Start (3 commands)

```bash
git clone https://github.com/YOUR_USERNAME/route-optimizer.git
cd route-optimizer
bash setup.sh
```

Then:
```bash
bash start.sh
```

Open **http://localhost:5173** — that's it.

---

## 📋 Prerequisites

Install these before running setup:

| Tool | Version | Install |
|---|---|---|
| Node.js | 20+ | [nodejs.org](https://nodejs.org) |
| Docker Desktop | Latest | [docker.com](https://docker.com) |
| Git | Any | [git-scm.com](https://git-scm.com) |

> **Docker Desktop must be running** before you execute any script.

---

## 🚀 All Commands

| Command | What it does |
|---|---|
| `bash setup.sh` | **First-time setup** — installs deps, runs migrations, configures env |
| `bash start.sh` | **Start everything** — DB, Redis, API, Worker, React app |
| `bash stop.sh` | **Stop everything** — all processes + Docker services |
| `bash reset.sh` | **Wipe and start fresh** — clears DB, cache, node_modules |

---

## 🏗 What setup.sh Does

```
1. Checks Node 20+, Docker, Git are installed
2. Generates a fresh JWT_SECRET (crypto.randomBytes)
3. Creates server/.env and client/.env from templates
4. Starts PostgreSQL :5432 and Redis :6379 via Docker
5. Installs server/node_modules (npm install)
6. Generates Prisma client (prisma generate)
7. Runs database migrations (prisma migrate dev)
8. Installs client/node_modules (npm install)
9. Prints next steps
```

## 🟢 What start.sh Does

```
1. Verifies setup was run (checks .env files exist)
2. Starts PostgreSQL + Redis containers
3. Starts Express API server on :8000     → logs to .logs/api.log
4. Starts BullMQ optimization worker      → logs to .logs/worker.log
5. Starts React Vite dev server on :5173  → logs to .logs/client.log
6. Auto-opens browser to localhost:5173
```

---

## 🛠 Tech Stack

### Frontend
| | |
|---|---|
| React 18 + Vite | UI framework |
| Leaflet.js | Interactive map, draggable markers |
| Recharts | Analytics charts |
| Socket.IO client | Real-time WebSocket events |
| Tailwind CSS | Dark-themed styling |

### Backend
| | |
|---|---|
| Express 5 (Node.js 20) | REST API |
| Prisma ORM | PostgreSQL access + migrations |
| PostgreSQL 15 | Sessions, stops, trucks, routes |
| Redis 7 | Job queue, geocode cache, pub/sub |
| BullMQ | Async optimization job queue |
| Socket.IO 4 | WebSocket — rooms per session |
| Zod | Request validation |
| pdfkit | PDF export |

---

## 📁 Project Structure

```
route-optimizer/
├── setup.sh              ← Run once: installs everything
├── start.sh              ← Run daily: starts full stack
├── stop.sh               ← Graceful shutdown
├── reset.sh              ← Wipe and start fresh
├── docker-compose.yml    ← PostgreSQL + Redis
│
├── client/               ← React (Vite) — port 5173
│   ├── src/
│   │   ├── components/
│   │   │   ├── MapView.jsx        ← Leaflet map + route polylines
│   │   │   ├── LocationInput.jsx  ← Add delivery stops
│   │   │   ├── TruckPanel.jsx     ← Fleet management
│   │   │   ├── RouteStats.jsx     ← Analytics panel
│   │   │   └── AnimatedRoute.jsx  ← Truck animation
│   │   ├── hooks/
│   │   │   └── useRoute.js        ← API + WebSocket state
│   │   └── pages/
│   │       └── Optimizer.jsx      ← Main dashboard
│   └── package.json
│
└── server/               ← Express API — port 8000
    ├── src/
    │   ├── routers/       ← sessions, stops, trucks, optimize, share
    │   ├── services/
    │   │   ├── optimizer.js    ← VRP + Nearest-Neighbour + 2-opt
    │   │   ├── geocoder.js     ← Nominatim + Redis cache
    │   │   ├── analytics.js    ← Distance/efficiency metrics
    │   │   └── pdfExporter.js  ← Route PDF generation
    │   ├── workers/
    │   │   └── optimizationWorker.js  ← BullMQ job processor
    │   └── core/
    │       └── websocket.js    ← Socket.IO rooms
    └── prisma/
        └── schema.prisma   ← DB models
```

---

## 🔄 How Optimization Works

```
User clicks "Optimize Routes"
         │
         ▼
POST /v1/sessions/:id/optimize
         │
         ▼
BullMQ job enqueued → returns 202 immediately
         │
         ▼
Worker picks up job:
  0%  → Loading stops
  15% → Clustering stops across trucks (k-means)
  40% → Nearest-Neighbour greedy route per truck
  55% → 2-opt improvement pass 1
  75% → 2-opt improvement pass 2
  90% → Calculating analytics
  100%→ Done — emit optimization:completed
         │
         ▼  (via WebSocket to client)
Map updates with colour-coded polylines
Stats panel: 142 km total · 23% saved · 87% efficient
```

---

## 🌐 URLs When Running

| Service | URL |
|---|---|
| App | http://localhost:5173 |
| API | http://localhost:8000/v1 |
| API Docs (Swagger) | http://localhost:8000/docs |
| Prisma Studio | `cd server && npx prisma studio` |

---

## 🔐 Getting a JWT Token (for API testing)

```bash
curl -X POST http://localhost:8000/v1/auth/token \
  -H "Content-Type: application/json" \
  -d '{"clientId": "routeoptimizer-dev"}'
```

Copy the `accessToken` and use it as:
```
Authorization: Bearer eyJhbGci...
```

---

## 📦 Load Sample Data (15 Pune stops)

After creating a session, seed it with real Pune delivery locations:

```bash
curl -X GET http://localhost:8000/v1/sessions/YOUR_SESSION_ID/stops/samples
```

Or just click **Load Sample Stops** in the UI — same endpoint.

---

## 📊 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/v1/sessions` | Create session |
| `GET` | `/v1/sessions/:id` | Get full session |
| `POST` | `/v1/sessions/:id/stops` | Add stop (auto-geocodes) |
| `DELETE` | `/v1/sessions/:id/stops/:sid` | Remove stop |
| `PUT` | `/v1/sessions/:id/stops/reorder` | Drag-drop reorder |
| `PATCH` | `/v1/sessions/:id/trucks/:tid` | Update truck |
| `POST` | `/v1/sessions/:id/optimize` | Start optimization |
| `GET` | `/v1/sessions/:id/optimization/status` | Poll progress |
| `GET` | `/v1/sessions/:id/routes` | Get optimized routes |
| `GET` | `/v1/geocode?address=` | Address → coordinates |
| `POST` | `/v1/sessions/:id/export/pdf` | Download PDF |
| `POST` | `/v1/sessions/:id/share` | Share read-only link |
| `GET` | `/v1/share/:token` | View shared session |

---

## 🔧 Troubleshooting

**"Docker is not running"**
→ Open Docker Desktop and wait for it to fully start, then re-run the script.

**Port 5432 already in use**
→ Stop any local PostgreSQL: `sudo service postgresql stop` (Linux) or stop it in Services (Windows)

**Port 8000 or 5173 already in use**
→ Run `bash stop.sh` to clear all ports, then `bash start.sh`

**Optimization button does nothing**
→ The BullMQ worker must be running. Check: `tail -f .logs/worker.log`
→ If stopped, restart: `cd server && npm run worker`

**"prisma migrate" fails**
→ Ensure Docker containers are up: `docker-compose ps`
→ If postgres is unhealthy: `docker-compose restart postgres`

**Geocoding returns no results**
→ Nominatim requires internet access. Check your connection.
→ Try a more specific address (city + country helps)

---

## 📄 License

MIT © 2026
