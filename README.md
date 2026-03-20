# 🚚 RouteOptimizer — Multi-Truck Delivery Route Planner

> **No Docker, No Local Database Setup Required!**
> This project uses **Neon** (cloud PostgreSQL) and **Upstash** (cloud Redis) — just clone and run.

---
## Screenshot
<img width="1919" height="912" alt="image" src="https://github.com/user-attachments/assets/d8c3291c-4e01-4d21-941b-91f6ba2dc306" />

## ✅ Prerequisites

Only two things needed:
- [Node.js 18+](https://nodejs.org) — `node --version` to verify
- [npm](https://nodejs.org) — comes bundled with Node.js

That's it. No Docker. No PostgreSQL. No Redis.

---

## 🚀 Quick Start (3 Steps)

### Step 1 — Clone the repo

```bash
git clone <your-repo-url>
cd "Route Optimizer Complete project"
```

### Step 2 — Run the App

**Windows (Command Prompt or PowerShell):**
```bat
run.bat
```

**macOS / Linux / Git Bash:**
```bash
bash run.sh
```

> **Note:** The script will automatically detect if it's the first time you're running the project. If so, it will silently install all dependencies, copy the required cloud environment variables, and run the database modifications before starting the app.

Then open **http://localhost:5173** in your browser. 🎉

---

## 🏗️ Project Structure

```
Route Optimizer Complete project/
├── Route Optimizer/              ← Frontend (React + Vite + TailwindCSS)
│   └── src/
└── route-optimizer-backend/      ← Backend (Node.js + Express + Prisma + BullMQ)
    ├── src/
    │   ├── core/           Redis, WebSocket, auth, config
    │   ├── routers/        REST API endpoints
    │   ├── services/       Optimization engine, analytics
    │   └── workers/        BullMQ optimization background worker
    └── prisma/             Database schema + migrations
```

---

## 🛠️ Manual Start (3 terminals)

If you prefer to start each service manually:

```bash
# Terminal 1 — Backend API (port 8000)
cd route-optimizer-backend
npm run dev

# Terminal 2 — Background optimization worker
cd route-optimizer-backend
npm run worker

# Terminal 3 — Frontend (port 5173)
cd "Route Optimizer"
npm run dev
```

---

## 🌍 Cloud Services Used

| Service | Provider | Purpose |
|---|---|---|
| PostgreSQL | [Neon](https://neon.tech) | Stores sessions, stops, trucks, routes |
| Redis | [Upstash](https://upstash.com) | BullMQ job queue for optimization |

Both are **free-tier** cloud services — no credit card needed.

---

## 🔗 API

- **Backend API:** http://localhost:8000/v1
- **Health Check:** http://localhost:8000/health
- **WebSocket:** ws://localhost:8000
