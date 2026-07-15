@echo off
cd /d "%~dp0"
start "AuraServer" /min python server.py
timeout /t 1 /nobreak >nul
start "" http://localhost:5500
