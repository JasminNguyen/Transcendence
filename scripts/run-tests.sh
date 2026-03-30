#!/usr/bin/env bash
set -euo pipefail

app_dir="${1:-transcendence_app}"

cd "$app_dir"

# Keep IDs deterministic for tests asserting exact seeded IDs (e.g. recipe id 1..5).
WIPE_DB=true pnpm exec prisma db seed

# Only start the server if it's not already running
SERVER_PID=""
cleanup_server() {
  if [[ -n "$SERVER_PID" ]]; then
    # The server is launched with setsid, so PID == process group ID.
    kill -TERM -- "-$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
  fi
}

trap cleanup_server EXIT

if ! curl -sf http://localhost:3000 > /dev/null 2>&1; then
  echo "▶ Starting Next.js server..."
  if command -v setsid > /dev/null 2>&1; then
    setsid ./node_modules/.bin/next dev &
  else
    ./node_modules/.bin/next dev &
  fi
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

pnpm run test:all
