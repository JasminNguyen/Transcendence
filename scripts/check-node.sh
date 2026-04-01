#!/usr/bin/env bash
set -euo pipefail

required_version="${1:-}"

if [[ -z "$required_version" ]]; then
  echo "❌ Missing required Node.js version argument"
  echo "Usage: ./scripts/check-node.sh <major.minor>"
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "❌ Node.js is not installed. Please install Node.js >=${required_version}"
  exit 1
fi

required_major="$(echo "$required_version" | cut -d'.' -f1)"
required_minor="$(echo "$required_version" | cut -d'.' -f2)"
actual_version="$(node -v | sed 's/v//')"
actual_major="$(echo "$actual_version" | cut -d'.' -f1)"
actual_minor="$(echo "$actual_version" | cut -d'.' -f2)"

if [[ "$actual_major" -lt "$required_major" ]] || \
   { [[ "$actual_major" -eq "$required_major" ]] && [[ "$actual_minor" -lt "$required_minor" ]]; }; then
  echo "❌ Wrong Node.js version. Required: >=${required_version}, Found: v${actual_version}"
  exit 1
fi

echo "✅ Node.js version Ok: v${actual_version}"
