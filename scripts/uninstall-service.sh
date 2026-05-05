#!/bin/bash
set -e

echo "🛑 Uninstalling Claude Admin Interface service..."

PLIST_FILE="$HOME/Library/LaunchAgents/com.anthropic.claude-admin.plist"

if [ ! -f "$PLIST_FILE" ]; then
    echo "⚠️  Service not found: $PLIST_FILE"
    echo "Nothing to uninstall."
    exit 0
fi

# Stop and unload the service
launchctl unload "$PLIST_FILE"
echo "✅ Service stopped and unloaded"

# Remove plist file
rm "$PLIST_FILE"
echo "✅ Removed plist file"

# Ask about logs
echo ""
echo "📝 Log files remain at: ~/Library/Logs/claude-admin/"
read -p "Remove logs? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    rm -rf ~/Library/Logs/claude-admin/
    echo "✅ Logs removed"
else
    echo "📝 Logs kept at: ~/Library/Logs/claude-admin/"
fi

echo ""
echo "✅ Service uninstalled successfully"
