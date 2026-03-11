#!/usr/bin/env bash
set -euo pipefail

required_major="${1:-}"

if [[ -z "$required_major" ]]; then
  echo "❌ Missing required Node.js major version argument"
  echo "Usage: ./scripts/check-node.sh <major_version>"
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "❌ Node.js is not installed. Please install Node.js ${required_major}.x"
  exit 1
fi

node_major="$(node -v | cut -d'.' -f1 | sed 's/v//')"
if [[ "$node_major" != "$required_major" ]]; then
  echo "❌ Wrong Node.js version. Required: ${required_major}.x, Found: $(node -v)"
  exit 1
fi

echo "✅ Node.js version Ok: $(node -v)"
