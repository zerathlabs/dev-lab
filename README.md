# dev-lab

**dev-lab** is a multi-purpose research sandbox and monorepo workspace for testing databases (Oracle, PostgreSQL, SQLite, Redis), exploring high-performance algorithms, benchmarking caching architectures, WASM experimentation, and building production-grade proof-of-concepts (POCs).

---

## 📁 Workspace Architecture

```text
dev-lab/
├── docker-compose.yml              # Centralized Docker infrastructure (with service profiles)
├── pnpm-workspace.yaml             # pnpm workspace definition
├── package.json                    # Monorepo root orchestrator
├── tsconfig.json                   # Shared TypeScript base config
├── Makefile                        # Root developer shortcuts
│
└── labs/                           # Isolated sandboxes & experiments
    ├── oracle-ledger/              # 🏛️ Express + Oracle DB + Kysely ledger tree API
    │   ├── src/
    │   ├── tests/
    │   ├── requests/
    │   ├── .env
    │   └── package.json            # @dev-lab/oracle-ledger
    │
    ├── drizzle-postgres/           # 🚀 (Future) Postgres + Drizzle ORM lab
    ├── graphql-yoga/               # 🚀 (Future) GraphQL / Apollo / Yoga lab
    └── rust-core/                  # 🦀 (Future) Rust / WASM compute engine
```

---

## 🎯 Active & Future Lab Modules

- **🏛️ `labs/oracle-ledger`**:
  - Express.js API with Oracle Database & Kysely query dialect.
  - $O(N)$ single-pass Hash Map tree builder aggregating multi-level accounting hierarchies (`/ledger-tree`).
  - Persistent SQLite & in-memory caching layer with Stale-On-Error resilience.
  - Automated Remote-to-Local streaming clone tool (`p sync:db`).
- **🚀 `labs/drizzle-postgres`** _(Planned)_: PostgreSQL relational querying, Drizzle ORM, and pgvector testing.
- **⚡ `labs/graphql-yoga`** _(Planned)_: Schema-first & code-first GraphQL server experiments.
- **🦀 `labs/rust-core`** _(Planned)_: High-throughput Rust algorithms and WebAssembly (WASM) modules.

---

## 🚀 Quick Start

1. **Install Dependencies (Workspace)**

   ```bash
   pnpm install
   ```

2. **Start Local Docker Infrastructure**

   ```bash
   p services:up    # (or: docker compose up -d)
   ```

3. **Sync Remote Oracle Database (One-Time Clone)**

   ```bash
   p sync:db
   ```

4. **Start Development Server**
   ```bash
   p dev            # (or: pd)
   ```
   The active lab (`labs/oracle-ledger`) will start on `http://localhost:8000`.

---

## 🛠️ How to Add a New Lab

Creating a new isolated experiment in `dev-lab` is as simple as creating a folder in `labs/`:

1. Create directory `labs/my-new-lab/`
2. Initialize with its own `package.json` (or `Cargo.toml` for Rust):
   ```json
   {
     "name": "@dev-lab/my-new-lab",
     "type": "module",
     "private": true,
     "scripts": {
       "dev": "tsx watch src/index.ts",
       "test": "vitest run"
     }
   }
   ```
3. Run `pnpm install` from root.
4. Run your lab directly: `pnpm --filter @dev-lab/my-new-lab dev`

---

## 🧹 Developer Commands

| Command             | Action                                                                  |
| :------------------ | :---------------------------------------------------------------------- |
| `p dev` _(or `pd`)_ | Start default active lab (`@dev-lab/oracle-ledger`) with hot reload     |
| `p services:up`     | Start local Docker Compose services (`docker compose up -d`)            |
| `p services:down`   | Stop Docker Compose services safely (keeps data volume)                 |
| `p services:logs`   | Follow Docker container logs                                            |
| `p sync:db`         | Run Remote-to-Local Oracle DB synchronizer & clone tool                 |
| `p test`            | Run test suite across all workspace packages (`pnpm -r test`)           |
| `p typecheck`       | Run strict TypeScript type check across workspace (`pnpm -r typecheck`) |
| `p build`           | Build production bundles across workspace (`pnpm -r build`)             |
| `p lint:fix`        | Run ESLint auto-fix across all workspace files                          |
