## 1. Launchd Service Configuration

- [ ] 1.1 Create launchd plist template at scripts/com.anthropic.claude-admin.plist.template
- [ ] 1.2 Add Label, ProgramArguments, WorkingDirectory keys to plist
- [ ] 1.3 Configure RunAtLoad=true and KeepAlive=true for auto-restart
- [ ] 1.4 Set StandardOutPath and StandardErrorPath to ~/Library/Logs/claude-admin/
- [ ] 1.5 Add EnvironmentVariables for PORT and NODE_ENV
- [ ] 1.6 Configure ThrottleInterval=10 to prevent rapid restart loops

## 2. Service Installation Scripts

- [ ] 2.1 Create install-service.sh script to generate plist from template
- [ ] 2.2 Add plist generation logic that replaces {{HOME}} and {{WORKING_DIR}} placeholders
- [ ] 2.3 Add script to create ~/Library/Logs/claude-admin/ directory
- [ ] 2.4 Add launchctl load command to install-service.sh
- [ ] 2.5 Create uninstall-service.sh script with launchctl unload
- [ ] 2.6 Add npm scripts for install-service and uninstall-service
- [ ] 2.7 Update README with service installation instructions

## 3. Health Check Endpoint

- [ ] 3.1 Add GET /api/health endpoint to Express server
- [ ] 3.2 Implement database connectivity check in health endpoint
- [ ] 3.3 Return 200 OK with {"status": "healthy"} when all checks pass
- [ ] 3.4 Return 503 Service Unavailable with error details on failure
- [ ] 3.5 Add health endpoint to API documentation

## 4. Database Error Handling - Session Database

- [ ] 4.1 Add database existence check before opening in session data layer
- [ ] 4.2 Implement exponential backoff retry logic (1s, 2s, 4s) for database access
- [ ] 4.3 Update session queries to catch SQLITE_BUSY errors and retry
- [ ] 4.4 Return empty arrays instead of throwing on database unavailable
- [ ] 4.5 Add structured logging for database errors with error codes
- [ ] 4.6 Open database with SQLITE_OPEN_READONLY flag

## 5. Database Error Handling - Error Database

- [ ] 5.1 Apply same existence check to error tracking database
- [ ] 5.2 Add retry logic to error database queries
- [ ] 5.3 Return empty error arrays on database unavailable
- [ ] 5.4 Update health check to include error database status

## 6. Frontend Database Status Display

- [ ] 6.1 Add "Database unavailable" state to session list component
- [ ] 6.2 Add "Error database unavailable" state to error monitoring view
- [ ] 6.3 Implement auto-reconnect polling every 10 seconds when database unavailable
- [ ] 6.4 Show reconnection success toast when database becomes available

## 7. SSE Race Condition Fixes - Server

- [ ] 7.1 Add connection ID generation and tracking to SSE endpoint
- [ ] 7.2 Implement 100ms debounce on database polling for SSE updates
- [ ] 7.3 Add connection state tracking map (connectionId -> isActive)
- [ ] 7.4 Filter out events for closed connections before sending
- [ ] 7.5 Send full state snapshot on new connection instead of incremental updates
- [ ] 7.6 Clean up connection tracking on client disconnect

## 8. SSE Race Condition Fixes - Client

- [ ] 8.1 Add event deduplication cache on client (Map<eventId, timestamp>)
- [ ] 8.2 Implement event ID checking before processing
- [ ] 8.3 Add 1-second expiration for deduplication cache entries
- [ ] 8.4 Request full state refresh on SSE reconnect
- [ ] 8.5 Add connection state indicator in UI (connected/reconnecting)

## 9. Log Viewer Memory Fixes - Server

- [ ] 9.1 Implement log streaming with 64KB chunks in log endpoint
- [ ] 9.2 Add pagination parameters (offset, limit) to log API
- [ ] 9.3 Update GET /api/logs/:taskId/:runId to support range requests
- [ ] 9.4 Add file size metadata to log endpoint response headers
- [ ] 9.5 Return 413 Payload Too Large for files >50MB without confirmation

## 10. Log Viewer Memory Fixes - Client

- [ ] 10.1 Install and configure virtual scrolling library (react-window or react-virtualized)
- [ ] 10.2 Update LogViewer component to use virtual list for line rendering
- [ ] 10.3 Implement initial load of 1000 lines only
- [ ] 10.4 Add infinite scroll handler to load next 1000 lines on scroll
- [ ] 10.5 Keep only visible + buffer lines in DOM (max 200 elements)
- [ ] 10.6 Add file size warning modal for files >10MB
- [ ] 10.7 Show size and suggest alternatives for files >50MB

## 11. Directory Tree Auto-Refresh

- [ ] 11.1 Add polling interval (5 seconds) to directory tree component
- [ ] 11.2 Implement change detection by comparing session count and max timestamp
- [ ] 11.3 Rebuild directory tree only when changes detected
- [ ] 11.4 Preserve expanded/collapsed state during rebuilds
- [ ] 11.5 Add manual refresh button to directory tree header
- [ ] 11.6 Display "Last updated: [time]" timestamp below tree
- [ ] 11.7 Add loading indicator during tree rebuild

## 12. Task Control Operation Feedback

- [ ] 12.1 Install toast notification library (react-hot-toast or similar)
- [ ] 12.2 Add toast provider to application root
- [ ] 12.3 Show "Starting task..." toast on control operation start
- [ ] 12.4 Update toast to success with checkmark on operation complete
- [ ] 12.5 Show error toast with launchctl error message on failure
- [ ] 12.6 Auto-dismiss success toasts after 3 seconds
- [ ] 12.7 Keep error toasts visible until manual dismissal
- [ ] 12.8 Add inline spinner to task card during operation
- [ ] 12.9 Disable control buttons during operation
- [ ] 12.10 Auto-refresh task status 2 seconds after operation completes

## 13. Testing and Validation

- [ ] 13.1 Test service installation and startup on fresh system
- [ ] 13.2 Test service auto-restart after manual kill
- [ ] 13.3 Test service behavior when port 3737 is in use
- [ ] 13.4 Test database error handling with missing sessions.db
- [ ] 13.5 Test database error handling with corrupted database file
- [ ] 13.6 Test SSE reconnection under poor network conditions
- [ ] 13.7 Test log viewer with files >10MB
- [ ] 13.8 Test directory tree refresh with rapid session creation
- [ ] 13.9 Test all task control operations with error cases
- [ ] 13.10 Verify memory usage stays under 100MB during typical usage
- [ ] 13.11 Test health endpoint returns correct status

## 14. Documentation

- [ ] 14.1 Update README with auto-start setup instructions
- [ ] 14.2 Document service management commands (load/unload/status)
- [ ] 14.3 Add troubleshooting section for common service issues
- [ ] 14.4 Document environment variables for plist configuration
- [ ] 14.5 Add service logs location to documentation
- [ ] 14.6 Document uninstall procedure
