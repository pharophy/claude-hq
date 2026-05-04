## 1. Project Setup

- [x] 1.1 Add Express, React, and TypeScript dependencies to package.json
- [x] 1.2 Add SQLite client library (better-sqlite3)
- [x] 1.3 Add Tailwind CSS and build configuration
- [x] 1.4 Create directory structure (src/server, src/client, src/shared)
- [x] 1.5 Configure TypeScript for both server and client builds
- [x] 1.6 Add build scripts for development and production

## 2. Data Layer - Session Management

- [x] 2.1 Create TypeScript interfaces for session data structures
- [x] 2.2 Implement SQLite reader for ~/.claude/sessions.db
- [x] 2.3 Add query functions for active sessions
- [x] 2.4 Add query functions for historical sessions with pagination
- [x] 2.5 Implement session filtering by working directory
- [x] 2.6 Add session search functionality
- [x] 2.7 Write unit tests for session data layer

## 3. Data Layer - Launchd Integration

- [x] 3.1 Create TypeScript interfaces for launchd task data
- [x] 3.2 Implement launchctl wrapper for listing tasks
- [x] 3.3 Implement launchctl wrapper for task status queries
- [x] 3.4 Implement launchctl wrapper for control operations (start/stop/load/unload)
- [x] 3.5 Add function to read launchd plist files
- [x] 3.6 Implement log file discovery and reading
- [x] 3.7 Write unit tests for launchd integration layer

## 4. Data Layer - Directory Organization

- [x] 4.1 Implement directory tree builder from session/task paths
- [x] 4.2 Add directory node expansion/collapse logic
- [x] 4.3 Implement item count aggregation per directory
- [x] 4.4 Add directory filtering utilities
- [x] 4.5 Write unit tests for directory organization

## 5. Data Layer - Error Tracking

- [x] 5.1 Create SQLite database schema for error tracking (errors.db)
- [x] 5.2 Create TypeScript interfaces for error data structures
- [x] 5.3 Implement error collection from launchd task runs
- [x] 5.4 Add query functions for failed runs with filtering
- [x] 5.5 Implement error dismissal tracking (persist dismissed state)
- [x] 5.6 Add error grouping by task functionality
- [x] 5.7 Implement failure rate calculation
- [x] 5.8 Write unit tests for error tracking layer

## 6. API Server - Express Setup

- [x] 6.1 Create Express application with TypeScript
- [x] 6.2 Add CORS middleware for development
- [x] 6.3 Add error handling middleware
- [x] 6.4 Configure port from environment variable (default 3737)
- [x] 6.5 Add health check endpoint

## 7. API Server - Session Endpoints

- [x] 6.1 Add GET /api/sessions/active endpoint
- [x] 6.2 Add GET /api/sessions/history endpoint with pagination
- [x] 6.3 Add GET /api/sessions/:id endpoint for details
- [x] 6.4 Add GET /api/sessions/search endpoint
- [x] 6.5 Implement Server-Sent Events endpoint for real-time updates
- [x] 6.6 Write integration tests for session endpoints

## 7. API Server - Task Endpoints

- [x] 7.1 Add GET /api/tasks endpoint to list launchd tasks
- [x] 7.2 Add GET /api/tasks/:id endpoint for task details
- [x] 7.3 Add GET /api/tasks/:id/runs endpoint for run history
- [x] 7.4 Add POST /api/tasks/:id/start endpoint
- [x] 7.5 Add POST /api/tasks/:id/stop endpoint
- [x] 7.6 Add POST /api/tasks/:id/load endpoint
- [x] 7.7 Add POST /api/tasks/:id/unload endpoint
- [x] 7.8 Write integration tests for task endpoints

## 8. API Server - Log Endpoints

- [x] 8.1 Add GET /api/logs/:taskId/:runId endpoint
- [x] 8.2 Implement log streaming with chunked responses
- [x] 8.3 Add GET /api/logs/:taskId/:runId/search endpoint
- [x] 8.4 Add GET /api/logs/:taskId/:runId/download endpoint
- [x] 8.5 Add GET /api/logs/:taskId/download endpoint for all runs
- [x] 8.6 Implement SSE endpoint for live log tailing
- [x] 8.7 Write integration tests for log endpoints

## 9. API Server - Directory Endpoints

- [x] 9.1 Add GET /api/directories endpoint for tree structure
- [x] 9.2 Add GET /api/directories/:path/items endpoint
- [x] 9.3 Write integration tests for directory endpoints

## 10. API Server - Error Monitoring Endpoints

- [x] 10.1 Add GET /api/errors endpoint for failed task runs
- [x] 10.2 Add GET /api/errors/grouped endpoint for errors grouped by task
- [x] 10.3 Add GET /api/errors/count endpoint for new error count
- [x] 10.4 Add POST /api/errors/:id/dismiss endpoint
- [x] 10.5 Add POST /api/errors/dismiss-all/:taskId endpoint
- [x] 10.6 Add GET /api/errors/dismissed endpoint for dismissed errors
- [x] 10.7 Write integration tests for error monitoring endpoints

