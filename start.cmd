@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js not found. Install it from https://nodejs.org and try again.
  pause
  exit /b 1
)
chcp 65001 >nul
node scripts\serve.mjs %*
if errorlevel 1 pause
