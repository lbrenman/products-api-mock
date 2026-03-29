# Products API

> A production-ready RESTful API for managing products, built with Node.js and Express.

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/lbrenman/products-api-mock)

---

## Overview

The Products API provides full CRUD operations for product records including name, SKU, price, category, stock level, and image URL. Auth is via API key, data backend is switchable between in-memory mock and PostgreSQL, and a PostgreSQL instance is always available via Docker.

---

## Prerequisites

- Node.js 20+
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and **running** (required for local postgres via `scripts/start-postgres.sh`)
- (Optional) External PostgreSQL — Neon, Supabase, Railway, etc.

---

## Quick Start

### Option A — Codespaces (recommended)

1. Click **Open in GitHub Codespaces** above
2. Wait for the Codespace to finish setting up — this runs automatically:
   - `npm install`
   - Copies `.env.example` → `.env` (defaults to `DATA_MODE=postgres`)
   - Starts the PostgreSQL container (`scripts/start-postgres.sh`)
   - Seeds the database (`npm run seed`)
3. Open a terminal and run:
   ```bash
   npm run seed
   ```
   > **Why run seed again?** The automatic seed during setup runs before the `.env` file is fully in place. Running it manually ensures your postgres database is populated with the initial product data.
4. Start the API:
   ```bash
   npm run dev
   ```
5. The API is available at `http://localhost:3000`
6. Browse the interactive API docs at `http://localhost:3000/api-docs`

> **On every Codespace restart**, postgres and seed run automatically via `postStartCommand` — no manual steps needed after the first setup.
> If postgres seems unresponsive, run manually: `bash scripts/start-postgres.sh`

### Option B — Local with Docker

> **Prerequisites**: [Docker Desktop](https://www.docker.com/products/docker-desktop/) must be installed and **running** before executing these steps. On macOS, look for the whale icon in your menu bar — if it's not there or still animating, Docker isn't ready yet.

```bash
cp .env.example .env                  # configure your values (defaults to DATA_MODE=postgres)
bash scripts/start-postgres.sh        # start postgres container (requires Docker Desktop running)
npm install
npm run seed                          # seed the database
npm run dev
```

### Option C — Local with external PostgreSQL (Neon, Supabase, etc.)

```bash
cp .env.example .env                  # set DATABASE_URL and API_KEY
npm install
npm run seed                          # seed the database
npm run dev
```

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `PORT` | Server port | `3000` |
| `API_VERSION` | Returned in health check | `1.0.0` |
| `NODE_ENV` | Environment | `development` |
| `AUTH_MODE` | Auth strategy (`none` or `apikey`) | `apikey` |
| `API_KEY` | Key value for `apikey` mode | — |
| `DATA_MODE` | Data backend (`mock` or `postgres`) | `mock` |
| `DATABASE_URL` | PostgreSQL connection string | — |
| `DEFAULT_PAGE_SIZE` | Default items per page | `10` |
| `MAX_PAGE_SIZE` | Maximum items per page | `100` |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window in ms | `60000` |
| `RATE_LIMIT_MAX` | Max requests per window | `100` |
| `LOG_LEVEL` | Logging verbosity (`info`, `debug`) | `info` |

---

## Authentication

Set `AUTH_MODE` in `.env`:

### `apikey` (default)
Include the key on every request:
```
x-api-key: your-api-key-here
```
Set `API_KEY` in `.env` to your chosen key value.

### `none`
All requests allowed — for development or internal use only. Do not use in production.

> **Note**: `GET /health` and `GET /api-docs` are always unauthenticated regardless of `AUTH_MODE`.

---

## API Endpoints

### Health

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | None | Service health check |
| `GET` | `/api-docs` | None | Interactive Swagger UI documentation |

### Products

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/products` | API Key | List products (paginated) |
| `GET` | `/products/:id` | API Key | Get product by ID |
| `POST` | `/products` | API Key | Create a new product |
| `PUT` | `/products/:id` | API Key | Update a product |
| `DELETE` | `/products/:id` | API Key | Delete a product |

**POST / PUT body:**
```json
{
  "name": "Wireless Headphones",
  "sku": "AUDIO-WNC-001",
  "price": 249.99,
  "category": "Electronics",
  "description": "Optional description",
  "stock": 100,
  "imageUrl": "https://example.com/image.jpg"
}
```

Required: `name`, `sku`, `price`, `category`. Optional: `description`, `stock`, `imageUrl`.

---

## Pagination

All list endpoints support offset-based pagination:

```
GET /products?page=2&limit=5
```

**Response envelope:**
```json
{
  "data": [ ... ],
  "pagination": {
    "total": 42,
    "page": 2,
    "limit": 5,
    "totalPages": 9,
    "hasNext": true,
    "hasPrev": true
  }
}
```

| Param | Description | Default | Max |
|---|---|---|---|
| `page` | Page number (1-based) | `1` | — |
| `limit` | Items per page | `DEFAULT_PAGE_SIZE` | `MAX_PAGE_SIZE` |

---

## Mock vs Database Mode

Set `DATA_MODE` in `.env`:

### `mock` (default)
Data is loaded from `src/data/products.json` into memory at startup. No database required. Changes are in-memory only and reset on restart. Perfect for demos.

### `postgres`
Data is persisted in PostgreSQL. Set `DATABASE_URL` to your connection string:
```bash
npm run seed        # insert seed data (safe to run multiple times)
npm run seed:clear  # truncate and reseed
```

---

## Running in Codespaces

### Automatic setup
The `.devcontainer/devcontainer.json` configures Codespaces to automatically:
- Install npm dependencies
- Copy `.env.example` to `.env`
- Start a PostgreSQL container via `scripts/start-postgres.sh`
- Seed the database

On every subsequent restart, postgres is started and the seed runs again (safely, using `ON CONFLICT DO NOTHING`).

### Starting the API
After the Codespace is ready, open a terminal and run:
```bash
npm run dev
```

### DATABASE_URL in Codespaces
Since the API runs natively (not inside a Docker container), always use `localhost`:
```
DATABASE_URL=postgresql://api_user:api_pass@localhost:5432/products_db
```

### Data persistence
PostgreSQL data is stored in `.pgdata/` in the workspace root — a bind mount to the Codespace's persistent disk. Records you create survive Codespace stop/start cycles. `.pgdata/` is gitignored and never committed.

### Manual postgres control
If you need to manage postgres manually:
```bash
bash scripts/start-postgres.sh   # start / restart postgres
docker stop postgres             # stop postgres
docker logs postgres             # view postgres logs
docker exec -it postgres psql -U api_user -d products_db  # open psql shell
```

---

## Docker (local full stack)

To run the API and postgres together in Docker locally (requires `.env` to exist):
```bash
cp .env.example .env
docker-compose -f docker-compose.full.yml up --build
```

To run just postgres locally (and the API natively):
```bash
docker-compose up
npm run dev
```

---

## Development

```bash
npm run dev          # Start with nodemon (auto-reload)
npm run seed         # Seed the database (postgres mode)
npm run seed:clear   # Clear and reseed
npm start            # Start without auto-reload
```

---

## Error Responses

| Status | Meaning |
|---|---|
| `400` | Validation error — check `details` array |
| `401` | Authentication failed |
| `404` | Resource not found |
| `429` | Rate limit exceeded |
| `500` | Internal server error |
