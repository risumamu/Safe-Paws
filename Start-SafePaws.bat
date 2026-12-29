@echo off
title SafePaws AI Launcher
echo Checking SafePaws AI services (FastAPI :8000 and Expo :8081)...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\ensure-safepaws-running.ps1" -OpenBrowser
echo.
echo SafePaws is running at http://localhost:8081
timeout /t 3 /nobreak >nul
