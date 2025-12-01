#!/bin/bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BUNDLE_DIR="$PROJECT_DIR/dist/home-app-library"

echo "🏗️  Building Home App Library..."

# Clean previous bundle
rm -rf "$PROJECT_DIR/dist"
mkdir -p "$BUNDLE_DIR"

# Build Next.js
echo "📦 Building Next.js..."
cd "$PROJECT_DIR"
bun --bun next build

# Copy required files (excluding data directory to preserve database/uploads on updates)
echo "📋 Copying files..."
cp -r .next "$BUNDLE_DIR/"
cp -r public "$BUNDLE_DIR/" 2>/dev/null || true
cp -r src "$BUNDLE_DIR/"
cp package.json "$BUNDLE_DIR/"
cp tsconfig.json "$BUNDLE_DIR/"
cp next.config.js "$BUNDLE_DIR/"
cp .env "$BUNDLE_DIR/.env"
cp home-app-library.service "$BUNDLE_DIR/"
mkdir -p "$BUNDLE_DIR/scripts"
cp scripts/start.sh "$BUNDLE_DIR/scripts/"

# Install production dependencies
echo "📥 Installing production dependencies..."
cd "$BUNDLE_DIR"
bun install --production

# Make scripts executable
chmod +x scripts/start.sh

# Create tarball (without macOS extended attributes)
echo "📦 Creating tarball..."
cd "$PROJECT_DIR/dist"
COPYFILE_DISABLE=1 tar -czf home-app-library.tar.gz home-app-library

echo ""
echo "✅ Bundle complete!"
echo "📁 Bundle location: $PROJECT_DIR/dist/home-app-library.tar.gz"
echo ""
echo "To deploy (fresh install):"
echo "  1. Copy to server:  scp dist/home-app-library.tar.gz user@server:/tmp/"
echo "  2. On server:"
echo "     sudo tar -xzf /tmp/home-app-library.tar.gz -C /opt/"
echo "     sudo mkdir -p /opt/home-app-library/data/uploads"
echo "     sudo cp /opt/home-app-library/.env.example /opt/home-app-library/.env"
echo "     sudo cp /opt/home-app-library/home-app-library.service /etc/systemd/system/"
echo "     sudo systemctl daemon-reload"
echo "     sudo systemctl enable home-app-library"
echo "     sudo systemctl start home-app-library"
echo ""
echo "To update (preserves data and .env):"
echo "  1. Copy to server:  scp dist/home-app-library.tar.gz user@server:/tmp/"
echo "  2. On server:"
echo "     sudo systemctl stop home-app-library"
echo "     sudo tar -xzf /tmp/home-app-library.tar.gz -C /opt/ --exclude='data' --exclude='.env'"
echo "     sudo systemctl start home-app-library"