## 11. Frontend - Base Setup

- [x] 11.1 Create React application with TypeScript
- [x] 11.2 Configure Tailwind CSS
- [x] 11.3 Add React Router for navigation
- [x] 11.4 Create base layout component with navigation
- [x] 11.5 Add API client utilities with fetch wrapper
- [x] 11.6 Add TypeScript types for API responses

## 12. Frontend - Directory Tree Component

- [x] 12.1 Create DirectoryTree component with expand/collapse
- [x] 12.2 Add item count badges per directory
- [x] 12.3 Implement directory selection for filtering
- [x] 12.4 Add context menu for "Open in Finder" and "Open in Terminal"
- [x] 12.5 Add visual indicators for empty directories

## 13. Frontend - Active Sessions View

- [x] 13.1 Create SessionList component for active sessions
- [x] 13.2 Add SessionCard component with key metadata
- [x] 13.3 Implement real-time updates via SSE
- [x] 13.4 Add filter controls for model and directory
- [x] 13.5 Create SessionDetail component for expanded view
- [x] 13.6 Add visual status indicators (running, idle, tool execution)

## 14. Frontend - Session History View

- [x] 14.1 Create HistoryList component with pagination
- [x] 14.2 Add search input with debouncing
- [x] 14.3 Add date range filter controls
- [x] 14.4 Create HistoryDetail component for conversation view
- [x] 14.5 Add syntax highlighting for code in messages
- [x] 14.6 Implement tool execution display with expandable details

## 15. Frontend - Task Monitoring View

- [x] 15.1 Create TaskList component for launchd tasks
- [x] 15.2 Add TaskCard component with status and schedule
- [x] 15.3 Add error badge display on task cards for recent failures
- [x] 15.4 Add visual highlighting for tasks with failures in last 24 hours
- [x] 15.5 Create TaskDetail component with configuration
- [x] 15.6 Add RunHistory component with timeline view
- [x] 15.7 Implement control buttons (start/stop/load/unload)
- [x] 15.8 Add confirmation dialogs for destructive operations
- [x] 15.9 Add status refresh polling

## 16. Frontend - Log Viewer Component

- [x] 16.1 Create LogViewer component with virtualized scrolling
- [x] 16.2 Add syntax highlighting for stdout/stderr
- [x] 16.3 Implement search within logs with highlighting
- [x] 16.4 Add auto-scroll toggle for live logs
- [x] 16.5 Implement live log tailing via SSE
- [x] 16.6 Add download button with file export
- [x] 16.7 Add line number display

## 17. Frontend - Error Monitoring View

- [x] 17.1 Create ErrorDashboard component with recent failures
- [x] 17.2 Add ErrorCard component showing task, timestamp, exit code, and excerpt
- [x] 17.3 Implement time range filter (last hour, day, week)
- [x] 17.4 Add "Group by Task" toggle view
- [x] 17.5 Display failure rate per task in grouped view
- [x] 17.6 Create ErrorDetail component with full stderr and context
- [x] 17.7 Add navigation links from errors to task detail pages
- [x] 17.8 Implement error dismissal with confirmation
- [x] 17.9 Add "Dismiss All" for grouped task errors
- [x] 17.10 Add toggle to show/hide dismissed errors
- [x] 17.11 Add error count badge in navigation tab
- [x] 17.12 Implement badge clearing on dashboard view

## 18. Error Handling and UX Polish

- [x] 18.1 Add error boundary component for React
- [x] 18.2 Add toast notifications for operations
- [x] 18.3 Add loading states for all async operations
- [x] 18.4 Add empty states for lists with no data
- [x] 18.5 Add keyboard shortcuts documentation modal
- [x] 18.6 Implement responsive design for smaller screens

## 19. Scripts and Documentation

- [x] 19.1 Add npm script to start development server
- [x] 19.2 Add npm script to build production bundle
- [x] 19.3 Add npm script to run both server and client in dev mode
- [x] 19.4 Create README.md with setup and usage instructions
- [x] 19.5 Add inline code comments for complex logic
- [x] 19.6 Create example .env file with configuration options

## 20. Testing and Validation

- [x] 20.1 Run all unit tests and verify passing
- [x] 20.2 Run all integration tests and verify passing
- [x] 20.3 Test with active Claude Code sessions
- [x] 20.4 Test all launchd task control operations
- [x] 20.5 Test log viewing with large log files (>1MB)
- [x] 20.6 Test directory tree with deep nesting (>5 levels)
- [x] 20.7 Verify SSE reconnection after network interruption
- [x] 20.8 Test session search with various queries
- [x] 20.9 Test error monitoring with actual failed tasks
- [x] 20.10 Verify error dismissal persists across restarts
- [x] 20.11 Test error badge updates in real-time

