import { exec } from 'child_process';
import { promisify } from 'util';
import { readFile, readdir, stat } from 'fs/promises';
import path from 'path';
import os from 'os';
import { LaunchdTask, LaunchdPlist, LaunchdSchedule, TaskLog } from '../../shared/types/launchd.js';

const execAsync = promisify(exec);

export class LaunchdService {
  async listTasks(): Promise<LaunchdTask[]> {
    try {
      // Read all plist files from ~/Library/LaunchAgents
      const launchAgentsDir = path.join(os.homedir(), 'Library', 'LaunchAgents');
      const files = await readdir(launchAgentsDir);
      const plistFiles = files.filter(f => f.endsWith('.plist'));

      const tasks: LaunchdTask[] = [];

      // Get status for all loaded tasks
      const { stdout } = await execAsync('launchctl list');
      const statusMap = new Map<string, { pid?: number; exitCode?: number }>();

      for (const line of stdout.split('\n').slice(1)) {
        const parts = line.trim().split(/\s+/);
        if (parts.length < 3) continue;
        const [pid, lastExitCode, label] = parts;
        statusMap.set(label, {
          pid: pid !== '-' ? parseInt(pid) : undefined,
          exitCode: lastExitCode !== '-' ? parseInt(lastExitCode) : undefined,
        });
      }

      // Process each plist file
      for (const file of plistFiles) {
        const label = path.basename(file, '.plist');
        const plist = await this.readPlist(label);

        if (!plist) continue;

        const status = statusMap.get(label);

        const task: LaunchdTask = {
          label,
          status: status?.pid ? 'running' : 'loaded',
          pid: status?.pid,
          lastExitCode: status?.exitCode,
          workingDirectory: plist.WorkingDirectory,
          keepAlive: plist.KeepAlive,
        };

        tasks.push(task);
      }

      return tasks;
    } catch (error) {
      console.error('Error listing launchd tasks:', error);
      return [];
    }
  }

  async getTaskStatus(label: string): Promise<LaunchdTask | null> {
    try {
      const { stdout } = await execAsync(`launchctl list ${label}`);
      const lines = stdout.split('\n');

      const task: Partial<LaunchdTask> = {
        label,
        status: 'loaded',
      };

      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.startsWith('"PID"')) {
          const match = trimmed.match(/=\s*(\d+)/);
          if (match) {
            task.pid = parseInt(match[1]);
            task.status = 'running';
          }
        } else if (trimmed.startsWith('"LastExitStatus"')) {
          const match = trimmed.match(/=\s*(-?\d+)/);
          if (match) {
            task.lastExitCode = parseInt(match[1]);
          }
        }
      }

      // Read plist for working directory
      const plist = await this.readPlist(label);
      if (plist) {
        task.workingDirectory = plist.WorkingDirectory;
      }

