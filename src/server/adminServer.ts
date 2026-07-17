import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import { SessionDatabase } from './data/sessionDatabase';
import { LaunchdService } from './data/launchdService';
import { ErrorTrackingDatabase } from './data/errorTrackingDatabase';
import { DirectoryOrganizer } from './data/directoryOrganizer';

export class AdminServer {
  private app: Express;
  private sessionDb: SessionDatabase;
  private launchdService: LaunchdService;
  private errorDb: ErrorTrackingDatabase;
  private directoryOrganizer: DirectoryOrganizer;
  private port: number;
  private sseConnections: Map<string, { res: Response; lastSent: number }>;
  private lastDbState: string;

  constructor(port: number = 3737) {
    this.app = express();
    this.port = port;
    this.sseConnections = new Map();
    this.lastDbState = '';

    this.sessionDb = new SessionDatabase();
    this.launchdService = new LaunchdService();
    this.errorDb = new ErrorTrackingDatabase();
    this.directoryOrganizer = new DirectoryOrganizer();

    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware(): void {
    this.app.use(cors({
      origin: process.env.NODE_ENV === 'production' ? false : 'http://localhost:5173',
      credentials: true,
    }));
    this.app.use(express.json());

    // Serve static files in production
    if (process.env.NODE_ENV === 'production') {
      // When running via tsx, __dirname is src/server
      // When running compiled, __dirname is dist/server/server
      // Client files are always in dist/client
      const clientPath = path.join(__dirname, '../../dist/client');
      console.log('Serving static files from:', clientPath);
      console.log('Static files exist:', require('fs').existsSync(clientPath));
      this.app.use(express.static(clientPath));
    }

    this.app.use(this.errorHandler.bind(this));
  }

  private errorHandler(err: Error, req: Request, res: Response, next: NextFunction): void {
    console.error('Error:', err);
    res.status(500).json({
      error: 'Internal server error',
      message: process.env.NODE_ENV === 'development' ? err.message : undefined,
    });
  }

  private setupRoutes(): void {
    this.app.get('/health', async (req: Request, res: Response) => {
      try {
        const health: any = {
          status: 'healthy',
          timestamp: new Date().toISOString(),
          checks: {}
        };

        // Check session database
        try {
          const sessions = await this.sessionDb.getActiveSessions();
          health.checks.sessionDatabase = {
            status: 'healthy',
            sessionCount: sessions.length
          };
        } catch (error: any) {
          health.status = 'unhealthy';
          health.checks.sessionDatabase = {
            status: 'unhealthy',
            error: error.message
          };
        }

        // Check error database
        try {
          const errorCount = this.errorDb.getNewErrorCount();
          health.checks.errorDatabase = {
            status: 'healthy',
            errorCount
          };
        } catch (error: any) {
          health.status = 'unhealthy';
          health.checks.errorDatabase = {
            status: 'unhealthy',
            error: error.message
          };
        }

        // Check launchd service
        try {
          const tasks = await this.launchdService.listTasks();
          health.checks.launchdService = {
            status: 'healthy',
            taskCount: tasks.length
          };
        } catch (error: any) {
          health.status = 'unhealthy';
          health.checks.launchdService = {
            status: 'unhealthy',
            error: error.message
          };
        }

        const statusCode = health.status === 'healthy' ? 200 : 503;
        res.status(statusCode).json(health);
      } catch (error) {
        console.error('Health check error:', error);
        res.status(503).json({
          status: 'unhealthy',
          timestamp: new Date().toISOString(),
          error: 'Health check failed'
        });
      }
    });

    this.app.get('/api/sessions/active', (req: Request, res: Response) => {
      try {
        const { workingDirectory, model } = req.query;
        const filters = {
          workingDirectory: workingDirectory as string | undefined,
          model: model as string | undefined,
        };

        const sessions = this.sessionDb.getActiveSessions(filters);
        res.json({ sessions });
      } catch (error) {
        console.error('Error fetching active sessions:', error);
        res.status(500).json({ error: 'Failed to fetch active sessions' });
      }
    });

    this.app.get('/api/sessions/history', (req: Request, res: Response) => {
      try {
        const page = parseInt(req.query.page as string) || 1;
        const pageSize = parseInt(req.query.pageSize as string) || 50;
        const { workingDirectory, model, startDate, endDate } = req.query;

        const filters = {
          workingDirectory: workingDirectory as string | undefined,
          model: model as string | undefined,
          startDate: startDate ? new Date(startDate as string) : undefined,
          endDate: endDate ? new Date(endDate as string) : undefined,
        };

        const result = this.sessionDb.getHistoricalSessions(page, pageSize, filters);
        res.json(result);
      } catch (error) {
        console.error('Error fetching session history:', error);
        res.status(500).json({ error: 'Failed to fetch session history' });
      }
    });

    // SSE route MUST come before :id route to avoid matching "stream" as an ID
    this.app.get('/api/sessions/stream', (req: Request, res: Response) => {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

      // Generate unique connection ID
      const connectionId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      this.sseConnections.set(connectionId, { res, lastSent: 0 });

      console.log(`SSE connection opened: ${connectionId} (total: ${this.sseConnections.size})`);

      const sendUpdate = () => {
        try {
          // Check if connection is still active
          const conn = this.sseConnections.get(connectionId);
          if (!conn) return;

          const sessions = this.sessionDb.getActiveSessions();
          const currentState = JSON.stringify(sessions);

          // Debounce: Only send if state changed AND at least 100ms passed
          const now = Date.now();
          if (currentState === this.lastDbState && now - conn.lastSent < 100) {
            return;
          }

          // Send full state snapshot with event ID for deduplication
          const eventId = `${Date.now()}-${connectionId}`;
          res.write(`id: ${eventId}\n`);
          res.write(`data: ${JSON.stringify({ sessions, eventId })}\n\n`);

          conn.lastSent = now;
          this.lastDbState = currentState;
        } catch (error: any) {
          console.error('Error streaming sessions:', {
            error: error.message,
            connectionId
          });
        }
      };

      // Send initial snapshot immediately
      sendUpdate();

      // Poll for updates every 2 seconds
      const interval = setInterval(sendUpdate, 2000);

      req.on('close', () => {
        clearInterval(interval);
        this.sseConnections.delete(connectionId);
        console.log(`SSE connection closed: ${connectionId} (remaining: ${this.sseConnections.size})`);
      });
    });

    this.app.get('/api/sessions/:id', (req: Request, res: Response) => {
      try {
        const id = req.params.id as string;
        const session = this.sessionDb.getSession(id);

        if (!session) {
          res.status(404).json({ error: 'Session not found' });
          return;
        }

        res.json(session);
      } catch (error) {
        console.error('Error fetching session:', error);
        res.status(500).json({ error: 'Failed to fetch session' });
      }
    });

    this.app.get('/api/sessions/:id/summary', async (req: Request, res: Response) => {
      try {
        const id = req.params.id as string;
        const summary = await this.sessionDb.generateSessionSummary(id);

        if (!summary) {
          res.status(404).json({ error: 'Session not found or no summary available' });
          return;
        }

        res.json({ summary });
      } catch (error) {
        console.error('Error generating summary:', error);
        res.status(500).json({ error: 'Failed to generate summary' });
      }
    });

    this.app.patch('/api/sessions/:id/title', (req: Request, res: Response) => {
      try {
        const id = req.params.id as string;
        const { title } = req.body;

        if (!title || typeof title !== 'string') {
          res.status(400).json({ error: 'Title is required' });
          return;
        }

        const success = this.sessionDb.updateSessionTitle(id, title);

        if (!success) {
          res.status(500).json({ error: 'Failed to update title' });
          return;
        }

        res.json({ success: true });
      } catch (error) {
        console.error('Error updating session title:', error);
        res.status(500).json({ error: 'Failed to update title' });
      }
    });

    this.app.get('/api/sessions/search', (req: Request, res: Response) => {
      try {
        const { query } = req.query;
        const page = parseInt(req.query.page as string) || 1;
        const pageSize = parseInt(req.query.pageSize as string) || 50;

        if (!query || typeof query !== 'string') {
          res.status(400).json({ error: 'Query parameter is required' });
          return;
        }

        const result = this.sessionDb.searchSessions(query, page, pageSize);
        res.json(result);
      } catch (error) {
        console.error('Error searching sessions:', error);
        res.status(500).json({ error: 'Failed to search sessions' });
      }
    });

    this.app.get('/api/tasks', async (req: Request, res: Response) => {
      try {
        const tasks = await this.launchdService.listTasks();
        res.json({ tasks });
      } catch (error) {
        console.error('Error listing tasks:', error);
        res.status(500).json({ error: 'Failed to list tasks' });
      }
    });

    this.app.get('/api/tasks/:id', async (req: Request, res: Response) => {
      try {
        const id = req.params.id as string;
        const task = await this.launchdService.getTaskStatus(id);

        if (!task) {
          res.status(404).json({ error: 'Task not found' });
          return;
        }

        const plist = await this.launchdService.readPlist(id);
        res.json({ ...task, plist });
      } catch (error) {
        console.error('Error fetching task:', error);
        res.status(500).json({ error: 'Failed to fetch task' });
      }
    });

    this.app.get('/api/tasks/:id/runs', async (req: Request, res: Response) => {
      try {
        const id = req.params.id as string;
        const logs = await this.launchdService.getTaskLogs(id);
        res.json({ runs: logs });
      } catch (error) {
        console.error('Error fetching task runs:', error);
        res.status(500).json({ error: 'Failed to fetch task runs' });
      }
    });

    this.app.post('/api/tasks/:id/start', async (req: Request, res: Response) => {
      try {
        const id = req.params.id as string;
        const result = await this.launchdService.startTask(id);
        console.log(`Started task ${id}:`, result.message);
        res.json(result);
      } catch (error) {
        console.error('Error starting task:', error);
        res.status(500).json({ error: 'Failed to start task' });
      }
    });

    this.app.post('/api/tasks/:id/stop', async (req: Request, res: Response) => {
      try {
        const id = req.params.id as string;
        const result = await this.launchdService.stopTask(id);
        res.json(result);
      } catch (error) {
        console.error('Error stopping task:', error);
        res.status(500).json({ error: 'Failed to stop task' });
      }
    });

    this.app.post('/api/tasks/:id/load', async (req: Request, res: Response) => {
      try {
        const id = req.params.id as string;
        const { plistPath } = req.body;

        if (!plistPath) {
          res.status(400).json({ error: 'plistPath is required' });
          return;
        }

        const result = await this.launchdService.loadTask(plistPath);
        res.json(result);
      } catch (error) {
        console.error('Error loading task:', error);
        res.status(500).json({ error: 'Failed to load task' });
      }
    });

    this.app.post('/api/tasks/:id/unload', async (req: Request, res: Response) => {
      try {
        const id = req.params.id as string;
        const { plistPath } = req.body;

        if (!plistPath) {
          res.status(400).json({ error: 'plistPath is required' });
          return;
        }

        const result = await this.launchdService.unloadTask(plistPath);
        res.json(result);
      } catch (error) {
        console.error('Error unloading task:', error);
        res.status(500).json({ error: 'Failed to unload task' });
      }
    });

    this.app.get('/api/logs/:taskId/:runId', async (req: Request, res: Response) => {
      try {
        const taskId = req.params.taskId as string; const runId = req.params.runId as string;
        const { offset, limit } = req.query;

        const log = await this.launchdService.getTaskLog(taskId, runId);

        if (!log) {
          res.status(404).json({ error: 'Log not found' });
          return;
        }

        // Get file size for metadata
        const stdout = log.stdout || '';
        const stderr = log.stderr || '';
        const totalSize = stdout.length + stderr.length;

        // Check if file is too large without confirmation
        if (totalSize > 50 * 1024 * 1024 && !req.query.confirm) {
          res.status(413).json({
            error: 'Log file too large',
            size: totalSize,
            message: 'File exceeds 50MB. Please use pagination or confirm to download full file.'
          });
          return;
        }

        // Support pagination
        if (offset !== undefined || limit !== undefined) {
          const offsetNum = parseInt(offset as string) || 0;
          const limitNum = parseInt(limit as string) || 64 * 1024; // 64KB default chunk

          const paginatedLog = {
            ...log,
            stdout: stdout.substring(offsetNum, offsetNum + limitNum),
            stderr: stderr.substring(offsetNum, offsetNum + limitNum),
            totalSize,
            offset: offsetNum,
            hasMore: offsetNum + limitNum < totalSize
          };

          res.json(paginatedLog);
        } else {
          // Return full log with size metadata
          res.set('X-Log-Size', totalSize.toString());
          res.json({ ...log, totalSize });
        }
      } catch (error) {
        console.error('Error fetching log:', error);
        res.status(500).json({ error: 'Failed to fetch log' });
      }
    });

    this.app.get('/api/logs/:taskId/:runId/search', async (req: Request, res: Response) => {
      try {
        const taskId = req.params.taskId as string; const runId = req.params.runId as string;
        const { query } = req.query;

        if (!query || typeof query !== 'string') {
          res.status(400).json({ error: 'Query parameter is required' });
          return;
        }

        const log = await this.launchdService.getTaskLog(taskId, runId);
        if (!log) {
          res.status(404).json({ error: 'Log not found' });
          return;
        }

        const stdoutMatches = log.stdout.split('\n').filter(line => line.includes(query));
        const stderrMatches = log.stderr.split('\n').filter(line => line.includes(query));

        res.json({ stdoutMatches, stderrMatches });
      } catch (error) {
        console.error('Error searching log:', error);
        res.status(500).json({ error: 'Failed to search log' });
      }
    });

    this.app.get('/api/logs/:taskId/:runId/download', async (req: Request, res: Response) => {
      try {
        const taskId = req.params.taskId as string; const runId = req.params.runId as string;
        const log = await this.launchdService.getTaskLog(taskId, runId);

        if (!log) {
          res.status(404).json({ error: 'Log not found' });
          return;
        }

        const content = `=== STDOUT ===\n${log.stdout}\n\n=== STDERR ===\n${log.stderr}`;
        res.setHeader('Content-Type', 'text/plain');
        res.setHeader('Content-Disposition', `attachment; filename="${taskId}-${runId}.log"`);
        res.send(content);
      } catch (error) {
        console.error('Error downloading log:', error);
        res.status(500).json({ error: 'Failed to download log' });
      }
    });

    this.app.get('/api/directories', async (req: Request, res: Response) => {
      try {
        const sessions = this.sessionDb.getActiveSessions();
        const historicalSessions = this.sessionDb.getHistoricalSessions(1, 1000);
        const tasks = await this.launchdService.listTasks();

        const allPaths = [
          ...sessions.map(s => s.workingDirectory),
          ...historicalSessions.sessions.map(s => s.workingDirectory),
          ...tasks.map(t => t.workingDirectory).filter(Boolean) as string[],
        ];

        const uniquePaths = [...new Set(allPaths)];
        const tree = this.directoryOrganizer.buildTree(uniquePaths);

        const sessionsByDir = new Map<string, number>();
        sessions.forEach(s => {
          sessionsByDir.set(s.workingDirectory, (sessionsByDir.get(s.workingDirectory) || 0) + 1);
        });

        const tasksByDir = new Map<string, number>();
        tasks.forEach(t => {
          if (t.workingDirectory) {
            tasksByDir.set(t.workingDirectory, (tasksByDir.get(t.workingDirectory) || 0) + 1);
          }
        });

        this.directoryOrganizer.aggregateCounts(tree, sessionsByDir, tasksByDir);

        res.json({ tree });
      } catch (error) {
        console.error('Error fetching directories:', error);
        res.status(500).json({ error: 'Failed to fetch directories' });
      }
    });

    this.app.get('/api/directories/:path/items', async (req: Request, res: Response) => {
      try {
        const dirPath = decodeURIComponent(req.params.path as string);
        const sessions = this.sessionDb.getActiveSessions({ workingDirectory: dirPath });
        const tasks = await this.launchdService.listTasks();
        const filteredTasks = tasks.filter(t => t.workingDirectory?.startsWith(dirPath));

        res.json({ sessions, tasks: filteredTasks });
      } catch (error) {
        console.error('Error fetching directory items:', error);
        res.status(500).json({ error: 'Failed to fetch directory items' });
      }
    });

    this.app.get('/api/errors', async (req: Request, res: Response) => {
      try {
        // Get ALL runs from ALL launchd tasks and filter for actual errors
        const tasks = await this.launchdService.listTasks();
        const allErrors: any[] = [];

        for (const task of tasks) {
          const logs = await this.launchdService.getTaskLogs(task.label);
          // Filter for actual errors: non-zero exit code OR has stderr content
          const errorRuns = logs.filter(log =>
            log.exitCode !== 0 || (log.stderr && log.stderr.trim().length > 0)
          );

          allErrors.push(...errorRuns.map(log => ({
            id: `${log.taskLabel}-${log.runId}`,
            taskLabel: log.taskLabel,
            runId: log.runId,
            timestamp: log.timestamp || new Date(),
            exitCode: log.exitCode || 0,
            stderr: log.stderr || '', // Full stderr for debugging
            stdout: log.stdout || '', // Include stdout for context
            dismissed: false,
          })));
        }

        // Sort by timestamp descending (most recent first)
        allErrors.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

        res.json({ errors: allErrors, total: allErrors.length });
      } catch (error) {
        console.error('Error fetching errors:', error);
        res.status(500).json({ error: 'Failed to fetch errors' });
      }
    });

    this.app.get('/api/errors/grouped', async (req: Request, res: Response) => {
      try {
        // Get ALL runs from ALL launchd tasks, filter for errors, and group by task
        const tasks = await this.launchdService.listTasks();
        const groups: any[] = [];

        for (const task of tasks) {
          const logs = await this.launchdService.getTaskLogs(task.label);
          // Filter for actual errors
          const errorRuns = logs.filter(log =>
            log.exitCode !== 0 || (log.stderr && log.stderr.trim().length > 0)
          );

          if (errorRuns.length > 0) {
            const totalRuns = logs.length;
            const failureRate = totalRuns > 0
              ? `${Math.round((errorRuns.length / totalRuns) * 100)}%`
              : '0%';

            groups.push({
              taskLabel: task.label,
              errorCount: errorRuns.length,
              totalRuns,
              failureRate,
              latestError: errorRuns[0].timestamp || new Date(),
            });
          }
        }

        // Sort by latest error
        groups.sort((a, b) => new Date(b.latestError).getTime() - new Date(a.latestError).getTime());

        res.json({ groups });
      } catch (error) {
        console.error('Error fetching grouped errors:', error);
        res.status(500).json({ error: 'Failed to fetch grouped errors' });
      }
    });

    this.app.get('/api/health', async (req: Request, res: Response) => {
      try {
        const health: any = {
          status: 'healthy',
          timestamp: new Date().toISOString(),
          checks: {}
        };

        // Check session database
        try {
          const sessions = await this.sessionDb.getActiveSessions();
          health.checks.sessionDatabase = {
            status: 'healthy',
            sessionCount: sessions.length
          };
        } catch (error: any) {
          health.status = 'unhealthy';
          health.checks.sessionDatabase = {
            status: 'unhealthy',
            error: error.message
          };
        }

        // Check error database
        try {
          const errorCount = this.errorDb.getNewErrorCount();
          health.checks.errorDatabase = {
            status: 'healthy',
            errorCount
          };
        } catch (error: any) {
          health.status = 'unhealthy';
          health.checks.errorDatabase = {
            status: 'unhealthy',
            error: error.message
          };
        }

        const statusCode = health.status === 'healthy' ? 200 : 503;
        res.status(statusCode).json(health);
      } catch (error) {
        console.error('Health check error:', error);
        res.status(503).json({
          status: 'unhealthy',
          timestamp: new Date().toISOString(),
          error: 'Health check failed'
        });
      }
    });

    this.app.get('/api/errors/count', (req: Request, res: Response) => {
      try {
        const count = this.errorDb.getNewErrorCount();
        res.json({ count });
      } catch (error) {
        console.error('Error fetching error count:', error);
        res.status(500).json({ error: 'Failed to fetch error count' });
      }
    });

    this.app.post('/api/errors/:id/dismiss', (req: Request, res: Response) => {
      try {
        const id = req.params.id as string;
        const success = this.errorDb.dismissError(id);

        if (!success) {
          res.status(404).json({ error: 'Error not found' });
          return;
        }

        res.json({ success: true });
      } catch (error) {
        console.error('Error dismissing error:', error);
        res.status(500).json({ error: 'Failed to dismiss error' });
      }
    });

    this.app.post('/api/errors/dismiss-all/:taskId', (req: Request, res: Response) => {
      try {
        const taskId = req.params.taskId as string;
        const count = this.errorDb.dismissAllForTask(taskId);
        res.json({ count });
      } catch (error) {
        console.error('Error dismissing all errors:', error);
        res.status(500).json({ error: 'Failed to dismiss all errors' });
      }
    });

    this.app.get('/api/errors/dismissed', (req: Request, res: Response) => {
      try {
        const page = parseInt(req.query.page as string) || 1;
        const pageSize = parseInt(req.query.pageSize as string) || 50;

        const result = this.errorDb.getErrors({ dismissed: true }, page, pageSize);
        res.json(result);
      } catch (error) {
        console.error('Error fetching dismissed errors:', error);
        res.status(500).json({ error: 'Failed to fetch dismissed errors' });
      }
    });

    this.app.post('/api/errors/scan-logs', async (req: Request, res: Response) => {
      try {
        const tasks = await this.launchdService.listTasks();
        let scannedCount = 0;
        let errorsFound = 0;

        for (const task of tasks) {
          const logs = await this.launchdService.getTaskLogs(task.label);
          scannedCount += logs.length;

          for (const log of logs) {
            if (log.exitCode && log.exitCode !== 0 && log.stderr) {
              this.errorDb.recordError(
                log.taskLabel,
                log.runId,
                log.timestamp || new Date(),
                log.exitCode,
                log.stderr,
                log.stdout
              );
              errorsFound++;
            }
          }
        }

        res.json({ scannedCount, errorsFound, message: `Scanned ${scannedCount} logs, found ${errorsFound} errors` });
      } catch (error) {
        console.error('Error scanning logs:', error);
        res.status(500).json({ error: 'Failed to scan logs' });
      }
    });

    // Catch-all route - serve index.html for client-side routing (production only)
    // Only catch non-API routes
    if (process.env.NODE_ENV === 'production') {
      this.app.get('*', (req: Request, res: Response, next: NextFunction) => {
        // Don't intercept API routes
        if (req.path.startsWith('/api/')) {
          next();
          return;
        }
        const clientPath = path.join(__dirname, '../../dist/client/index.html');
        res.sendFile(clientPath);
      });
    }
  }

  start(): void {
    this.app.listen(this.port, () => {
      console.log(`Admin server running on http://localhost:${this.port}`);
    });
  }

  close(): void {
    this.sessionDb.close();
    this.errorDb.close();
  }
}
