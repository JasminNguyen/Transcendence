#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${1:-}"

if [[ -z "$APP_DIR" ]]; then
  echo "Usage: $0 <app_dir>" >&2
  exit 1
fi

echo "▶ Starting Next.js + Prisma Studio locally..."
echo "➡ Next.js: http://localhost:3000 | Prisma Studio: http://localhost:5555"

cd "$APP_DIR"
pnpm exec prisma studio --port 5555 --browser none &
STUDIO_PID=$!

cleanup() {
  kill "$STUDIO_PID" 2>/dev/null || true
  wait "$STUDIO_PID" 2>/dev/null || true
}

trap cleanup INT TERM EXIT
pnpm dev