      return task as LaunchdTask;
    } catch (error) {
      return null;
    }
  }

  async isTaskRunning(label: string): Promise<boolean> {
    const status = await this.getTaskStatus(label);
    return status?.status === 'running' && status.pid !== undefined;
  }

  async startTask(label: string): Promise<{ success: boolean; message: string }> {
    try {
      // Get plist to check if this is a scheduled task
      const plist = await this.readPlist(label);
      if (!plist) {
        return { success: false, message: `Task ${label} not found` };
      }

      // For scheduled tasks (KeepAlive=false), execute directly instead of using launchctl start
      if (plist.KeepAlive === false && plist.ProgramArguments && plist.ProgramArguments.length > 0) {
        try {
          const program = plist.ProgramArguments[0];
          const args = plist.ProgramArguments.slice(1);
          const workingDir = plist.WorkingDirectory || process.cwd();

          // Execute the task directly
          const { stdout, stderr } = await execAsync(
            `cd "${workingDir}" && "${program}" ${args.map(a => `"${a}"`).join(' ')}`,
            { timeout: 300000 } // 5 minute timeout
          );

          console.log(`Executed scheduled task ${label} directly:`, stdout.slice(0, 200));
          return { success: true, message: `Task ${label} executed successfully` };
        } catch (execError: any) {
          console.error(`Direct execution of ${label} failed:`, execError);
          return { success: false, message: `Execution failed: ${execError.message}` };
        }
      }

      // For long-running services (KeepAlive=true), use launchctl start
      // First check if task is loaded
      const { stdout: listOut } = await execAsync('launchctl list');
      const isLoaded = listOut.includes(label);

      if (!isLoaded) {
        // Try to load it first
        const plistPath = path.join(os.homedir(), 'Library', 'LaunchAgents', `${label}.plist`);
        try {
          await execAsync(`launchctl load "${plistPath}"`);
        } catch (loadError) {
          const err = loadError as any;
          return { success: false, message: `Task not loaded and failed to load: ${err.message}` };
        }
      }

      const { stdout, stderr } = await execAsync(`launchctl start ${label}`);
      console.log(`Started task ${label}:`, stdout, stderr);
      return { success: true, message: `Task ${label} started` };
    } catch (error) {
      const err = error as any;
      console.error(`Failed to start task ${label}:`, err);
      return { success: false, message: `Failed to start: ${err.message || err.stderr || 'Unknown error'}` };
    }
  }

  async stopTask(label: string): Promise<{ success: boolean; message: string }> {
    try {
      const { stdout, stderr } = await execAsync(`launchctl stop ${label}`);
      console.log(`Stopped task ${label}:`, stdout, stderr);
      return { success: true, message: `Task ${label} stopped` };
    } catch (error) {
      const err = error as any;
      console.error(`Failed to stop task ${label}:`, err);
      return { success: false, message: `Failed to stop: ${err.message || err.stderr || 'Unknown error'}` };
    }
  }

  async loadTask(plistPath: string): Promise<{ success: boolean; message: string }> {
    try {
      await execAsync(`launchctl load ${plistPath}`);
      return { success: true, message: `Task loaded from ${plistPath}` };
    } catch (error) {
      const err = error as Error;
      return { success: false, message: err.message };
    }
  }

  async unloadTask(plistPath: string): Promise<{ success: boolean; message: string }> {
    try {
      await execAsync(`launchctl unload ${plistPath}`);
      return { success: true, message: `Task unloaded from ${plistPath}` };
    } catch (error) {
      const err = error as Error;
      return { success: false, message: err.message };
    }
  }

  async readPlist(label: string): Promise<LaunchdPlist | null> {
    try {
      const plistPath = path.join(os.homedir(), 'Library', 'LaunchAgents', `${label}.plist`);
      const content = await readFile(plistPath, 'utf-8');

      const plist: Partial<LaunchdPlist> = {
        Label: label,
      };

      const programArgsMatch = content.match(/<key>ProgramArguments<\/key>\s*<array>([\s\S]*?)<\/array>/);
      if (programArgsMatch) {
        plist.ProgramArguments = [];
        const stringMatches = programArgsMatch[1].matchAll(/<string>(.*?)<\/string>/g);
        for (const match of stringMatches) {
          plist.ProgramArguments.push(match[1]);
        }
      }

      const extractValue = (key: string): string | undefined => {
        const match = content.match(new RegExp(`<key>${key}</key>\\s*<string>(.*?)</string>`));
        return match ? match[1] : undefined;
      };

      const extractBool = (key: string): boolean | undefined => {
        const trueMatch = content.match(new RegExp(`<key>${key}</key>\\s*<true\\s*/>`));
        const falseMatch = content.match(new RegExp(`<key>${key}</key>\\s*<false\\s*/>`));
        if (trueMatch) return true;
        if (falseMatch) return false;
        return undefined;
      };

      plist.WorkingDirectory = extractValue('WorkingDirectory');
      plist.StandardOutPath = extractValue('StandardOutPath');
      plist.StandardErrorPath = extractValue('StandardErrorPath');
      plist.KeepAlive = extractBool('KeepAlive');

      return plist as LaunchdPlist;
    } catch (error) {
      console.error('Error reading plist:', error);
      return null;
    }
  }

  private parsePlistSchedule(plist: LaunchdPlist): LaunchdSchedule | undefined {
    if (plist.StartInterval) {
      return {
        type: 'interval',
        interval: plist.StartInterval,
      };
    }

    if (plist.StartCalendarInterval && plist.StartCalendarInterval.length > 0) {
      const cal = plist.StartCalendarInterval[0];
      return {
        type: 'cron',
        cron: {
          minute: cal.Minute,
          hour: cal.Hour,
          day: cal.Day,
          weekday: cal.Weekday,
          month: cal.Month,
        },
      };
    }

    return undefined;
  }

  async getTaskLogs(label: string): Promise<TaskLog[]> {
    try {
      const plist = await this.readPlist(label);
      if (!plist?.StandardOutPath || !plist?.StandardErrorPath) {
        return [];
      }

      const logs: TaskLog[] = [];

      // Check if there's a history file (e.g., sync-history.jsonl)
      const logDir = path.dirname(plist.StandardOutPath);
      const historyFile = path.join(logDir, 'sync-history.jsonl');

      if (await this.fileExists(historyFile)) {
        // Parse structured history file
        const historyLogs = await this.parseHistoryFile(label, historyFile);
        logs.push(...historyLogs);
      } else {
        // Parse plain text logs
        const plainLogs = await this.parsePlainTextLogs(label, plist.StandardOutPath, plist.StandardErrorPath);
        logs.push(...plainLogs);
      }

      return logs.sort((a, b) =>
        (b.timestamp?.getTime() || 0) - (a.timestamp?.getTime() || 0)
      );
    } catch (error) {
      console.error('Error reading task logs:', error);
      return [];
    }
  }

  private async parsePlainTextLogs(
    label: string,
    stdoutPath: string,
    stderrPath: string
  ): Promise<TaskLog[]> {
    try {
      let stdout = '';
      let stderr = '';

      try {
        stdout = await readFile(stdoutPath, 'utf-8');
      } catch {
        // File may not exist
      }

      try {
        stderr = await readFile(stderrPath, 'utf-8');
      } catch {
        // File may not exist
      }

      const logs: TaskLog[] = [];

      // Split stdout into separate runs based on common patterns
      const runMarkers = [
        /\[dotenv@[\d.]+\] injecting env/,
        /🚀 CATs Compliance Reminder/,
        /💤 Automation skipped/,
        /✅ Today is the/,
      ];

      const stdoutLines = stdout.split('\n');
      const runs: string[] = [];
      let currentRun: string[] = [];

      for (const line of stdoutLines) {
        const isMarker = runMarkers.some(marker => marker.test(line));

        if (isMarker && currentRun.length > 0) {
          runs.push(currentRun.join('\n'));
          currentRun = [line];
        } else {
          currentRun.push(line);
        }
      }

      if (currentRun.length > 0) {
        runs.push(currentRun.join('\n'));
      }

      // Get file stats for timestamp
      const stats = await stat(stdoutPath);
      const baseTimestamp = new Date(stats.mtime);

      // Create log entries for recent runs
      if (runs.length > 0) {
        const recentRuns = runs.slice(-10); // Last 10 runs
        for (let i = 0; i < recentRuns.length; i++) {
          const run = recentRuns[i];
          const timestamp = new Date(baseTimestamp.getTime() - (recentRuns.length - i - 1) * 3600000);

          const hasError = run.includes('error') || run.includes('Error') || run.includes('TSError');

          logs.push({
            taskLabel: label,
            runId: timestamp.toISOString(),
            timestamp,
            stdout: run.trim(),
            stderr: hasError ? stderr.slice(-1000) : '',
            exitCode: hasError ? 1 : 0,
          });
        }
      }

      return logs;
    } catch (error) {
      console.error('Error parsing plain text logs:', error);
      return [];
    }
  }

  private async fileExists(filePath: string): Promise<boolean> {
    try {
      await stat(filePath);
      return true;
    } catch {
      return false;
    }
  }

  private async parseHistoryFile(label: string, historyFile: string): Promise<TaskLog[]> {
    try {
      const content = await readFile(historyFile, 'utf-8');
      const lines = content.trim().split('\n');
      const logs: TaskLog[] = [];

      let currentRun: {
        timestamp?: string;
        success?: boolean;
        error?: string;
        duration?: number;
        totalIssues?: number;
      } | null = null;

      for (const line of lines) {
        try {
          const entry = JSON.parse(line);

          if (entry.type === 'sync_start') {
            currentRun = { timestamp: entry.startTime };
          } else if (entry.type === 'sync_complete' && currentRun) {
            logs.push({
              taskLabel: label,
              runId: currentRun.timestamp || entry.timestamp,
              timestamp: new Date(currentRun.timestamp || entry.timestamp),
              stdout: `✅ Sync completed successfully
Duration: ${entry.durationSeconds}s
Total Issues: ${entry.totalIssues}
Projects: ${entry.projectCount}`,
              stderr: '',
              exitCode: 0,
            });
            currentRun = null;
          } else if (entry.type === 'sync_error' && currentRun) {
            logs.push({
              taskLabel: label,
              runId: currentRun.timestamp || entry.timestamp,
              timestamp: new Date(currentRun.timestamp || entry.timestamp),
              stdout: '',
              stderr: `❌ Sync failed
Error: ${entry.error}
Duration: ${entry.durationSeconds}s`,
              exitCode: 1,
            });
            currentRun = null;
          }
        } catch (e) {
          // Skip malformed lines
        }
      }

      return logs;
    } catch (error) {
      return [];
    }
  }

  async getTaskLog(label: string, runId: string): Promise<TaskLog | null> {
    try {
      const plist = await this.readPlist(label);
      if (!plist?.StandardOutPath || !plist?.StandardErrorPath) {
        return null;
      }

      let stdout = '';
      let stderr = '';

      try {
        stdout = await readFile(plist.StandardOutPath, 'utf-8');
      } catch {
        // File may not exist
      }

      try {
        stderr = await readFile(plist.StandardErrorPath, 'utf-8');
      } catch {
        // File may not exist
      }

      return {
        taskLabel: label,
        runId,
        stdout,
        stderr,
      };
    } catch (error) {
      console.error('Error reading task log:', error);
      return null;
    }
  }
}
