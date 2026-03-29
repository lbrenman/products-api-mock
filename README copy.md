# Products API

> A production-ready RESTful API for managing products, built with Node.js and Express.

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/lbrenman/products-api-test)

---

## Overview

The Products API provides full CRUD operations for product records including name, SKU, price, category, stock level, and image URL. Auth is via API key, data backend is switchable between in-memory mock and PostgreSQL, and a PostgreSQL instance is always available via Docker Compose.

---

## Prerequisites

- Node.js 20+
- Docker + Docker Compose (for local postgres)
- (Optional) External PostgreSQL — Neon, Supabase, Railway, etc.

---

## Quick Start

### Option A — Codespaces (recommended)

1. Click **Open in GitHub Codespaces** above
2. PostgreSQL starts automatically via `.devcontainer/devcontainer.json`
3. `cp .env.example .env` and set your `API_KEY`
4. `npm run dev`

> The seed script runs automatically on Codespace start (`postStartCommand`). Mock data is inserted into postgres if `DATA_MODE=postgres`.

### Option B — Local with Docker Compose

```bash
cp .env.example .env        # configure your values
docker-compose up --build   # starts api + postgres
# In another terminal:
npm run seed                 # seed the database (if DATA_MODE=postgres)
```

### Option C — Local, native Node against external DB

```bash
cp .env.example .env        # set DATABASE_URL and API_KEY
npm install
npm run seed                 # if DATA_MODE=postgres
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

> **Note**: `GET /health` is always unauthenticated regardless of `AUTH_MODE`.

---

## API Endpoints

### Health

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/health` | None | Service health check |

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-03-29T10:00:00.000Z",
  "version": "1.0.0",
  "service": "products-api"
}
```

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
Data is loaded from `src/data/products.json` into memory at startup. No database required. Changes are in-memory only and reset on restart. Perfect for demos and local development.

### `postgres`
Data is persisted in PostgreSQL. Set `DATABASE_URL` to your connection string and run:
```bash
npm run seed        # insert seed data
npm run seed:clear  # truncate and reseed
```

> PostgreSQL is always available via docker-compose regardless of `DATA_MODE`.

---

## Running in Codespaces

The `.devcontainer/devcontainer.json` configures Codespaces to automatically start the postgres container alongside the dev environment. Ports `3000` (API) and `5432` (PostgreSQL) are forwarded automatically.

**DATABASE_URL hostname:**
- When the API runs **inside docker-compose** (via devcontainer): use `postgres` as the hostname
  ```
  DATABASE_URL=postgresql://api_user:api_pass@postgres:5432/products_db
  ```
- When the API runs **natively** (`npm run dev`) against the docker-compose postgres: use `localhost`
  ```
  DATABASE_URL=postgresql://api_user:api_pass@localhost:5432/products_db
  ```

**Persistence:** PostgreSQL data is stored in `.pgdata/` in the workspace root — a bind mount to the Codespace's persistent disk. Records you create survive Codespace stop/start cycles. `.pgdata/` is gitignored and never committed.

---

## Docker

```bash
# Start both api and postgres
docker-compose up --build

# Seed the database
docker-compose exec api npm run seed

# Stop and clean up
docker-compose down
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
