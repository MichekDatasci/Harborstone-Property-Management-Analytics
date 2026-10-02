@echo off
setlocal
cd /d "%~dp0"
start "" "C:\Program Files\Google\Chrome\Application\chrome.exe" "http://localhost:5173/"
call "%ProgramFiles%\nodejs\npm.cmd" run dev -- --host 0.0.0.0
