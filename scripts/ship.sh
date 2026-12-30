#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

export PATH="/home/asai/.local/node/bin:$PATH"
COMMIT_MSG="${1:-chore: update game}"

echo "🔨 [1/2] Running TypeScript & Vite production build..."
npm run build

echo "📦 [2/2] Committing and pushing to origin/main (triggers Cloudflare Workers Builds)..."
git add -A
if ! git diff --cached --quiet; then
  git commit -m "$COMMIT_MSG"
else
  echo "   No new changes to commit."
fi
git push origin main

echo "✅ Pushed to origin/main! Cloudflare Workers Builds will automatically deploy to https://kinginstruction.morning-gmj.workers.dev"
