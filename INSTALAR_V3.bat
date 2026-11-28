@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo === RING TOSS VR PRO V3 ===
py instalar_v3.py
if errorlevel 1 (
  echo.
  echo Hubo un error. Toma una captura antes de volverlo a intentar.
)
pause
