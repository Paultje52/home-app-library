#!/bin/bash
set -e

cd /opt/home-app-library

# Load environment variables from .env if it exists
if [ -f .env ]; then
  export $(grep -v '^#' .env | xargs)
fi

# Use absolute path to bun (adjust if installed elsewhere)
BUN="${BUN_PATH:-/root/.bun/bin/bun}"

# Start Next.js server in background
$BUN --bun next start -p "${PORT:-3000}" &
NEXT_PID=$!

# Start WebSocket server
$BUN run src/server.ts &
WS_PID=$!

# Handle shutdown
trap "kill $NEXT_PID $WS_PID 2>/dev/null" EXIT SIGTERM SIGINT

# Wait for both processes
wait $NEXT_PID $WS_PID
