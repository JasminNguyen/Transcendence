#!/usr/bin/env bash
set -euo pipefail

compose_file="${1:-./docker/docker-compose.prod.yml}"

env_file=".env"
if [[ ! -f "$env_file" ]] || ! grep -Eq '^[[:space:]]*NGROK_AUTHTOKEN=.+' "$env_file"; then
  exit 0
fi

ngrok_url=""
for _ in 1 2 3 4 5 6 7 8 9 10; do
  ngrok_url="$(curl -fsS http://127.0.0.1:4040/api/tunnels 2>/dev/null | sed -n 's/.*"public_url":"\(https:[^"]*\)".*/\1/p' | head -n1 || true)"
  [[ -n "$ngrok_url" ]] && break
  sleep 1
done

if [[ -n "$ngrok_url" ]]; then
  echo "➡ ngrok URL: $ngrok_url"
else
  echo "⚠️ ngrok URL not ready yet (check: docker compose -f $compose_file --profile tools logs -f ngrok)"
fi
