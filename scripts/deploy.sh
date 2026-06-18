#!/usr/bin/env bash
set -e
ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR/functions"
if [ ! -d "node_modules" ]; then
  echo "Installing functions dependencies..."
  npm install
fi

echo "Deploying functions..."
firebase deploy --only functions

echo "Deploying hosting..."
firebase deploy --only hosting

echo "Deployment complete."
