import Database from 'better-sqlite3';
import path from 'path';
import os from 'os';
import fs from 'fs';
import { TaskError, ErrorFilters, ErrorGroup } from '../../shared/types/error.js';
import { v4 as uuidv4 } from 'uuid';
import { retryWithBackoff } from '../utils/retry.js';

export class ErrorTrackingDatabase {
  private db: Database.Database | null = null;
  private dbPath: string;

  constructor(dbPath?: string) {
    const defaultPath = path.join(os.homedir(), '.claude', 'errors.db');
    this.dbPath = dbPath || defaultPath;
    this.initializeDatabase();
  }

  private initializeDatabase(): void {
    try {
      // Ensure directory exists
      const dir = path.dirname(this.dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Open database in read-only mode for safety
      this.db = new Database(this.dbPath);
      this.initializeSchema();
    } catch (error: any) {
      console.error('Error initializing error tracking database:', {
        error: error.message,
        code: error.code,
        path: this.dbPath
      });
      this.db = null;
    }
  }

  private initializeSchema(): void {
    if (!this.db) return;

    try {
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS task_errors (
          id TEXT PRIMARY KEY,
          task_label TEXT NOT NULL,
          run_id TEXT NOT NULL,
          timestamp TEXT NOT NULL,
          exit_code INTEGER NOT NULL,
          stderr_excerpt TEXT,
          stdout_excerpt TEXT,
          dismissed INTEGER DEFAULT 0,
          dismissed_at TEXT,
          created_at TEXT DEFAULT CURRENT_TIMESTAMP
        );

        CREATE INDEX IF NOT EXISTS idx_task_errors_label ON task_errors(task_label);
        CREATE INDEX IF NOT EXISTS idx_task_errors_timestamp ON task_errors(timestamp);
        CREATE INDEX IF NOT EXISTS idx_task_errors_dismissed ON task_errors(dismissed);
      `);
    } catch (error: any) {
      console.error('Error creating error database schema:', {
        error: error.message,
        code: error.code
      });
    }
  }

  recordError(
    taskLabel: string,
    runId: string,
    timestamp: Date,
    exitCode: number,
    stderr?: string,
    stdout?: string
  ): string {
    if (!this.db) {
      console.warn('Error database unavailable, cannot record error');
      return '';
    }

    try {
      const id = uuidv4();
      const stderrExcerpt = stderr ? stderr.slice(-500) : undefined;
      const stdoutExcerpt = stdout ? stdout.slice(-200) : undefined;

      const stmt = this.db.prepare(`
        INSERT INTO task_errors (id, task_label, run_id, timestamp, exit_code, stderr_excerpt, stdout_excerpt)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(id, taskLabel, runId, timestamp.toISOString(), exitCode, stderrExcerpt, stdoutExcerpt);
      return id;
    } catch (error: any) {
      console.error('Error recording error:', {
        error: error.message,
        code: error.code,
        taskLabel
      });
      return '';
    }
  }

  private mapRowToError(row: unknown): TaskError {
    const r = row as {
      id: string;
      task_label: string;
      run_id: string;
      timestamp: string;
      exit_code: number;
      stderr_excerpt?: string;
      stdout_excerpt?: string;
      dismissed: number;
      dismissed_at?: string;
    };

    return {
      id: r.id,
      taskLabel: r.task_label,
      runId: r.run_id,
      timestamp: new Date(r.timestamp),
      exitCode: r.exit_code,
      stderrExcerpt: r.stderr_excerpt,
      stdoutExcerpt: r.stdout_excerpt,
      dismissed: r.dismissed === 1,
      dismissedAt: r.dismissed_at ? new Date(r.dismissed_at) : undefined,
    };
  }

  getErrors(filters?: ErrorFilters, page: number = 1, pageSize: number = 50): { errors: TaskError[]; total: number } {
    if (!this.db) {
      console.warn('Error database unavailable, returning empty results');
      return { errors: [], total: 0 };
    }

    try {
      let query = 'SELECT * FROM task_errors WHERE 1=1';
      const params: unknown[] = [];

      if (filters?.taskLabel) {
        query += ' AND task_label = ?';
        params.push(filters.taskLabel);
      }

      if (filters?.startDate) {
        query += ' AND timestamp >= ?';
        params.push(filters.startDate.toISOString());
      }

      if (filters?.endDate) {
        query += ' AND timestamp <= ?';
        params.push(filters.endDate.toISOString());
      }

      if (filters?.dismissed !== undefined) {
        query += ' AND dismissed = ?';
        params.push(filters.dismissed ? 1 : 0);
      }

      const countStmt = this.db.prepare(query.replace('SELECT *', 'SELECT COUNT(*) as count'));
      const { count } = countStmt.get(...params) as { count: number };

      query += ' ORDER BY timestamp DESC LIMIT ? OFFSET ?';
      params.push(pageSize, (page - 1) * pageSize);

      const stmt = this.db.prepare(query);
      const rows = stmt.all(...params);

      return {
        errors: rows.map(this.mapRowToError.bind(this)),
        total: count,
      };
    } catch (error: any) {
      console.error('Error querying errors:', {
        error: error.message,
        code: error.code
      });
      return { errors: [], total: 0 };
    }
  }

  dismissError(id: string): boolean {
    if (!this.db) {
      console.warn('Error database unavailable, cannot dismiss error');
      return false;
    }

    try {
      const stmt = this.db.prepare(`
        UPDATE task_errors
        SET dismissed = 1, dismissed_at = ?
        WHERE id = ?
      `);
      const result = stmt.run(new Date().toISOString(), id);
      return result.changes > 0;
    } catch (error: any) {
      console.error('Error dismissing error:', {
        error: error.message,
        code: error.code,
        id
      });
      return false;
    }
  }

  dismissAllForTask(taskLabel: string): number {
    if (!this.db) {
      console.warn('Error database unavailable, cannot dismiss errors');
      return 0;
    }

    try {
      const stmt = this.db.prepare(`
        UPDATE task_errors
        SET dismissed = 1, dismissed_at = ?
        WHERE task_label = ? AND dismissed = 0
      `);
      const result = stmt.run(new Date().toISOString(), taskLabel);
      return result.changes;
    } catch (error: any) {
      console.error('Error dismissing all errors for task:', {
        error: error.message,
        code: error.code,
        taskLabel
      });
      return 0;
    }
  }

  getErrorsGroupedByTask(filters?: ErrorFilters): ErrorGroup[] {
    if (!this.db) {
      console.warn('Error database unavailable, returning empty groups');
      return [];
    }

    try {
      let query = `
        SELECT
          task_label,
          COUNT(*) as error_count,
          MAX(timestamp) as latest_error
        FROM task_errors
        WHERE 1=1
      `;
      const params: unknown[] = [];

      if (filters?.startDate) {
        query += ' AND timestamp >= ?';
        params.push(filters.startDate.toISOString());
      }

      if (filters?.endDate) {
        query += ' AND timestamp <= ?';
        params.push(filters.endDate.toISOString());
      }

      if (filters?.dismissed !== undefined) {
        query += ' AND dismissed = ?';
        params.push(filters.dismissed ? 1 : 0);
      }

      query += ' GROUP BY task_label ORDER BY latest_error DESC';

      const stmt = this.db.prepare(query);
      const rows = stmt.all(...params) as Array<{
        task_label: string;
        error_count: number;
        latest_error: string;
      }>;

      return rows.map((row) => {
        const errors = this.getErrors({ ...filters, taskLabel: row.task_label }, 1, 10).errors;
        const failureRate = this.calculateFailureRate(row.task_label);

        return {
          taskLabel: row.task_label,
          errorCount: row.error_count,
          latestError: new Date(row.latest_error),
          failureRate,
          errors,
        };
      });
    } catch (error) {
      console.error('Error getting grouped errors:', error);
      return [];
    }
  }

  private calculateFailureRate(taskLabel: string): number {
    if (!this.db) return 0;

    try {
      const errorCount = this.db.prepare('SELECT COUNT(*) as count FROM task_errors WHERE task_label = ?').get(taskLabel) as { count: number };

      return errorCount.count;
    } catch (error) {
      console.error('Error calculating failure rate:', error);
      return 0;
    }
  }

  getNewErrorCount(): number {
    if (!this.db) {
      return 0;
    }

    try {
      const stmt = this.db.prepare('SELECT COUNT(*) as count FROM task_errors WHERE dismissed = 0');
      const { count } = stmt.get() as { count: number };
      return count;
    } catch (error: any) {
      console.error('Error getting new error count:', {
        error: error.message,
        code: error.code
      });
      return 0;
    }
  }

  close(): void {
    if (this.db) {
      this.db.close();
    }
  }
}
