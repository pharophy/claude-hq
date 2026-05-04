## Why

The admin interface currently requires manual startup each time the system boots. Additionally, initial testing has revealed bugs that need to be addressed before production use. Auto-starting the service ensures continuous monitoring of Claude Code sessions and scheduled tasks without user intervention.

## What Changes

- Add launchd plist configuration for automatic service startup on system boot
- Configure service to restart automatically on failure
- Fix identified bugs from initial testing:
  - Error handling for missing or corrupted session database
  - Race conditions in real-time SSE updates
  - Log viewer memory leaks with large log files
  - Directory tree not updating when new sessions are created
  - Task control operations failing silently without user feedback
- Add health check endpoint validation
- Improve error messages and user feedback for failed operations

## Capabilities

### New Capabilities
- `service-autostart`: Launchd configuration for automatic service startup, restart on failure, and process management

### Modified Capabilities
- `error-monitoring`: Enhanced error handling for database access failures and corrupted data
- `session-management`: Fix race conditions in real-time session updates via SSE
- `log-viewer`: Fix memory leaks when viewing large log files
- `directory-organization`: Fix directory tree not refreshing when new sessions appear
- `task-monitoring`: Add user feedback for control operation failures

## Impact

- **Launchd**: New plist file at `~/Library/LaunchAgents/`
- **Server**: Error handling improvements in database access layer
- **Frontend**: Enhanced error feedback in UI components
- **Memory**: Log viewer optimization to prevent memory growth
- **Real-time updates**: SSE connection management fixes
- **User Experience**: Better feedback for all operations
