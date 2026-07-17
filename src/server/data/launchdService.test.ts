import { describe, it, expect, beforeEach, vi } from 'vitest';
import { LaunchdService } from './launchdService';
import { exec } from 'child_process';

vi.mock('child_process');
vi.mock('fs/promises');

describe('LaunchdService', () => {
  let service: LaunchdService;

  beforeEach(() => {
    service = new LaunchdService();
    vi.clearAllMocks();
  });

  describe('listTasks', () => {
    it('should parse launchctl list output', async () => {
      const mockOutput = `PID\tStatus\tLabel
123\t0\tcom.anthropic.claude.task1
-\t0\tcom.anthropic.claude.task2
456\t1\tcom.other.task`;

      vi.mocked(exec).mockImplementation((cmd: string, callback: (error: Error | null, result: { stdout: string; stderr: string }) => void) => {
        callback(null, { stdout: mockOutput, stderr: '' });
        return {} as any;
      });

      const tasks = await service.listTasks();
      expect(tasks).toHaveLength(2);
      expect(tasks[0].label).toBe('com.anthropic.claude.task1');
      expect(tasks[0].status).toBe('running');
      expect(tasks[0].pid).toBe(123);
    });
  });

  describe('getTaskStatus', () => {
    it('should parse task status', async () => {
      const mockOutput = `{
        "Label" = "com.anthropic.claude.task1";
        "PID" = 123;
        "LastExitStatus" = 0;
      }`;

      vi.mocked(exec).mockImplementation((cmd: string, callback: (error: Error | null, result: { stdout: string; stderr: string }) => void) => {
        callback(null, { stdout: mockOutput, stderr: '' });
        return {} as any;
      });

      const status = await service.getTaskStatus('com.anthropic.claude.task1');
      expect(status).toBeDefined();
      expect(status?.label).toBe('com.anthropic.claude.task1');
      expect(status?.status).toBe('running');
      expect(status?.pid).toBe(123);
    });

    it('should return null for non-existent task', async () => {
      vi.mocked(exec).mockImplementation((cmd: string, callback: (error: Error | null, result: { stdout: string; stderr: string }) => void) => {
        callback(new Error('not found'), { stdout: '', stderr: '' });
        return {} as any;
      });

      const status = await service.getTaskStatus('nonexistent');
      expect(status).toBeNull();
    });
  });

  describe('control operations', () => {
    it('should start task', async () => {
      vi.mocked(exec).mockImplementation((cmd: string, callback: (error: Error | null, result: { stdout: string; stderr: string }) => void) => {
        callback(null, { stdout: '', stderr: '' });
        return {} as any;
      });

      const result = await service.startTask('com.anthropic.claude.task1');
      expect(result.success).toBe(true);
    });

    it('should stop task', async () => {
      vi.mocked(exec).mockImplementation((cmd: string, callback: (error: Error | null, result: { stdout: string; stderr: string }) => void) => {
        callback(null, { stdout: '', stderr: '' });
        return {} as any;
      });

      const result = await service.stopTask('com.anthropic.claude.task1');
      expect(result.success).toBe(true);
    });

    it('should handle errors', async () => {
      vi.mocked(exec).mockImplementation((cmd: string, callback: (error: Error | null, result: { stdout: string; stderr: string }) => void) => {
        callback(new Error('permission denied'), { stdout: '', stderr: '' });
        return {} as any;
      });

      const result = await service.startTask('com.anthropic.claude.task1');
      expect(result.success).toBe(false);
      expect(result.message).toContain('permission denied');
    });
  });
});
