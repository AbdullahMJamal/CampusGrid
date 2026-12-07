#!/usr/bin/env bash
# CampusGrid wake-up for macOS / Linux
set -euo pipefail
cd "$(dirname "$0")/.."

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is required. Install Docker, start it, then re-run ./scripts/wake.sh"
  exit 1
fi

if [[ ! -f .env ]]; then
  cp .env.example .env
  echo "Created .env from .env.example — edit passwords before any public deploy."
fi

echo "Building and starting CampusGrid (Postgres + API + Web)..."
docker compose up --build -d

echo
echo "CampusGrid is waking up."
echo "Open:  http://127.0.0.1:8088"
echo "API:   http://127.0.0.1:8000/api/health"
echo "First-boot credentials: docker compose logs api | less"
echo "Stop later with: docker compose down"
