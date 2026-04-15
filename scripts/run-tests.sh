#!/usr/bin/env bash
set -euo pipefail

app_dir="${1:-transcendence_app}"

cd "$app_dir"

# Apply any pending migrations before wiping/seeding so tables exist on a fresh DB.
pnpm exec prisma migrate deploy

# Keep IDs deterministic for tests asserting exact seeded IDs (e.g. recipe id 1..5).
WIPE_DB=true pnpm exec prisma db seed

# Only start the server if it's not already running
SERVER_PID=""
if ! curl -sf http://localhost:3000 > /dev/null 2>&1; then
  echo "▶ Starting Next.js server..."
  pnpm exec next dev &
  SERVER_PID=$!
  trap 'kill $SERVER_PID 2>/dev/null || true' EXIT

  # Wait for port 3000 to be ready (up to 60s)
  echo "⏳ Waiting for Next.js server on port 3000..."
  attempt=0
  until curl -sf http://localhost:3000 > /dev/null 2>&1; do
    attempt=$((attempt + 1))
    if [[ "$attempt" -ge 60 ]]; then
      echo "❌ Next.js server did not start in time"
      exit 1
    fi
    sleep 1
  done
  echo "✅ Server ready"
else
  echo "✅ Server already running on port 3000"
fi

pnpm run test:integration

# Integration tests may delete seeded users (e.g. the John Doe account-deletion test).
# Reseed so unit tests that depend on johndoe and his recipes find a clean DB state.
WIPE_DB=true pnpm exec prisma db seed

pnpm run test:unit
