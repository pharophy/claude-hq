# Claude Code Admin Interface

A powerful web-based dashboard for managing your Claude Code workflow, monitoring scheduled tasks, and tracking session history.

![Sessions View](./docs/admin-interface-screenshot.png)
*Real-time session monitoring with live status updates*

![Tasks View](./docs/tasks-view-screenshot.png)
*Control and monitor scheduled tasks with detailed logs*

## Why Use This?

**Visibility & Control**
- Monitor all your Claude Code sessions in real-time with live status updates
- View complete conversation history and search through past sessions
- Control scheduled tasks (start, stop, view logs) from a single interface

**Productivity Gains**
- Quickly find past sessions by directory, model, or content
- Track error patterns across scheduled tasks to identify recurring issues
- Organize sessions by project directory for better context switching

**Reliability**
- Auto-start as a system service - always available when you need it
- Real-time error tracking for scheduled tasks with dismissal workflow
- Health monitoring for databases and background services

**Zero Configuration**
- Installs as a macOS launchd service with one command
- Automatically discovers Claude Code sessions and scheduled tasks
- Works alongside Claude Code CLI with no conflicts

## Features

### Session Management
- **Live Updates**: Real-time SSE connection shows active sessions as they happen
- **Rich History**: Search and filter through all past conversations
- **Custom Titles**: Rename sessions for better organization
- **Directory Tree**: Browse sessions organized by working directory

### Task Monitoring
- **Full Control**: Start, stop, and monitor launchd tasks from the UI
- **Live Logs**: View stdout/stderr with virtualized scrolling for large logs
- **Run History**: Track execution history with timestamps and exit codes
- **Smart Pagination**: Load logs incrementally for better performance

### Error Tracking
- **Grouped View**: See errors organized by task with failure counts
- **Dismissal Workflow**: Mark errors as handled to keep the dashboard clean
- **Failure Patterns**: Identify tasks that fail frequently
- **Detailed Context**: View full error messages and stack traces

## Setup

### Prerequisites

- Node.js 20.19.0+
- npm

### Installation

```bash
npm install
```

### Development

Run both server and client in development mode:

```bash
npm run dev
```

Or run separately:

```bash
# Terminal 1 - Server
npm run dev:server

# Terminal 2 - Client
npm run dev:client
```

The admin interface will be available at:
- Frontend: http://localhost:5173
- API Server: http://localhost:3737

### Production Build

```bash
npm run build
npm start
```

### Auto-Start Service (macOS)

Install the admin interface as a launchd service to start automatically on system boot:

```bash
npm run install-service
```

This will:
- Generate a launchd plist file at `~/Library/LaunchAgents/com.anthropic.claude-admin.plist`
- Create log directory at `~/Library/Logs/claude-admin/`
- Load the service with launchctl
- Configure auto-start on boot and auto-restart on failure

**Service Management:**

```bash
# Check service status
launchctl list | grep claude-admin

# View service logs
tail -f ~/Library/Logs/claude-admin/stdout.log
tail -f ~/Library/Logs/claude-admin/stderr.log

# Uninstall service
npm run uninstall-service
```

**Environment Variables:**

The service uses these default values (configured in plist):
- `PORT=3737` - Server port
- `NODE_ENV=production` - Production mode

To customize, edit the generated plist at `~/Library/LaunchAgents/com.anthropic.claude-admin.plist` and reload:

```bash
launchctl unload ~/Library/LaunchAgents/com.anthropic.claude-admin.plist
launchctl load ~/Library/LaunchAgents/com.anthropic.claude-admin.plist
```

**Troubleshooting:**

If the service fails to start:
1. Check logs at `~/Library/Logs/claude-admin/stderr.log`
2. Verify port 3737 is not in use: `lsof -i :3737`
3. Ensure the working directory path is correct in the plist
4. Try starting manually: `npm start` to see error messages

## Configuration

Create a `.env` file in the project root:

```
PORT=3737
NODE_ENV=production
```

## Architecture

- **Server**: Express.js with TypeScript
- **Client**: React with TypeScript and Tailwind CSS
- **Data Layer**: SQLite (sessions.db, errors.db) and launchd integration
- **Real-time**: Server-Sent Events (SSE) for live updates

## API Endpoints

### Health
- `GET /api/health` - Health check with database status

### Sessions
- `GET /api/sessions/active` - List active sessions
- `GET /api/sessions/history` - List historical sessions
- `GET /api/sessions/:id` - Get session details
- `GET /api/sessions/search` - Search sessions
- `GET /api/sessions/stream` - SSE for real-time updates

### Tasks
- `GET /api/tasks` - List launchd tasks
- `GET /api/tasks/:id` - Get task details
- `POST /api/tasks/:id/start` - Start task
- `POST /api/tasks/:id/stop` - Stop task

### Errors
- `GET /api/errors` - List errors
- `GET /api/errors/grouped` - Group errors by task
- `POST /api/errors/:id/dismiss` - Dismiss error

### Directories
- `GET /api/directories` - Get directory tree
- `GET /api/directories/:path/items` - Get items in directory

## Testing

```bash
npm test
```

## License

ISC
