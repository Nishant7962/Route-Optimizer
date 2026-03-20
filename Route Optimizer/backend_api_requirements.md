# RouteOptimizer — Backend API Requirements

> **Purpose**: Full API specification for the RouteOptimizer UI.  
> Supply this document to your backend developer or AI (Claude Code) to build the server.

---

## 1. Overview

The UI is a **multi-truck delivery route planner** dashboard with three panels:
- **Left Panel** — Manage delivery stops + truck fleet, trigger optimization
- **Center Panel** — Interactive map showing animated routes, live truck positions
- **Right Panel** — Real-time analytics: distance, time, efficiency, comparisons

The backend must provide:
1. **REST API** for CRUD operations and optimization
2. **WebSocket** for real-time truck position + optimization progress updates
3. **Route optimization engine** using Nearest-Neighbour + 2-opt algorithms

---

## 2. Tech Stack Recommendation

| Layer | Recommended |
|---|---|
| Language | Python (FastAPI) or Node.js (Express/Fastify) |
| Database | PostgreSQL (stops, routes, sessions) |
| Cache | Redis (optimization jobs, truck positions) |
| WebSocket | Socket.IO or native WebSocket |
| Queue | Celery (Python) or BullMQ (Node) for async optimization |
| Geocoding | Google Maps Geocoding API or OpenStreetMap Nominatim |

---

## 3. Core Data Models

### 3.1 DeliveryStop
```json
{
  "id": "string (UUID)",
  "session_id": "string (UUID)",
  "address": "string",
  "lat": "float",
  "lng": "float",
  "truck_id": "integer (1–6)",
  "sequence_order": "integer",
  "status": "pending | completed | skipped",
  "created_at": "ISO datetime",
  "updated_at": "ISO datetime"
}
```

### 3.2 Truck
```json
{
  "id": "integer (1–6)",
  "session_id": "string (UUID)",
  "label": "string (e.g. Truck 1)",
  "color_hex": "string (e.g. #F59E0B)",
  "capacity": "integer (optional, number of stops)",
  "current_lat": "float",
  "current_lng": "float",
  "status": "idle | en_route | completed"
}
```

### 3.3 Route (Optimized)
```json
{
  "truck_id": "integer",
  "session_id": "string (UUID)",
  "stop_sequence": ["stop_id_1", "stop_id_2", "..."],
  "total_distance_km": "float",
  "estimated_duration_minutes": "integer",
  "polyline_coords": [
    { "lat": "float", "lng": "float" }
  ],
  "created_at": "ISO datetime"
}
```

### 3.4 OptimizationResult
```json
{
  "session_id": "string",
  "status": "pending | processing | completed | failed",
  "progress_percent": "integer (0–100)",
  "routes": ["Route[]"],
  "analytics": {
    "total_distance_km": "float",
    "total_stops": "integer",
    "total_trucks": "integer",
    "estimated_time_minutes": "integer",
    "efficiency_percent": "float",
    "distance_saved_km": "float",
    "time_saved_minutes": "integer",
    "unoptimized_distance_km": "float",
    "distance_per_truck": [
      { "truck_id": "integer", "km": "float" }
    ],
    "stops_per_truck": [
      { "truck_id": "integer", "count": "integer" }
    ]
  },
  "created_at": "ISO datetime"
}
```

### 3.5 Session
```json
{
  "id": "string (UUID)",
  "name": "string (optional)",
  "depot_lat": "float",
  "depot_lng": "float",
  "depot_address": "string",
  "truck_count": "integer (1–6)",
  "status": "draft | optimizing | optimized",
  "created_at": "ISO datetime"
}
```

---

## 4. REST API Endpoints

**Base URL**: `https://api.routeoptimizer.com/v1`  
**Auth**: Bearer token (JWT) in `Authorization` header  
**Content-Type**: `application/json`

---

### 4.1 Session Management

#### `POST /sessions`
Create a new planning session.

**Request Body:**
```json
{
  "name": "Bengaluru Morning Run",
  "depot_address": "Warehouse, Domlur, Bengaluru",
  "depot_lat": 12.9716,
  "depot_lng": 77.5946,
  "truck_count": 3
}
```

**Response `201`:**
```json
{
  "session_id": "a1b2c3d4-...",
  "status": "draft",
  "created_at": "2026-03-19T08:00:00Z"
}
```

---

#### `GET /sessions/{session_id}`
Get full session state including stops, trucks, and latest optimization result.

