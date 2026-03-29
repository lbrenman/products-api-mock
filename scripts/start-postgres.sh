#!/bin/bash
set -e

CONTAINER_NAME="postgres"
DB_NAME="products_db"
DB_USER="api_user"
DB_PASS="api_pass"
DATA_DIR="$(pwd)/.pgdata"
SCHEMA_FILE="$(pwd)/src/db/schema.sql"

# Check Docker is available and running
if ! docker info > /dev/null 2>&1; then
  echo ""
  echo "ERROR: Docker is not running or not installed."
  echo ""
  echo "  - Mac/Windows: Start Docker Desktop and wait for it to fully launch"
  echo "  - Linux: run 'sudo systemctl start docker'"
  echo ""
  exit 1
fi

# Check if container already exists (running or stopped)
if docker ps -a --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
  # Container exists — start it if stopped
  if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    echo "Starting existing postgres container..."
    docker start "$CONTAINER_NAME"
  else
    echo "Postgres container already running."
  fi
else
  # Container does not exist — create it fresh
  # Data persists via .pgdata bind mount even after Codespace VM recycle
  echo "Creating postgres container..."
  docker run -d \
    --name "$CONTAINER_NAME" \
    --restart unless-stopped \
    -e POSTGRES_DB="$DB_NAME" \
    -e POSTGRES_USER="$DB_USER" \
    -e POSTGRES_PASSWORD="$DB_PASS" \
    -p 5432:5432 \
    -v "$DATA_DIR":/var/lib/postgresql/data \
    -v "$SCHEMA_FILE":/docker-entrypoint-initdb.d/01-schema.sql \
    postgres:16-alpine
fi

# Wait for postgres to be ready
echo "Waiting for postgres to be ready..."
until docker exec "$CONTAINER_NAME" pg_isready -U "$DB_USER" -d "$DB_NAME" 2>/dev/null; do
  sleep 1
done
echo "Postgres is ready."
