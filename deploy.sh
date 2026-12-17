#!/usr/bin/env bash
# One-command deploy for InviteMart (run ON the VPS).
#   bash /home/invitemart/deploy.sh
# Pulls latest code, reinstalls deps, rebuilds Next, and reloads the pm2 app.
set -e

SITE_DIR="/home/invitemart"
APP_NAME="invitemart"
PORT=3007

cd "$SITE_DIR"

echo "==> 1/4 Pulling latest code"
git pull --ff-only

echo "==> 2/4 Installing dependencies"
npm ci --no-fund --no-audit

echo "==> 3/4 Building Next.js (memory-capped, one retry for flaky font downloads)"
NODE_OPTIONS="--max-old-space-size=1536" npm run build || {
  echo "Build failed, retrying once in 20s..."
  sleep 20
  NODE_OPTIONS="--max-old-space-size=1536" npm run build
}

echo "==> 4/4 Reloading pm2 app on :$PORT"
export PORT
pm2 reload "$APP_NAME" --update-env 2>/dev/null || PORT=$PORT pm2 start npm --name "$APP_NAME" -- start
pm2 save >/dev/null 2>&1

sleep 5
code=$(curl -s -o /dev/null -w "%{http_code}" "http://127.0.0.1:$PORT/")
echo "Health check: HTTP $code"
[ "$code" = "200" ] || { echo "App not healthy after reload"; exit 1; }

echo ""
echo "✅ Deployed. App live on 127.0.0.1:$PORT (behind nginx)."
