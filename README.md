# dev-lab

**dev-lab** is a multi-purpose backend research lab & experimental playground. It serves as a central hub for testing databases (Oracle, PostgreSQL, SQLite, Redis), exploring high-performance algorithms, benchmarking caching architectures, WASM experimentation, and building production-grade proof-of-concepts (POCs).

---

## 🎯 Lab Objectives & Research Areas

- **🗄️ Database Exploration & Gateways**: Deep dives into enterprise databases (Oracle, PostgreSQL, SQLite), query optimizers, schema inspection, and Kysely type-safe dialects.
- **🌳 Tree & Graph Algorithms**: High-performance $O(N)$ multi-level tree builders (e.g. accounting ledger trees, hierarchy aggregators).
- **⚡ Caching & Resilience**: In-Memory LRU, persistent SQLite cache stores, Stale-On-Error fallbacks, connection pooling, and auto-retry mechanics.
- **🔄 Data Synchronization & Tools**: Remote-to-local database cloning, batch streaming, and automated schema migration utilities.
- **🔬 Future Research Modules**: Redis pub/sub & caching, PostgreSQL vector search, WebAssembly (WASM) compute modules, and distributed job queues.

---

## 🚀 Quick Start

1. **Install Dependencies**

   ```bash
   pnpm install
   ```

2. **Configure Environment**

   ```bash
   cp .env.example .env
   # Configured for local Docker infrastructure by default
   ```

3. **Start Local Docker Infrastructure**

   ```bash
   p services:up    # (or: docker compose up -d)
   ```

4. **Sync Remote Database (Optional One-Time Clone)**

   ```bash
   p sync:db
   ```

5. **Start Development Server**
   ```bash
   p dev            # (or: pd)
   ```
   API runs at `http://localhost:8000` (or configured `PORT`).

---

## 🛠️ Active Lab Modules

### 📊 Ledger Tree Builder (`/ledger-tree`)

- `GET /ledger-tree` — Single-pass $O(N)$ hashmap tree builder aggregating accounting hierarchy (Main Group ➔ Group ➔ Subgroup ➔ Account ➔ Subledger).

### 📋 Database Explorer & Metadata (`/tables`)

- `GET /tables` — List schema tables (`?search=emp` or `?details=true`)
- `GET /tables/summary` — Overview statistics & top populated tables
- `GET /tables/:tableName` — Table column definitions, types, and constraints
- `GET /tables/:tableName/data` — Sample data preview (`?limit=10&offset=0`)

### 🏥 System & Diagnostics

- `GET /health` — Service readiness & database connectivity test
- `GET /test-json` — JSON response verification

---

## ⚡ Caching & Resilience Architecture

- **Multi-Driver Cache Engine**: Pluggable In-Memory LRU & Persistent SQLite (`CACHE_DRIVER=sqlite` or `CACHE_DRIVER=memory`).
- **Stale-On-Error Fallback**: Protects against remote network drops by serving the latest cached payload with header `X-Cache: STALE-FALLBACK`.
- **Connection Auto-Retry**: Built-in ping verification and `withDbRetry` helper for transient socket drop recovery.

---

## 🧹 Developer Commands

| Command             | Action                                                       |
| :------------------ | :----------------------------------------------------------- |
| `p dev` _(or `pd`)_ | Start dev server with hot reload (`tsx`)                     |
| `p services:up`     | Start local Docker Compose services (`docker compose up -d`) |
| `p services:down`   | Stop Docker Compose services safely (keeps data volume)      |
| `p services:logs`   | Follow Docker container logs                                 |
| `p sync:db`         | Run Remote-to-Local database synchronizer & clone tool       |
| `p test`            | Run Vitest unit & integration test suite                     |
| `p typecheck`       | Run TypeScript strict check (`tsc --noEmit`)                 |
| `p lint:fix`        | Run ESLint auto-fix & formatting                             |
| `p build`           | Build production bundle (`tsdown`)                           |
