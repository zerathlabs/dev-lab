# dev-lab

**dev-lab** is a multi-purpose research sandbox and monorepo workspace for testing databases (Oracle, PostgreSQL, SQLite, Redis), exploring high-performance algorithms, benchmarking caching architectures, WASM experimentation, and building production-grade proof-of-concepts (POCs).

---

## 📁 Workspace Architecture

```text
dev-lab/
├── docker-compose.yml              # Centralized Docker infrastructure (Oracle, PostgreSQL, Redis)
├── pnpm-workspace.yaml             # pnpm workspace definition (labs/*, packages/*)
├── package.json                    # Monorepo root orchestrator
├── tsconfig.json                   # Shared TypeScript base config
├── Makefile                        # Root developer shortcuts
│
├── packages/                       # 📦 Shared core packages
│   └── db/                         # Multi-Dialect Kysely DB (@dev-lab/db)
│       ├── src/
│       │   ├── oracle/             # Oracle client, pool, and types
│       │   ├── postgres/           # PostgreSQL client, migrations, seeds & types
│       │   └── utils/retry.ts      # Shared withDbRetry helper
│       └── package.json            # @dev-lab/db
│
└── labs/                           # Independent sandboxes & experiments
    ├── rest-api/                   # 🌐 Express REST API Sandbox (Port 8000)
    │   ├── src/                    # Endpoints, ledger tree algorithms, SQLite caching
    │   ├── tests/
    │   ├── requests/
    │   ├── .env
    │   └── package.json            # @dev-lab/rest-api
    │
    ├── graphql/                    # ⚡ GraphQL Yoga + Hono + @dev-lab/db + Redis (Port 4000)
    │   ├── src/
    │   │   ├── auth/               # JWT token authentication (jose)
    │   │   ├── dataloaders/        # Batched entity loaders with L2 Redis cache
    │   │   └── graphql/            # TypeDefs, Resolvers & Context
    │   ├── tests/
    │   ├── .env
    │   └── package.json            # @dev-lab/graphql
    │
    ├── drizzle-postgres/           # 🚀 (Future) Postgres + Drizzle ORM lab
    └── rust-core/                  # 🦀 (Future) Rust / WASM compute engine
```

---

## 🎯 Active Modules

### 1. 📦 `packages/db` (`@dev-lab/db`)

- **Unified Multi-Dialect Layer**: Exports `oracleDb`, `pgDb`, `withDbRetry`, and full TypeScript schema definitions.
- **Resilient Retry Engine**: Exponential backoff on transient connection failures (`withDbRetry`).
- **Migrations & Seeds**: Automated Kysely PostgreSQL migrations and demo seed script.

### 2. 🌐 `labs/rest-api` (`@dev-lab/rest-api` - Port 8000)

- **HTTP Engine**: Express.js REST API with Oracle Database & Kysely query dialect via `@dev-lab/db`.
- **Tree Algorithm**: Single-pass $O(N)$ Hash Map tree builder aggregating multi-level accounting hierarchies (`/ledger-tree`).
- **Caching**: Multi-driver SQLite / in-memory cache store with Stale-On-Error fallback.
- **Cloning Tool**: Automated Remote-to-Local streaming clone tool (`p sync:db`).

### 3. ⚡ `labs/graphql` (`@dev-lab/graphql` - Port 4000)

- **HTTP Engine**: Hono (`@hono/node-server`) for web-standard Fetch API routing.
- **GraphQL Engine**: GraphQL Yoga 5 with GraphiQL interactive playground (`/graphql`).
- **Database**: PostgreSQL 17 via `@dev-lab/db`.
- **Caching & N+1 Prevention**: DataLoader + Redis (IoRedis) L2 entity cache.
- **Authentication**: JWT Bearer token authentication with Role-Based Access Control (`USER`, `ADMIN`).

---

## 🚀 Quick Start (GraphQL Lab)

1. **Start PostgreSQL & Redis Infrastructure**

   ```bash
   p services:up:pg    # (or: make up-pg)
   ```

2. **Run Migrations & Seed Demo Data**

   ```bash
   p db:migrate
   p db:seed
   ```

3. **Start GraphQL Yoga Server**

   ```bash
   p dev:graphql
   ```

   Open **GraphiQL Explorer** at `http://localhost:4000/graphql`.

---

## 🧹 Developer Commands

| Command                | Action                                                                  |
| :--------------------- | :---------------------------------------------------------------------- |
| `p dev` _(or `pd`)_    | Start default active lab (`@dev-lab/rest-api` on port 8000)             |
| `p dev:rest`           | Start REST API lab (`@dev-lab/rest-api` on port 8000)                   |
| `p dev:graphql`        | Start GraphQL Yoga lab (`@dev-lab/graphql` on port 4000)                |
| `p services:up`        | Start all Docker Compose services (Oracle, PostgreSQL, Redis)           |
| `p services:up:pg`     | Start only PostgreSQL & Redis containers                                |
| `p services:up:oracle` | Start only Oracle DB container                                          |
| `p services:down`      | Stop Docker Compose services safely (keeps data volumes)                |
| `p db:migrate`         | Run database migrations via `@dev-lab/db`                               |
| `p db:seed`            | Seed PostgreSQL demo data via `@dev-lab/db`                             |
| `p sync:db`            | Run Remote-to-Local Oracle DB synchronizer & clone tool                 |
| `p test`               | Run test suite across all workspace packages (`pnpm -r test`)           |
| `p typecheck`          | Run strict TypeScript type check across workspace (`pnpm -r typecheck`) |
| `p lint`               | Run ESLint verification across workspace                                |
