## 1. Critical UI Bug Fixes

- [ ] 1.1 Add active tab indicator styling to navigation (highlight current tab)
- [ ] 1.2 Update navigation component to apply active class based on current route
- [ ] 1.3 Test tab highlighting works correctly when switching between views

## 2. Task Control Bug Fixes

- [ ] 2.1 Debug and fix Start button functionality for launchd tasks
- [ ] 2.2 Debug and fix Stop button functionality for launchd tasks
- [ ] 2.3 Add task status query to detect if task instance is currently running
- [ ] 2.4 Display "Running" badge on task cards when instance is active
- [ ] 2.5 Add PID display for running task instances
- [ ] 2.6 Implement live log streaming endpoint for running tasks
- [ ] 2.7 Add live logs viewer that auto-updates when task is running
- [ ] 2.8 Add "View Live Logs" button that appears only when task is running

## 3. Error Monitoring Scope Fix

- [ ] 3.1 Update error query to fetch last 5 runs from ALL launchd tasks
- [ ] 3.2 Remove filtering that limits errors to specific task names
- [ ] 3.3 Ensure error dashboard shows mixed results from all monitored tasks
- [ ] 3.4 Add task name prominently to error cards for easy identification
- [ ] 3.5 Test error dashboard displays errors from multiple different tasks

## 4. Session Click Bug Fix

- [ ] 4.1 Debug session click handler to identify why it triggers history replication
- [ ] 4.2 Fix session detail view to not modify session state on first click
- [ ] 4.3 Ensure session remains only in Active view when clicked
- [ ] 4.4 Add console logging to track session state changes during click
- [ ] 4.5 Test clicking multiple active sessions doesn't duplicate them to history


## 5. Session Resume Bug Fix

- [ ] 5.1 Debug Resume button to identify why session ID is missing from command
- [ ] 5.2 Fix resume command generation to include session ID parameter
- [ ] 5.3 Ensure clipboard contains complete command: `claude resume <session-id>`
- [ ] 5.4 Test Resume button copies working command for both active and historical sessions
- [ ] 5.5 Verify copied command successfully resumes the correct session
## 6. Launchd Service Configuration

- [ ] 6.1 Create launchd plist template at scripts/com.anthropic.claude-admin.plist.template
- [ ] 6.2 Add Label, ProgramArguments, WorkingDirectory keys to plist
- [ ] 6.3 Configure RunAtLoad=true and KeepAlive=true for auto-restart
- [ ] 6.4 Set StandardOutPath and StandardErrorPath to ~/Library/Logs/claude-admin/
- [ ] 6.5 Add EnvironmentVariables for PORT and NODE_ENV
- [ ] 6.6 Configure ThrottleInterval=10 to prevent rapid restart loops

## 7. Service Installation Scripts

- [ ] 7.1 Create install-service.sh script to generate plist from template
- [ ] 7.2 Add plist generation logic that replaces {{HOME}} and {{WORKING_DIR}} placeholders
- [ ] 7.3 Add script to create ~/Library/Logs/claude-admin/ directory
- [ ] 7.4 Add launchctl load command to install-service.sh
- [ ] 7.5 Create uninstall-service.sh script with launchctl unload
- [ ] 7.6 Add npm scripts for install-service and uninstall-service
- [ ] 7.7 Update README with service installation instructions

## 8. Health Check Endpoint

- [ ] 8.1 Add GET /api/health endpoint to Express server
- [ ] 8.2 Implement database connectivity check in health endpoint
- [ ] 8.3 Return 200 OK with {"status": "healthy"} when all checks pass
- [ ] 8.4 Return 503 Service Unavailable with error details on failure
- [ ] 8.5 Add health endpoint to API documentation

## 9. Database Error Handling - Session Database

- [ ] 9.1 Add database existence check before opening in session data layer
- [ ] 9.2 Implement exponential backoff retry logic (1s, 2s, 4s) for database access
- [ ] 9.3 Update session queries to catch SQLITE_BUSY errors and retry
- [ ] 9.4 Return empty arrays instead of throwing on database unavailable
- [ ] 9.5 Add structured logging for database errors with error codes
- [ ] 9.6 Open database with SQLITE_OPEN_READONLY flag

## 10. Database Error Handling - Error Database

- [ ] 10.1 Apply same existence check to error tracking database
- [ ] 10.2 Add retry logic to error database queries
- [ ] 10.3 Return empty error arrays on database unavailable
- [ ] 10.4 Update health check to include error database status

## 11. Frontend Database Status Display

