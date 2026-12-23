#!/bin/sh
# Abre el laboratorio en Linux o macOS. Con Docker si está abierto; si no, con Node.
set -eu
cd "$(dirname "$0")"
PUERTO_PANEL="${PUERTO_PANEL:-4000}"; PUERTO_TIENDA="${PUERTO_TIENDA:-3000}"
LAB_UID="$(id -u)"; LAB_GID="$(id -g)"
export PUERTO_PANEL PUERTO_TIENDA LAB_UID LAB_GID

con_docker() { docker compose version >/dev/null 2>&1 && docker info >/dev/null 2>&1; }
sin_docker() { echo "Docker no está abierto. Si abriste el laboratorio con Node, cerralo con Ctrl+C en su ventana."; exit 1; }

case "${1:-abrir}" in
  abrir)
    mkdir -p mi-trabajo
    if con_docker; then
      docker compose up -d --wait || { echo "No se pudo abrir. Si el puerto $PUERTO_TIENDA está ocupado, probá: PUERTO_TIENDA=3001 ./lab.sh"; exit 1; }
      printf '\n  Panel    http://127.0.0.1:%s\n  Tienda   http://127.0.0.1:%s\n\n  Para cerrar: ./lab.sh cerrar\n\n' "$PUERTO_PANEL" "$PUERTO_TIENDA"
      if command -v xdg-open >/dev/null 2>&1; then xdg-open "http://127.0.0.1:$PUERTO_PANEL" >/dev/null 2>&1 || true
      elif command -v open >/dev/null 2>&1; then open "http://127.0.0.1:$PUERTO_PANEL" || true; fi
    elif command -v node >/dev/null 2>&1; then exec node src/portatil.mjs --abrir
    else echo "Hace falta Docker abierto, o Node.js 22, 24 o 26."; exit 1; fi ;;
  node) shift; exec node src/portatil.mjs --abrir "$@" ;;
  cerrar) con_docker || sin_docker; docker compose down ;;
  estado) con_docker || sin_docker; docker compose ps --format 'table {{.Service}}\t{{.Status}}\t{{.Ports}}' ;;
  *) echo "Uso: ./lab.sh [abrir|cerrar|estado|node]"; exit 1 ;;
esac
