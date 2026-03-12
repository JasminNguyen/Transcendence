#!/usr/bin/env bash
set -euo pipefail

compose_file="${1:-./docker/docker-compose.prod.yml}"

env_file=".env"
if [[ ! -f "$env_file" ]] || ! grep -Eq '^[[:space:]]*NGROK_AUTHTOKEN=.+' "$env_file"; then
  echo "ℹ️ Skipping ngrok (set NGROK_AUTHTOKEN in /.env to enable)"
  exit 0
fi

echo "🌐 Starting ngrok tunnel (prod tools)..."
docker compose -f "$compose_file" --profile tools up -d ngrok
echo "➡ ngrok inspector: http://localhost:4040"
