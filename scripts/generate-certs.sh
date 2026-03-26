#!/usr/bin/env bash
# Generate self-signed TLS certificates for development/evaluation
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
CERT_DIR="$SCRIPT_DIR/../docker/nginx/certs"
mkdir -p "$CERT_DIR"
CERT_DIR="$(cd "$CERT_DIR" && pwd)"
CERT_FILE="$CERT_DIR/selfsigned.crt"
KEY_FILE="$CERT_DIR/selfsigned.key"

if [ -f "$CERT_FILE" ] && [ -f "$KEY_FILE" ]; then
  echo "✅ TLS certificates already exist at $CERT_DIR"
  exit 0
fi

mkdir -p "$CERT_DIR"

echo "🔐 Generating self-signed TLS certificate..."
openssl req -x509 -nodes -days 365 \
  -newkey rsa:2048 \
  -keyout "$KEY_FILE" \
  -out "$CERT_FILE" \
  -subj "/C=DE/ST=Berlin/L=Berlin/O=Transcendence/OU=Dev/CN=localhost" \
  2>/dev/null

echo "✅ TLS certificates generated at $CERT_DIR"
