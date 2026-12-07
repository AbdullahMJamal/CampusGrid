@echo off
REM CampusGrid wake-up for Windows.
REM Place the project at: C:\Users\Abdul\Desktop\CampusGrid
REM Then double-click this file (requires Docker Desktop).
cd /d "%~dp0.."
powershell -ExecutionPolicy Bypass -File "%~dp0wake.ps1"
pause