- [ ] 11.1 Add "Database unavailable" state to session list component
- [ ] 11.2 Add "Error database unavailable" state to error monitoring view
- [ ] 11.3 Implement auto-reconnect polling every 10 seconds when database unavailable
- [ ] 11.4 Show reconnection success toast when database becomes available

## 12. SSE Race Condition Fixes - Server

- [ ] 12.1 Add connection ID generation and tracking to SSE endpoint
- [ ] 12.2 Implement 100ms debounce on database polling for SSE updates
- [ ] 12.3 Add connection state tracking map (connectionId -> isActive)
- [ ] 12.4 Filter out events for closed connections before sending
- [ ] 12.5 Send full state snapshot on new connection instead of incremental updates
- [ ] 12.6 Clean up connection tracking on client disconnect

## 13. SSE Race Condition Fixes - Client

- [ ] 13.1 Add event deduplication cache on client (Map<eventId, timestamp>)
- [ ] 13.2 Implement event ID checking before processing
- [ ] 13.3 Add 1-second expiration for deduplication cache entries
- [ ] 13.4 Request full state refresh on SSE reconnect
- [ ] 13.5 Add connection state indicator in UI (connected/reconnecting)

## 14. Log Viewer Memory Fixes - Server

- [ ] 14.1 Implement log streaming with 64KB chunks in log endpoint
- [ ] 14.2 Add pagination parameters (offset, limit) to log API
- [ ] 14.3 Update GET /api/logs/:taskId/:runId to support range requests
- [ ] 14.4 Add file size metadata to log endpoint response headers
- [ ] 14.5 Return 413 Payload Too Large for files >50MB without confirmation

## 15. Log Viewer Memory Fixes - Client

- [ ] 15.1 Install and configure virtual scrolling library (react-window or react-virtualized)
- [ ] 15.2 Update LogViewer component to use virtual list for line rendering
- [ ] 15.3 Implement initial load of 1000 lines only
- [ ] 15.4 Add infinite scroll handler to load next 1000 lines on scroll
- [ ] 15.5 Keep only visible + buffer lines in DOM (max 200 elements)
- [ ] 15.6 Add file size warning modal for files >10MB
- [ ] 15.7 Show size and suggest alternatives for files >50MB

## 16. Directory Tree Auto-Refresh

- [ ] 16.1 Add polling interval (5 seconds) to directory tree component
- [ ] 16.2 Implement change detection by comparing session count and max timestamp
- [ ] 16.3 Rebuild directory tree only when changes detected
- [ ] 16.4 Preserve expanded/collapsed state during rebuilds
- [ ] 16.5 Add manual refresh button to directory tree header
- [ ] 16.6 Display "Last updated: [time]" timestamp below tree
- [ ] 16.7 Add loading indicator during tree rebuild

## 17. Task Control Operation Feedback

- [ ] 17.1 Install toast notification library (react-hot-toast or similar)
- [ ] 17.2 Add toast provider to application root
- [ ] 17.3 Show "Starting task..." toast on control operation start
- [ ] 17.4 Update toast to success with checkmark on operation complete
- [ ] 17.5 Show error toast with launchctl error message on failure
- [ ] 17.6 Auto-dismiss success toasts after 3 seconds
- [ ] 17.7 Keep error toasts visible until manual dismissal
- [ ] 17.8 Add inline spinner to task card during operation
- [ ] 17.9 Disable control buttons during operation
- [ ] 17.10 Auto-refresh task status 2 seconds after operation completes

## 18. Testing and Validation

- [ ] 18.1 Test service installation and startup on fresh system
- [ ] 18.2 Test service auto-restart after manual kill
- [ ] 18.3 Test service behavior when port 3737 is in use
- [ ] 18.4 Test database error handling with missing sessions.db
- [ ] 18.5 Test database error handling with corrupted database file
- [ ] 18.6 Test SSE reconnection under poor network conditions
- [ ] 18.7 Test log viewer with files >10MB
- [ ] 18.8 Test directory tree refresh with rapid session creation
- [ ] 18.9 Test all task control operations with error cases
- [ ] 18.10 Verify memory usage stays under 100MB during typical usage
- [ ] 18.11 Test health endpoint returns correct status

## 19. Documentation

- [ ] 19.1 Update README with auto-start setup instructions
- [ ] 19.2 Document service management commands (load/unload/status)
- [ ] 19.3 Add troubleshooting section for common service issues
- [ ] 19.4 Document environment variables for plist configuration
- [ ] 19.5 Add service logs location to documentation
- [ ] 19.6 Document uninstall procedure
