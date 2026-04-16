#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${1:-}"
COMPOSE_FILE="${2:-}"

if [[ -z "$APP_DIR" ]]; then
  echo "Usage: $0 <app_dir> [compose_file]" >&2
  exit 1
fi

echo "▶ Starting Next.js + Prisma Studio locally..."
echo "➡ Next.js: http://localhost:3000 | Prisma Studio: http://localhost:5555"
echo "⌨  Press Ctrl+C to stop the app, Studio, and DB container"

cd "$APP_DIR"
pnpm exec prisma studio --port 5555 --browser none &
STUDIO_PID=$!

cleanup() {
  kill "$STUDIO_PID" 2>/dev/null || true
  wait "$STUDIO_PID" 2>/dev/null || true
  if [[ -n "$COMPOSE_FILE" ]]; then
    docker compose -f "../$COMPOSE_FILE" down --remove-orphans >/dev/null 2>&1 || true
  fi
}

trap cleanup INT TERM EXIT
pnpm dev
