## Why

Claude Code users need visibility into their active and past sessions, scheduled tasks, and overall usage patterns. Currently, there's no centralized interface to monitor Claude Code activity, making it difficult to track session history, debug scheduled tasks, or understand working directory usage patterns.

## What Changes

- Add web-based administration interface for Claude Code monitoring
- Create session viewer for active and historical sessions
- Add launchd task monitor with run history and logs
- Implement working directory-based organization
- Provide real-time session status updates
- Enable log viewing per task run
- Add error monitoring dashboard for failed scheduled tasks

## Capabilities

### New Capabilities
- `session-management`: Track and display active Claude Code sessions with real-time status
- `session-history`: Browse and search past Claude Code sessions organized by working directory
- `task-monitoring`: Monitor Claude-created launchd tasks with run history and status
- `log-viewer`: View and search logs for individual task runs
- `directory-organization`: Group sessions and tasks by working directory hierarchy
- `error-monitoring`: Dashboard for failed scheduled tasks with error details and notifications

### Modified Capabilities
<!-- No existing capabilities are being modified -->

## Impact

- New TypeScript/Node.js web application in project root
- Integration with Claude Code session data (likely in `~/.claude/`)
- Integration with macOS launchd for task monitoring
- File system access to read Claude Code logs and session data
- Web server for the admin interface
