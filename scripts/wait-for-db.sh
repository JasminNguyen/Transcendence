#!/usr/bin/env bash
set -euo pipefail

compose_file="${1:-}"
service_name="${2:-db}"
db_user="${3:-postgres}"
max_attempts="${4:-30}"

if [[ -z "$compose_file" ]]; then
  echo "❌ Missing compose file path"
  echo "Usage: ./scripts/wait-for-db.sh <compose_file> [service_name] [db_user] [max_attempts]"
  exit 1
fi

compose_cmd=(docker compose --env-file .env -f "$compose_file")

echo "⏳ Waiting for database to accept connections..."
attempt=0
until "${compose_cmd[@]}" exec -T "$service_name" pg_isready -U "$db_user" -q; do
  attempt=$((attempt + 1))
  if [[ "$attempt" -ge "$max_attempts" ]]; then
    echo "❌ Database did not become ready in time"
    exit 1
  fi
  sleep 1
done

echo "✅ Database is ready"
