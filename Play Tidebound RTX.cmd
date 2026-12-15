@echo off
setlocal
set "chrome=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not exist "%chrome%" set "chrome=%LocalAppData%\Google\Chrome\Application\chrome.exe"
if not exist "%chrome%" set "chrome=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not exist "%chrome%" (
  echo Chrome is required for this launcher.
  pause
  exit /b 1
)
set "game=%~dp0dist\Tidebound.html"
if not exist "%game%" (
  echo Could not find dist\Tidebound.html next to the game launcher.
  pause
  exit /b 1
)
start "" "%chrome%" --user-data-dir="%LOCALAPPDATA%\Tidebound\Chrome" --no-first-run --no-default-browser-check --use-angle=d3d11 --force-high-performance-gpu --app="file:///%game:\=/%"
