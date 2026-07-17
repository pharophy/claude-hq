## Context

Claude Code stores session data, configuration, and logs in `~/.claude/`. The system uses SQLite databases for session tracking and file-based logs for tool execution. Launchd tasks created via Claude Code's CronCreate tool are registered with macOS launchd and stored in `~/Library/LaunchAgents/`. Currently, users have no visibility into this data without manually inspecting files and running launchctl commands.

The admin interface needs to work alongside running Claude Code sessions without interfering with their operation. It should be read-only by default, with task control operations (start/stop/unload) being explicit user actions.

## Goals / Non-Goals

**Goals:**
- Provide read-only visibility into Claude Code sessions and launchd tasks
- Enable safe control operations for launchd tasks (start/stop/load/unload)
- Organize data hierarchically by working directory
- Support real-time updates for active sessions
- Make logs searchable and exportable
- Surface task failures prominently with error monitoring dashboard

**Non-Goals:**
- Modifying Claude Code's core session management
- Editing session history or conversation content
- Creating or editing launchd task configurations (only control operations)
- Multi-user support (single-user local admin interface)
- Remote access or authentication (local-only web interface)

## Decisions

### Architecture: Electron vs Web Server
**Decision:** Use a local web server (Express + React) instead of Electron.

**Rationale:** 
- Lighter weight - no bundled Chromium
- Can be run as background service
- Browser-based access is sufficient for admin tasks
- Easier to integrate with existing Node.js tooling

**Alternative considered:** Electron would provide native OS integration but adds significant bundle size and complexity for a monitoring tool.

### Data Layer: Direct File Access vs Service
**Decision:** Direct file system and SQLite access from the server.

**Rationale:**
- Claude Code data is already in structured formats (SQLite for sessions, JSON for config)
- No need for IPC or service layer for read-only operations
- Simpler architecture with fewer moving parts
- Launchctl CLI can be wrapped for task operations

**Alternative considered:** Creating a shared service that both Claude Code and admin interface use would provide cleaner abstraction but requires modifying Claude Code itself.

### Frontend: Framework Choice
**Decision:** React with TypeScript and Tailwind CSS.

**Rationale:**
- React provides component reusability for complex UI (tree views, log viewers)
- TypeScript ensures type safety for session/task data structures
- Tailwind enables rapid UI development without custom CSS
- Good ecosystem for real-time updates (React hooks + WebSocket/SSE)

### Real-time Updates: WebSocket vs Server-Sent Events
**Decision:** Server-Sent Events (SSE) for real-time session updates.

**Rationale:**
- One-way communication from server to client (perfect for monitoring)
- Simpler than WebSocket for read-only scenarios
- Automatic reconnection built-in
- Works over standard HTTP

**Alternative considered:** WebSocket would enable bidirectional communication but adds complexity we don't need for monitoring.

### Session Data Storage
**Decision:** Read from Claude Code's existing SQLite database at `~/.claude/sessions.db`.

**Rationale:**
- No need to duplicate data
- Always shows current state
- Leverages Claude Code's existing data structures

**Risk:** Database schema changes in Claude Code could break the admin interface. Mitigation: Use defensive SQL queries and handle missing columns gracefully.

### Launchd Integration
**Decision:** Shell out to `launchctl` command for task operations.

**Rationale:**
- launchctl is the standard way to interact with launchd
- No need for complex plist parsing libraries
- Straightforward to map commands (load/unload/start/stop)

**Alternative considered:** Parsing plist files directly would give more control but adds complexity and fragility.

### Error Storage: Database vs In-Memory
**Decision:** Store error dismissal state in a local SQLite database (separate from Claude's db).

**Rationale:**
- Persists dismissals across restarts
- Allows querying error history efficiently
- Can track error patterns over time
- Minimal storage overhead (just metadata, not full logs)

**Alternative considered:** In-memory only would be simpler but loses state on restart, requiring users to re-dismiss known errors.

### Directory Organization
**Decision:** Build directory tree from session/task working directories on demand.

**Rationale:**
- Dynamic - adapts to any directory structure
- No hardcoded paths or assumptions
- Works with any user's file system layout

## Risks / Trade-offs

**[Risk] Claude Code database schema changes** → Mitigation: Version detection and graceful degradation if schema doesn't match expectations

**[Risk] Concurrent SQLite access** → Mitigation: Use WAL mode and read-only connections to avoid locking issues with active Claude sessions

**[Risk] Launchctl permissions** → Mitigation: Clear error messages if operations fail due to permissions; guide user to grant access

**[Risk] Large log files** → Mitigation: Stream logs in chunks rather than loading entire files into memory; implement pagination

**[Trade-off] Real-time accuracy** → SSE polling interval (1-2s) means slight delay in updates, but acceptable for monitoring use case

**[Trade-off] Memory usage** → Keeping full session history in memory could be expensive; implement lazy loading and pagination for historical data

## Migration Plan

N/A - This is a new standalone application that doesn't modify existing systems.

## Open Questions

1. Should the admin interface auto-start when Claude Code launches, or run on-demand?
2. What port should the web server use? (Default: 3737, configurable via env var)
3. Should we persist UI preferences (collapsed directories, filters) or reset on each launch?
