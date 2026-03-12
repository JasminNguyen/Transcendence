#!/usr/bin/env bash
set -euo pipefail

app_dir="${1:-}"

if [[ -z "$app_dir" ]]; then
  echo "❌ Missing app directory argument"
  echo "Usage: ./scripts/check-pnpm.sh <app_dir>"
  exit 1
fi

if [[ -f "$app_dir/package-lock.json" || -f "$app_dir/yarn.lock" ]]; then
  echo "❌ Detected package-lock.json (npm install was used)."
  echo ""
  echo "Please clean the project before using pnpm:"
  echo "  rm -rf ${app_dir}/node_modules ${app_dir}/package-lock.json"
  echo "  corepack enable"
  echo "  pnpm install"
  exit 1
fi

if ! command -v pnpm >/dev/null 2>&1; then
  echo "Please clean the project before using pnpm:"
  echo "  rm -rf ${app_dir}/node_modules ${app_dir}/package-lock.json"
  echo "(if existent)"
  echo "❌ pnpm is not installed. Run 'corepack enable' to install/activate pnpm."
  exit 1
fi

corepack enable
(
  cd "$app_dir"
  pnpm -v >/dev/null
)

echo "✅ pnpm version: $(pnpm -v)"
