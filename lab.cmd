@echo off
rem Abre el laboratorio en Windows. Con Docker si esta abierto; si no, con Node.
setlocal
chcp 65001 >nul
cd /d "%~dp0"
if not defined PUERTO_PANEL set "PUERTO_PANEL=4000"
if not defined PUERTO_TIENDA set "PUERTO_TIENDA=3000"
set "ORDEN=%~1"
if not defined ORDEN set "ORDEN=abrir"

set "DOCKER="
docker compose version >nul 2>&1 && docker info >nul 2>&1 && set "DOCKER=si"

if /i "%ORDEN%"=="abrir" goto abrir
if /i "%ORDEN%"=="node" goto node
if /i "%ORDEN%"=="cerrar" goto cerrar
if /i "%ORDEN%"=="estado" goto estado
echo Uso: lab [abrir^|cerrar^|estado^|node]
exit /b 1

:abrir
if not defined DOCKER goto node
if not exist mi-trabajo mkdir mi-trabajo
docker compose up -d --wait
if errorlevel 1 (
  echo.
  echo No se pudo abrir. Si el puerto %PUERTO_TIENDA% esta ocupado, escribi: set PUERTO_TIENDA=3001
  echo y volve a probar.
  pause
  exit /b 1
)
echo.
echo   Panel    http://127.0.0.1:%PUERTO_PANEL%
echo   Tienda   http://127.0.0.1:%PUERTO_TIENDA%
echo.
echo   Para cerrar: lab cerrar
start "" "http://127.0.0.1:%PUERTO_PANEL%"
exit /b 0

:node
where node >nul 2>&1
if errorlevel 1 (
  echo Hace falta Docker abierto, o Node.js 22, 24 o 26.
  pause
  exit /b 1
)
node src\portatil.mjs --abrir %2
if errorlevel 1 pause
exit /b %errorlevel%

:cerrar
if not defined DOCKER goto sindocker
docker compose down
exit /b %errorlevel%

:estado
if not defined DOCKER goto sindocker
docker compose ps
exit /b %errorlevel%

:sindocker
echo Docker no esta abierto. Si abriste el laboratorio con Node, cerralo con Ctrl+C en su ventana.
exit /b 1
