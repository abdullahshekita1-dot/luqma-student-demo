@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js version 18 or newer is required.
  echo Install Node.js from https://nodejs.org/ then run this file again.
  pause
  exit /b 1
)
pushd "%~dp0"
start "Luqma server" cmd /k "node server.mjs"
popd
timeout /t 2 /nobreak >nul
start "" http://127.0.0.1:4173
echo Luqma is running at http://127.0.0.1:4173
echo Close the Luqma server window to stop it.
endlocal
