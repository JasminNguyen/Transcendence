#!/usr/bin/env bash
set -euo pipefail

migration_name="${1:-}"
app_dir="${2:-transcendence_app}"

if [[ -z "$migration_name" ]]; then
  echo "❌ MIGRATION_NAME is required"
  echo "Usage: make dev-migrate-create MIGRATION_NAME=<migration_name>"
  exit 1
fi

echo "🛠 Creating Prisma migration: $migration_name"
cd "$app_dir" && pnpm exec prisma migrate dev --name "$migration_name"
echo "✅ Migration created"
