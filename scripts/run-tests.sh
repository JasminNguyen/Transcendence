#!/usr/bin/env bash
set -euo pipefail

app_dir="${1:-transcendence_app}"

# Keep IDs deterministic for tests asserting exact seeded IDs (e.g. recipe id 1..5).
cd "$app_dir"
WIPE_DB=true pnpm exec prisma db seed
pnpm run test:all
