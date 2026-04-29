## 1. Project Setup

- [ ] 1.1 Add Express, React, and TypeScript dependencies to package.json
- [ ] 1.2 Add SQLite client library (better-sqlite3)
- [ ] 1.3 Add Tailwind CSS and build configuration
- [ ] 1.4 Create directory structure (src/server, src/client, src/shared)
- [ ] 1.5 Configure TypeScript for both server and client builds
- [ ] 1.6 Add build scripts for development and production

## 2. Data Layer - Session Management

- [ ] 2.1 Create TypeScript interfaces for session data structures
- [ ] 2.2 Implement SQLite reader for ~/.claude/sessions.db
- [ ] 2.3 Add query functions for active sessions
- [ ] 2.4 Add query functions for historical sessions with pagination
- [ ] 2.5 Implement session filtering by working directory
- [ ] 2.6 Add session search functionality
- [ ] 2.7 Write unit tests for session data layer

## 3. Data Layer - Launchd Integration

- [ ] 3.1 Create TypeScript interfaces for launchd task data
- [ ] 3.2 Implement launchctl wrapper for listing tasks
- [ ] 3.3 Implement launchctl wrapper for task status queries
- [ ] 3.4 Implement launchctl wrapper for control operations (start/stop/load/unload)
- [ ] 3.5 Add function to read launchd plist files
- [ ] 3.6 Implement log file discovery and reading
- [ ] 3.7 Write unit tests for launchd integration layer

## 4. Data Layer - Directory Organization

- [ ] 4.1 Implement directory tree builder from session/task paths
- [ ] 4.2 Add directory node expansion/collapse logic
- [ ] 4.3 Implement item count aggregation per directory
- [ ] 4.4 Add directory filtering utilities
- [ ] 4.5 Write unit tests for directory organization

## 5. Data Layer - Error Tracking

- [ ] 5.1 Create SQLite database schema for error tracking (errors.db)
- [ ] 5.2 Create TypeScript interfaces for error data structures
- [ ] 5.3 Implement error collection from launchd task runs
- [ ] 5.4 Add query functions for failed runs with filtering
- [ ] 5.5 Implement error dismissal tracking (persist dismissed state)
- [ ] 5.6 Add error grouping by task functionality
- [ ] 5.7 Implement failure rate calculation
- [ ] 5.8 Write unit tests for error tracking layer

## 6. API Server - Express Setup

- [ ] 6.1 Create Express application with TypeScript
- [ ] 6.2 Add CORS middleware for development
- [ ] 6.3 Add error handling middleware
- [ ] 6.4 Configure port from environment variable (default 3737)
- [ ] 6.5 Add health check endpoint

## 7. API Server - Session Endpoints

- [ ] 6.1 Add GET /api/sessions/active endpoint
- [ ] 6.2 Add GET /api/sessions/history endpoint with pagination
- [ ] 6.3 Add GET /api/sessions/:id endpoint for details
- [ ] 6.4 Add GET /api/sessions/search endpoint
- [ ] 6.5 Implement Server-Sent Events endpoint for real-time updates
- [ ] 6.6 Write integration tests for session endpoints

## 7. API Server - Task Endpoints

- [ ] 7.1 Add GET /api/tasks endpoint to list launchd tasks
- [ ] 7.2 Add GET /api/tasks/:id endpoint for task details
- [ ] 7.3 Add GET /api/tasks/:id/runs endpoint for run history
- [ ] 7.4 Add POST /api/tasks/:id/start endpoint
- [ ] 7.5 Add POST /api/tasks/:id/stop endpoint
- [ ] 7.6 Add POST /api/tasks/:id/load endpoint
- [ ] 7.7 Add POST /api/tasks/:id/unload endpoint
- [ ] 7.8 Write integration tests for task endpoints

## 8. API Server - Log Endpoints

- [ ] 8.1 Add GET /api/logs/:taskId/:runId endpoint
- [ ] 8.2 Implement log streaming with chunked responses
- [ ] 8.3 Add GET /api/logs/:taskId/:runId/search endpoint
- [ ] 8.4 Add GET /api/logs/:taskId/:runId/download endpoint
- [ ] 8.5 Add GET /api/logs/:taskId/download endpoint for all runs
- [ ] 8.6 Implement SSE endpoint for live log tailing
- [ ] 8.7 Write integration tests for log endpoints

## 9. API Server - Directory Endpoints

- [ ] 9.1 Add GET /api/directories endpoint for tree structure
- [ ] 9.2 Add GET /api/directories/:path/items endpoint
- [ ] 9.3 Write integration tests for directory endpoints

## 10. API Server - Error Monitoring Endpoints

- [ ] 10.1 Add GET /api/errors endpoint for failed task runs
- [ ] 10.2 Add GET /api/errors/grouped endpoint for errors grouped by task
- [ ] 10.3 Add GET /api/errors/count endpoint for new error count
- [ ] 10.4 Add POST /api/errors/:id/dismiss endpoint
- [ ] 10.5 Add POST /api/errors/dismiss-all/:taskId endpoint
- [ ] 10.6 Add GET /api/errors/dismissed endpoint for dismissed errors
- [ ] 10.7 Write integration tests for error monitoring endpoints

