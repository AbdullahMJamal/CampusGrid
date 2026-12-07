#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export PATH="${HOME}/.local/bin:${PATH}"
export DEMO_MODE=false
export DATABASE_URL="${DATABASE_URL:-sqlite:///${ROOT}/backend/lablink.db}"
export CORS_ORIGINS="${CORS_ORIGINS:-http://127.0.0.1:4317,http://localhost:4317}"
export SECRET_KEY="${SECRET_KEY:-$(python3 -c 'import secrets; print(secrets.token_urlsafe(48))')}"

cd "${ROOT}/backend"
python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000 &
API_PID=$!

cd "${ROOT}"
npx vite --host 0.0.0.0 --port 4317 &
UI_PID=$!

trap 'kill ${API_PID} ${UI_PID} 2>/dev/null || true' EXIT
echo "API pid ${API_PID} · UI pid ${UI_PID}"
echo "Open Cursor Forwarded Ports → 4317 (and optionally 8000 for /docs)"
wait