**Response `200`:**
```json
{
  "session": { "...Session" },
  "stops": ["...DeliveryStop[]"],
  "trucks": ["...Truck[]"],
  "optimization": { "...OptimizationResult or null" }
}
```

---

#### `PATCH /sessions/{session_id}`
Update session settings (depot, truck count, name).

**Request Body** (all fields optional):
```json
{
  "name": "string",
  "truck_count": 3,
  "depot_lat": 12.9716,
  "depot_lng": 77.5946,
  "depot_address": "string"
}
```

**Response `200`:** Updated `Session` object.

---

#### `DELETE /sessions/{session_id}`
Delete a session and all associated data.

**Response `204`:** Empty.

---

### 4.2 Delivery Stops

#### `GET /sessions/{session_id}/stops`
List all stops in a session.

**Query Params:**
- `truck_id` — filter by truck (optional, integer)
- `status` — filter by status (optional, `pending|completed|skipped`)

**Response `200`:**
```json
{
  "stops": ["...DeliveryStop[]"],
  "total": 12
}
```

---

#### `POST /sessions/{session_id}/stops`
Add a new delivery stop.

**Request Body:**
```json
{
  "address": "21 MG Road, Bengaluru",
  "lat": 12.9741,
  "lng": 77.6195,
  "truck_id": 1
}
```
> **Note:** `lat`/`lng` are optional if `address` is provided — backend should auto-geocode.

**Response `201`:** Created `DeliveryStop` object.

---

#### `PUT /sessions/{session_id}/stops/{stop_id}`
Update a stop (address, lat/lng, truck assignment).

**Request Body** (all optional):
```json
{
  "address": "string",
  "lat": "float",
  "lng": "float",
  "truck_id": "integer",
  "status": "pending | completed | skipped"
}
```

**Response `200`:** Updated `DeliveryStop` object.

---

#### `DELETE /sessions/{session_id}/stops/{stop_id}`
Remove a stop.

**Response `204`:** Empty.

---

#### `PUT /sessions/{session_id}/stops/reorder`
Reorder stops (drag-and-drop from UI).

**Request Body:**
```json
{
  "stop_ids": ["uuid1", "uuid2", "uuid3", "...ordered list of all stop IDs"]
}
```

**Response `200`:**
```json
{ "message": "Reorder successful", "updated_count": 12 }
```

---

### 4.3 Truck Fleet

#### `GET /sessions/{session_id}/trucks`
List all trucks for a session.

**Response `200`:**
```json
{
  "trucks": ["...Truck[]"]
}
```

---

#### `PATCH /sessions/{session_id}/trucks/{truck_id}`
Update truck settings (label, capacity, status).

**Request Body:**
```json
{
  "label": "Truck 1",
  "capacity": 5,
  "status": "idle | en_route | completed"
}
```

