#!/bin/bash
set -e

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$ROOT/.env"
if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

cd "$ROOT/python"

if [ ! -d ".venv" ]; then
  echo "Creating Python venv..."
  PY311="$(brew --prefix python@3.11 2>/dev/null)/bin/python3.11"
  if [ -x "$PY311" ]; then
    "$PY311" -m venv .venv
  else
    python3 -m venv .venv
  fi
fi
# shellcheck disable=SC1091
source .venv/bin/activate
pip install -q -r requirements.txt

echo "Starting FastAPI on ${FASTAPI_PORT:-8000}..."
python main.py
