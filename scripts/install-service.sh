#!/bin/bash
set -e

echo "🚀 Installing Claude Admin Interface as a launchd service..."

# Get absolute paths
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
WORKING_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
HOME_DIR="$HOME"
USER="$(whoami)"

# Find node path
NODE_PATH="$(which node)"
if [ -z "$NODE_PATH" ]; then
    echo "❌ Error: Node.js not found in PATH"
    echo "Please install Node.js or ensure it's in your PATH"
    exit 1
fi

echo "📍 Working directory: $WORKING_DIR"
echo "📍 Node.js path: $NODE_PATH"
echo "📍 User: $USER"

# Create logs directory
LOGS_DIR="$HOME_DIR/Library/Logs/claude-admin"
mkdir -p "$LOGS_DIR"
echo "✅ Created logs directory: $LOGS_DIR"

# Generate plist from template
TEMPLATE_FILE="$SCRIPT_DIR/com.anthropic.claude-admin.plist.template"
PLIST_FILE="$HOME_DIR/Library/LaunchAgents/com.anthropic.claude-admin.plist"

if [ ! -f "$TEMPLATE_FILE" ]; then
    echo "❌ Error: Template file not found: $TEMPLATE_FILE"
    exit 1
fi

# Replace placeholders
sed -e "s|{{WORKING_DIR}}|$WORKING_DIR|g" \
    -e "s|{{HOME}}|$HOME_DIR|g" \
    -e "s|{{USER}}|$USER|g" \
    -e "s|{{NODE_PATH}}|$NODE_PATH|g" \
    "$TEMPLATE_FILE" > "$PLIST_FILE"

echo "✅ Generated plist file: $PLIST_FILE"

# Unload if already loaded (ignore errors)
launchctl unload "$PLIST_FILE" 2>/dev/null || true

# Load the service
launchctl load "$PLIST_FILE"
echo "✅ Service loaded and started"

# Wait a moment for service to start
sleep 2

# Check if service is running
if launchctl list | grep -q "com.anthropic.claude-admin"; then
    echo "✅ Service is running!"
    echo ""
    echo "📊 Service status:"
    launchctl list com.anthropic.claude-admin
    echo ""
    echo "🌐 Admin interface should be available at: http://localhost:3737"
    echo "📝 Logs location: $LOGS_DIR"
    echo ""
    echo "Useful commands:"
    echo "  - View logs:      tail -f $LOGS_DIR/output.log"
    echo "  - View errors:    tail -f $LOGS_DIR/error.log"
    echo "  - Stop service:   npm run uninstall-service"
    echo "  - Restart:        launchctl kickstart -k gui/$(id -u)/com.anthropic.claude-admin"
else
    echo "⚠️  Service loaded but may not be running. Check logs:"
    echo "  tail -f $LOGS_DIR/error.log"
    exit 1
fi
