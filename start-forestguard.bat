@echo off
cd /d "%~dp0"
echo Starting FORESTGUARD AI Server on http://127.0.0.1:3400 ...
start "" http://127.0.0.1:3400
node server.js
pause
