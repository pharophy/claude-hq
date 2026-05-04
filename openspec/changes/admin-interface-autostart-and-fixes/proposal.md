## Why

The admin interface currently requires manual startup each time the system boots. Additionally, initial testing has revealed bugs that need to be addressed before production use. Auto-starting the service ensures continuous monitoring of Claude Code sessions and scheduled tasks without user intervention.

## What Changes

- Add launchd plist configuration for automatic service startup on system boot
- Configure service to restart automatically on failure
- Fix identified bugs from initial testing:
  - **Navigation**: Active tab not visually indicated in top navigation
  - **Task Control**: Start/Stop buttons don't work on launchd tasks
  - **Task Status**: Cannot see if task instance is currently running
  - **Live Logs**: No live log streaming for running task instances
  - **Error Display**: Error monitoring only shows jira-monitor sync tasks, should show last 5 runs of ALL tasks
  - **Session Click**: First click on active session incorrectly replicates it to history view
  - **Session Resume**: Resume button generates command without session ID in clipboard
  - **Database Errors**: Error handling for missing or corrupted session database
  - **SSE Race Conditions**: Duplicate events in real-time updates
  - **Memory Leaks**: Log viewer memory growth with large log files
  - **Directory Tree**: Not updating when new sessions are created
- Add health check endpoint validation
- Improve error messages and user feedback for failed operations

## Capabilities

### New Capabilities
- `service-autostart`: Launchd configuration for automatic service startup, restart on failure, and process management
- `navigation`: Active tab visual indicators for navigation menu

### Modified Capabilities
- `error-monitoring`: Enhanced error handling for database access failures and corrupted data, expanded scope to show all task errors
- `session-management`: Fix race conditions in real-time session updates via SSE, fix session click duplication bug, fix resume command generation
- `log-viewer`: Fix memory leaks when viewing large log files
- `directory-organization`: Fix directory tree not refreshing when new sessions appear
- `task-monitoring`: Add user feedback for control operation failures, fix Start/Stop functionality, add running status display, add live log streaming

## Impact

- **Launchd**: New plist file at `~/Library/LaunchAgents/`, fixed task control operations
- **Server**: Error handling improvements in database access layer, task status queries
- **Frontend**: Navigation styling, error monitoring scope expansion, session click handling
- **Memory**: Log viewer optimization to prevent memory growth
- **Real-time updates**: SSE connection management fixes, live log streaming
- **User Experience**: Better feedback for all operations, visible task status
