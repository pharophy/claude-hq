# Claude Code Admin Interface

Web-based administration interface for monitoring Claude Code sessions, scheduled tasks, and error tracking.

## Features

- **Session Management**: View active and historical Claude Code sessions with real-time updates
- **Task Monitoring**: Monitor launchd tasks with status, logs, and control operations
- **Error Tracking**: Dashboard for failed scheduled tasks with dismissal and grouping
- **Directory Organization**: Hierarchical view of sessions and tasks by working directory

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
