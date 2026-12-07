# CampusGrid wake-up for Windows (PowerShell)
# Place the full project at: C:\Users\Abdul\Desktop\CampusGrid
# Then run:  powershell -ExecutionPolicy Bypass -File .\scripts\wake.ps1

$ErrorActionPreference = "Stop"
Set-Location (Split-Path -Parent $PSScriptRoot)

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  Write-Host "Docker Desktop is required. Install it, start Docker, then re-run this script." -ForegroundColor Red
  exit 1
}

if (-not (Test-Path ".env")) {
  Copy-Item ".env.example" ".env"
  Write-Host "Created .env from .env.example — edit passwords before any public deploy." -ForegroundColor Yellow
}

Write-Host "Building and starting CampusGrid (Postgres + API + Web)..." -ForegroundColor Cyan
docker compose up --build -d

Write-Host ""
Write-Host "CampusGrid is waking up." -ForegroundColor Green
Write-Host "Open:  http://127.0.0.1:8088"
Write-Host "API:   http://127.0.0.1:8000/api/health"
Write-Host "First-boot credentials are printed in: docker compose logs api"
Write-Host "Stop later with: docker compose down"
