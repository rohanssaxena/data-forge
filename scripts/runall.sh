#!/bin/bash
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$ROOT/.env"
if [ ! -f "$ENV_FILE" ]; then
  echo "ERROR: $ENV_FILE not found. Copy .env.example to .env and fill in values."
  exit 1
fi

(bash "$ROOT/scripts/runpy.sh") &
PY_PID=$!
trap "kill $PY_PID 2>/dev/null || true" EXIT

cd "$ROOT"
if [ ! -d "node_modules" ]; then
  echo "Installing node dependencies..."
  npm install
fi
npm run dev
