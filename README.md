# Oracle DB Playground API

Modular Express & TypeScript API playground for Oracle Database exploration, schema inspection, and metadata management.

## 🚀 Quick Start

1. **Install Dependencies**

   ```bash
   pnpm install
   ```

2. **Configure Environment**

   ```bash
   cp .env.example .env
   # Edit .env with your Oracle DB credentials
   ```

3. **Run Development Server**
   ```bash
   pnpm dev
   ```
   The API will start at `http://localhost:3005` (or configured `PORT`).

---

## 🛠️ API Routes

### 📋 Database Explorer (`/tables`)

- `GET /tables` — List schema tables (`?search=emp` or `?details=true`)
- `GET /tables/summary` — Overview stats & top populated tables
- `GET /tables/:tableName` — Table column definitions & key constraints
- `GET /tables/:tableName/data` — Preview sample data rows (`?limit=10&offset=0`)

### 🏥 System Routes

- `GET /health` — Service readiness & Oracle DB connectivity test
- `GET /test-json` — JSON response verification

---

## 🧪 HTTP Testing & VS Code Integration

Interactive `.http` request files are co-located in the `requests/` directory:

- [`requests/tables.http`](requests/tables.http)
- [`requests/health.http`](requests/health.http)
- [`requests/test-json.http`](requests/test-json.http)

Use the **VS Code REST Client** extension (`humao.rest-client`) to execute requests directly from the editor.

---

## 🧹 Code Quality & Scripts

- `pnpm dev` — Start dev server with hot reload (`tsx`)
- `pnpm build` — Type check and compile (`tsc`)
- `pnpm lint` — Run ESLint check (`@antfu/eslint-config`)
- `pnpm lint:fix` — Automatically fix linting and code formatting issues
