#!/usr/bin/env bash
set -euo pipefail

app_dir="${1:-transcendence_app}"

cd "$app_dir"

if [[ -e .next && ! -w .next ]]; then
  echo "⚠️  .next is not writable; moving it aside for current user"
  mv .next ".next.root-owned.$(date +%s)"
fi

if [[ -e next-env.d.ts && ! -w next-env.d.ts ]]; then
  echo "⚠️  next-env.d.ts is not writable; recreating it for current user"
  rm -f next-env.d.ts
fi