## 11. Frontend - Base Setup

- [ ] 11.1 Create React application with TypeScript
- [ ] 11.2 Configure Tailwind CSS
- [ ] 11.3 Add React Router for navigation
- [ ] 11.4 Create base layout component with navigation
- [ ] 11.5 Add API client utilities with fetch wrapper
- [ ] 11.6 Add TypeScript types for API responses

## 12. Frontend - Directory Tree Component

- [ ] 12.1 Create DirectoryTree component with expand/collapse
- [ ] 12.2 Add item count badges per directory
- [ ] 12.3 Implement directory selection for filtering
- [ ] 12.4 Add context menu for "Open in Finder" and "Open in Terminal"
- [ ] 12.5 Add visual indicators for empty directories

## 13. Frontend - Active Sessions View

- [ ] 13.1 Create SessionList component for active sessions
- [ ] 13.2 Add SessionCard component with key metadata
- [ ] 13.3 Implement real-time updates via SSE
- [ ] 13.4 Add filter controls for model and directory
- [ ] 13.5 Create SessionDetail component for expanded view
- [ ] 13.6 Add visual status indicators (running, idle, tool execution)

## 14. Frontend - Session History View

- [ ] 14.1 Create HistoryList component with pagination
- [ ] 14.2 Add search input with debouncing
- [ ] 14.3 Add date range filter controls
- [ ] 14.4 Create HistoryDetail component for conversation view
- [ ] 14.5 Add syntax highlighting for code in messages
- [ ] 14.6 Implement tool execution display with expandable details

## 15. Frontend - Task Monitoring View

- [ ] 15.1 Create TaskList component for launchd tasks
- [ ] 15.2 Add TaskCard component with status and schedule
- [ ] 15.3 Add error badge display on task cards for recent failures
- [ ] 15.4 Add visual highlighting for tasks with failures in last 24 hours
- [ ] 15.5 Create TaskDetail component with configuration
- [ ] 15.6 Add RunHistory component with timeline view
- [ ] 15.7 Implement control buttons (start/stop/load/unload)
- [ ] 15.8 Add confirmation dialogs for destructive operations
- [ ] 15.9 Add status refresh polling

## 16. Frontend - Log Viewer Component

- [ ] 16.1 Create LogViewer component with virtualized scrolling
- [ ] 16.2 Add syntax highlighting for stdout/stderr
- [ ] 16.3 Implement search within logs with highlighting
- [ ] 16.4 Add auto-scroll toggle for live logs
- [ ] 16.5 Implement live log tailing via SSE
- [ ] 16.6 Add download button with file export
- [ ] 16.7 Add line number display

## 17. Frontend - Error Monitoring View

- [ ] 17.1 Create ErrorDashboard component with recent failures
- [ ] 17.2 Add ErrorCard component showing task, timestamp, exit code, and excerpt
- [ ] 17.3 Implement time range filter (last hour, day, week)
- [ ] 17.4 Add "Group by Task" toggle view
- [ ] 17.5 Display failure rate per task in grouped view
- [ ] 17.6 Create ErrorDetail component with full stderr and context
- [ ] 17.7 Add navigation links from errors to task detail pages
- [ ] 17.8 Implement error dismissal with confirmation
- [ ] 17.9 Add "Dismiss All" for grouped task errors
- [ ] 17.10 Add toggle to show/hide dismissed errors
- [ ] 17.11 Add error count badge in navigation tab
- [ ] 17.12 Implement badge clearing on dashboard view

## 18. Error Handling and UX Polish

- [ ] 18.1 Add error boundary component for React
- [ ] 18.2 Add toast notifications for operations
- [ ] 18.3 Add loading states for all async operations
- [ ] 18.4 Add empty states for lists with no data
- [ ] 18.5 Add keyboard shortcuts documentation modal
- [ ] 18.6 Implement responsive design for smaller screens

## 19. Scripts and Documentation

- [ ] 19.1 Add npm script to start development server
- [ ] 19.2 Add npm script to build production bundle
- [ ] 19.3 Add npm script to run both server and client in dev mode
- [ ] 19.4 Create README.md with setup and usage instructions
- [ ] 19.5 Add inline code comments for complex logic
- [ ] 19.6 Create example .env file with configuration options

## 20. Testing and Validation

- [ ] 20.1 Run all unit tests and verify passing
- [ ] 20.2 Run all integration tests and verify passing
- [ ] 20.3 Test with active Claude Code sessions
- [ ] 20.4 Test all launchd task control operations
- [ ] 20.5 Test log viewing with large log files (>1MB)
- [ ] 20.6 Test directory tree with deep nesting (>5 levels)
- [ ] 20.7 Verify SSE reconnection after network interruption
- [ ] 20.8 Test session search with various queries
- [ ] 20.9 Test error monitoring with actual failed tasks
- [ ] 20.10 Verify error dismissal persists across restarts
- [ ] 20.11 Test error badge updates in real-time

