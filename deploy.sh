#!/usr/bin/env bash
# Deploy All Converter App to a node and expose it via ngrok.
# Usage: ./deploy.sh [node-alias]   (default: M4M64a)
set -euo pipefail

NODE="${1:-M4M64a}"
APP_DIR="all-converter"
DOMAIN="www.all-converter.app"
PORT=80

echo "▶ Syncing project to $NODE:~/$APP_DIR"
rsync -az --delete \
  --exclude node_modules --exclude .claude --exclude .git \
  ./ "$NODE:~/$APP_DIR/"

echo "▶ Installing toolchain (idempotent)"
ssh "$NODE" 'export PATH=/opt/homebrew/bin:$PATH; \
  brew list ffmpeg >/dev/null 2>&1 || brew install ffmpeg imagemagick pandoc qpdf ghostscript tesseract sevenzip poppler; \
  [ -d /Applications/LibreOffice.app ] || brew install --cask libreoffice'

echo "▶ Installing npm dependencies"
ssh "$NODE" "export PATH=/opt/homebrew/bin:\$PATH; cd ~/$APP_DIR && npm install --omit=dev"

echo "▶ Installing / refreshing launchd daemons (survive reboot, auto-restart)"
scp -q deploy/launchd/com.allconverter.server.plist deploy/launchd/com.allconverter.ngrok.plist "$NODE:/tmp/"
ssh "$NODE" 'set -e
  sudo cp /tmp/com.allconverter.server.plist /tmp/com.allconverter.ngrok.plist /Library/LaunchDaemons/
  sudo chown root:wheel /Library/LaunchDaemons/com.allconverter.{server,ngrok}.plist
  sudo chmod 644 /Library/LaunchDaemons/com.allconverter.{server,ngrok}.plist
  for l in com.allconverter.server com.allconverter.ngrok; do
    sudo launchctl bootout system/$l 2>/dev/null || true
  done
  sleep 1
  sudo launchctl bootstrap system /Library/LaunchDaemons/com.allconverter.server.plist
  sudo launchctl bootstrap system /Library/LaunchDaemons/com.allconverter.ngrok.plist
  sudo launchctl enable system/com.allconverter.server
  sudo launchctl enable system/com.allconverter.ngrok'

# On subsequent deploys (daemons already loaded) just restart the server with new code:
ssh "$NODE" 'sudo launchctl kickstart -k system/com.allconverter.server 2>/dev/null || true'

sleep 4
echo "▶ Health check"
ssh "$NODE" "curl -s localhost:$PORT/api/health || echo 'server not responding yet'"
echo
echo "✅ Deployed. Live at https://$DOMAIN"