**Response `200`:** Updated [Truck](file:///d:/Knowella_Projects/Route%20Optimizer/src/app/components/ComponentSheet.tsx#47-68) object.

---

### 4.4 Geocoding (Address → Coordinates)

#### `GET /geocode`
Convert an address string to lat/lng coordinates.

**Query Params:**
- `address` — string, required

**Response `200`:**
```json
{
  "address": "21 MG Road, Bengaluru, Karnataka, India",
  "lat": 12.9741,
  "lng": 77.6195,
  "formatted_address": "21 MG Rd, Craig Park Layout, Ashok Nagar, Bengaluru"
}
```

**Response `404`:**
```json
{ "error": "Address not found", "code": "GEOCODE_NOT_FOUND" }
```

---

#### `GET /reverse-geocode`
Convert lat/lng to a human-readable address (for map click events).

**Query Params:**
- `lat` — float, required
- `lng` — float, required

**Response `200`:**
```json
{
  "address": "21 MG Rd, Bengaluru, Karnataka 560001",
  "lat": 12.9741,
  "lng": 77.6195
}
```

---

### 4.5 Route Optimization ⚡ (Core Feature)

#### `POST /sessions/{session_id}/optimize`
Trigger route optimization. This is an **async job** — it returns immediately with a job ID, and progress is streamed via WebSocket.

**Request Body:**
```json
{
  "algorithm": "nearest_neighbour_2opt",
  "truck_count": 3,
  "depot_lat": 12.9716,
  "depot_lng": 77.5946,
  "max_stops_per_truck": null,
  "optimization_goal": "minimize_total_distance"
}
```

**Optimization Goals (enum):**
- `minimize_total_distance` — minimize sum of all truck distances (default)
- `minimize_max_truck_distance` — balance load across trucks
- `minimize_time` — use estimated travel times

**Algorithm (enum):**
- `nearest_neighbour` — fast greedy heuristic
- `nearest_neighbour_2opt` — greedy + 2-opt local search improvement (default)
- `nearest_neighbour_3opt` — more thorough improvement (slower)

**Response `202` (Accepted):**
```json
{
  "job_id": "job-uuid-...",
  "session_id": "session-uuid-...",
  "status": "pending",
  "estimated_duration_seconds": 3,
  "poll_url": "/sessions/{session_id}/optimization/status"
}
```

---

#### `GET /sessions/{session_id}/optimization/status`
Poll optimization job status (alternative to WebSocket).

**Response `200`:**
```json
{
  "job_id": "job-uuid",
  "status": "pending | processing | completed | failed",
  "progress_percent": 65,
  "message": "Running 2-opt improvement pass 2/3...",
  "result": "OptimizationResult or null (populated when completed)"
}
```

---

#### `GET /sessions/{session_id}/routes`
Get the full optimized routes after completion.

**Response `200`:**
```json
{
  "session_id": "...",
  "optimization_id": "...",
  "routes": [
    {
      "truck_id": 1,
      "truck_label": "Truck 1",
      "color_hex": "#F59E0B",
      "total_distance_km": 48.2,
      "estimated_duration_minutes": 91,
      "stop_sequence": [
        {
          "order": 1,
          "stop_id": "uuid",
          "address": "21 MG Road, Bengaluru",
          "lat": 12.9741,
          "lng": 77.6195,
          "arrival_estimate": "2026-03-19T09:15:00Z"
        }
      ],
      "polyline_coords": [
        { "lat": 12.9716, "lng": 77.5946 },
        { "lat": 12.9741, "lng": 77.6195 }
      ]
    }
  ],
  "analytics": { "...OptimizationResult.analytics" }
}
```

---

### 4.6 Export & Sharing

#### `POST /sessions/{session_id}/export/pdf`
Generate a PDF report of the optimized routes.

**Request Body:**
```json
{
  "include_map": true,
  "include_stop_details": true,
  "include_analytics": true
}
```

**Response `200`:**
- `Content-Type: application/pdf`
- `Content-Disposition: attachment; filename="routes-2026-03-19.pdf"`
- Binary PDF stream

---

#### `POST /sessions/{session_id}/share`
Generate a shareable (read-only) link to this session's routes.

**Request Body:**
```json
{
  "expires_in_hours": 24
}
```

**Response `201`:**
```json
{
  "share_token": "tok_abc123xyz",
  "share_url": "https://routeoptimizer.com/share/tok_abc123xyz",
  "expires_at": "2026-03-20T14:00:00Z"
}
```

---

#### `GET /share/{share_token}`
Public (no auth) endpoint to view a shared session (read-only).

**Response `200`:** Full session data (stops, routes, analytics). `403` if expired.

---

## 5. Real-Time WebSocket Events

**Connection URL**: `wss://api.routeoptimizer.com/ws?session_id={session_id}&token={jwt}`

---

### 5.1 Server → Client Events

#### `optimization:progress`
Fired during optimization job execution.
```json
{
  "event": "optimization:progress",
  "data": {
    "job_id": "job-uuid",
    "progress_percent": 45,
    "phase": "nearest_neighbour | 2opt_pass_1 | 2opt_pass_2 | finalizing",
    "message": "Running 2-opt improvement...",
    "partial_routes": null
  }
}
```

#### `optimization:completed`
Fired when optimization finishes. Contains the full result.
```json
{
  "event": "optimization:completed",
  "data": {
    "job_id": "job-uuid",
    "result": { "...OptimizationResult (full)" }
  }
}
```

#### `optimization:failed`
Fired if optimization fails.
```json
{
  "event": "optimization:failed",
  "data": {
    "job_id": "job-uuid",
    "error": "Insufficient stops to form valid routes",
    "code": "OPT_INSUFFICIENT_STOPS"
  }
}
```

#### `truck:position_update`
Live truck GPS position update (for real-time tracking mode).
```json
{
  "event": "truck:position_update",
  "data": {
    "truck_id": 2,
    "lat": 12.9801,
    "lng": 77.6401,
    "speed_kmh": 32.4,
    "current_stop_index": 3,
    "next_stop_id": "stop-uuid",
    "eta_minutes": 7
  }
}
```

#### `stop:status_updated`
When a delivery stop is marked complete by the driver.
```json
{
  "event": "stop:status_updated",
  "data": {
    "stop_id": "uuid",
    "truck_id": 2,
    "status": "completed",
    "completed_at": "2026-03-19T10:22:00Z"
  }
}
```

#### `analytics:updated`
Real-time analytics refresh (fires after each stop completion).
```json
{
  "event": "analytics:updated",
  "data": {
    "total_distance_remaining_km": 98.4,
    "stops_completed": 5,
    "stops_remaining": 7,
    "efficiency_percent": 91.2,
    "trucks_completed": 0
  }
}
```

---

### 5.2 Client → Server Events

#### `stop:mark_complete`
Driver marks a stop as delivered.
```json
{
  "event": "stop:mark_complete",
  "data": {
    "stop_id": "uuid",
    "truck_id": 2
  }
}
```

#### `truck:position_report`
Driver app reports current GPS position.
```json
{
  "event": "truck:position_report",
  "data": {
    "truck_id": 2,
    "lat": 12.9801,
    "lng": 77.6401,
    "speed_kmh": 32.4
  }
}
```

---

## 6. Algorithm Specification

### 6.1 Input
- **Depot**: Single origin/destination point (lat/lng)
- **Stops**: List of N delivery points (lat/lng + address)
- **Trucks**: K vehicles (K = 1 to 6)
- **Constraint**: Each stop assigned to exactly one truck

### 6.2 Distance Matrix
- Compute an N×N Euclidean or Haversine distance matrix for all stops + depot
- For production: use OSRM or Google Maps Distance Matrix API for real road distances

### 6.3 Phase 1 — Nearest-Neighbour Heuristic
```
For each truck k:
  1. Start at depot
  2. Greedily pick the nearest unvisited stop
  3. Repeat until all stops assigned
  4. Return to depot
  
Variation: Cluster stops first (k-means by geographic proximity), 
then apply nearest-neighbour per cluster/truck
```

### 6.4 Phase 2 — 2-opt Improvement
```
For each truck route:
  For i in range(1, len(route)-1):
    For j in range(i+1, len(route)):
      If reversing segment [i..j] reduces total distance:
        Apply the reversal (swap)
  Repeat until no improvement found (convergence)
```

### 6.5 Analytics Calculated by Backend
| Metric | Formula |
|---|---|
| `total_distance_km` | Sum of all truck route distances |
| `efficiency_percent` | [(1 - optimized/unoptimized) * 100 + baseline](file:///d:/Knowella_Projects/Route%20Optimizer/src/app/components/LeftPanel.tsx#225-226) |
| `unoptimized_distance_km` | Naive sequential assignment distance |
| `distance_saved_km` | `unoptimized - optimized` |
| `estimated_time_minutes` | [(distance_km / avg_speed_kmh) * 60](file:///d:/Knowella_Projects/Route%20Optimizer/src/app/components/LeftPanel.tsx#225-226) (avg speed = 30 km/h default) |
| `stops_per_truck` | Count of stops assigned to each truck |
| `distance_per_truck` | Sum of route distance per truck |

---

## 7. Error Response Format

All error responses use this standard shape:
```json
{
  "error": "Human-readable message",
  "code": "MACHINE_READABLE_CODE",
  "details": {}
}
```

**Standard error codes:**

| Code | HTTP | Description |
|---|---|---|
| `SESSION_NOT_FOUND` | 404 | Session ID doesn't exist |
| `STOP_NOT_FOUND` | 404 | Stop ID doesn't exist |
| `OPT_INSUFFICIENT_STOPS` | 422 | Need ≥ 2 stops to optimize |
| `OPT_JOB_ALREADY_RUNNING` | 409 | Another optimization in progress |
| `GEOCODE_NOT_FOUND` | 404 | Address couldn't be geocoded |
| `SHARE_TOKEN_EXPIRED` | 403 | Share link has expired |
| `INVALID_TRUCK_COUNT` | 422 | Truck count must be 1–6 |
| `UNAUTHORIZED` | 401 | Missing/invalid JWT token |
| `RATE_LIMITED` | 429 | Too many requests |

---

## 8. API Endpoints Summary Table

| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/sessions` | Create session | ✅ |
| `GET` | `/sessions/{id}` | Get session state | ✅ |
| `PATCH` | `/sessions/{id}` | Update session | ✅ |
| `DELETE` | `/sessions/{id}` | Delete session | ✅ |
| `GET` | `/sessions/{id}/stops` | List stops | ✅ |
| `POST` | `/sessions/{id}/stops` | Add stop | ✅ |
| `PUT` | `/sessions/{id}/stops/{stopId}` | Update stop | ✅ |
| `DELETE` | `/sessions/{id}/stops/{stopId}` | Delete stop | ✅ |
| `PUT` | `/sessions/{id}/stops/reorder` | Reorder stops | ✅ |
| `GET` | `/sessions/{id}/trucks` | List trucks | ✅ |
| `PATCH` | `/sessions/{id}/trucks/{truckId}` | Update truck | ✅ |
| `GET` | `/geocode` | Address → coords | ✅ |
| `GET` | `/reverse-geocode` | Coords → address | ✅ |
| `POST` | `/sessions/{id}/optimize` | Start optimization | ✅ |
| `GET` | `/sessions/{id}/optimization/status` | Poll job status | ✅ |
| `GET` | `/sessions/{id}/routes` | Get optimized routes | ✅ |
| `POST` | `/sessions/{id}/export/pdf` | Export PDF | ✅ |
| `POST` | `/sessions/{id}/share` | Generate share link | ✅ |
| `GET` | `/share/{token}` | View shared session | ❌ Public |
| `WS` | `/ws?session_id&token` | Real-time events | ✅ |

---

## 9. UI ↔ API Integration Map

| UI Action | API Call |
|---|---|
| App loads / new session | `POST /sessions` |
| User types address in Add Stop form | `GET /geocode?address=...` |
| User clicks map to place stop | `GET /reverse-geocode?lat=&lng=` |
| User clicks "+ Add Stop" | `POST /sessions/{id}/stops` |
| User drags stop to reorder | `PUT /sessions/{id}/stops/reorder` |
| User clicks trash icon on stop | `DELETE /sessions/{id}/stops/{stopId}` |
| User changes truck count (-/+) | `PATCH /sessions/{id}` with `truck_count` |
| User clicks "Optimize Routes" button | `POST /sessions/{id}/optimize` |
| Optimization spinner (3s) | Listen WebSocket `optimization:progress` |
| Optimization success (confetti) | WebSocket `optimization:completed` → update map + analytics |
| Right panel stats cards | `GET /sessions/{id}/optimization/status` on complete |
| "Export PDF" button | `POST /sessions/{id}/export/pdf` |
| "Share Route" button | `POST /sessions/{id}/share` |
| Real-time truck positions on map | WebSocket `truck:position_update` |
| Bottom animation bar timeline | WebSocket `stop:status_updated` |

---

## 10. Claude Code Prompt

Copy the following prompt and give it to Claude Code along with this document:

---

> **Prompt for Claude Code:**
>
> Build a RESTful backend API for a multi-truck delivery route optimizer. Use the attached API requirements document as the complete specification.
>
> **Tech stack:**  
> - FastAPI (Python 3.11+) with `uvicorn`  
> - PostgreSQL database with SQLAlchemy ORM + Alembic migrations  
> - Redis for job queuing and WebSocket pub/sub  
> - Celery for async optimization jobs  
> - Socket.IO for WebSocket events  
> - JWT authentication via `python-jose`
>
> **Must implement:**
> 1. All REST endpoints in Section 8 with the exact request/response schemas from Section 4
> 2. WebSocket events (Section 5) using Socket.IO rooms keyed by `session_id`
> 3. The optimization engine (Section 6) — Nearest-Neighbour + 2-opt — as a Celery async task that emits progress events every 10% via Socket.IO
> 4. Geocoding via OpenStreetMap Nominatim (free, no API key needed) with result caching in Redis (TTL 24h)
> 5. Haversine distance function for calculating distances between lat/lng points
> 6. All error codes from Section 7 returned as `{"error": "...", "code": "...", "details": {}}` 
> 7. CORS enabled for `http://localhost:5173` and `http://localhost:5174` (the Vite dev server)
> 8. Auto-create 3 default trucks when a session is created (colors: `#F59E0B`, `#60A5FA`, `#F87171`)
> 9. Swagger/OpenAPI docs auto-generated at `/docs`
>
> Create a complete project structure with:
> - `main.py` — app entry point
> - `routers/` — one file per resource (sessions, stops, trucks, geocode, optimize, share)
> - `models/` — SQLAlchemy models
> - `schemas/` — Pydantic request/response schemas
> - `services/` — business logic (optimizer.py, geocoder.py, pdf_exporter.py)
> - `workers/` — Celery tasks
> - `core/` — config, database, auth, websocket
> - `alembic/` — migrations
> - `requirements.txt` and `docker-compose.yml`
