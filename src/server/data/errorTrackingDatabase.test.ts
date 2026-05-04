import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { ErrorTrackingDatabase } from './errorTrackingDatabase';
import fs from 'fs';
import path from 'path';

describe('ErrorTrackingDatabase', () => {
  let db: ErrorTrackingDatabase;
  let testDbPath: string;

  beforeEach(() => {
    testDbPath = path.join(__dirname, 'test-errors.db');
    db = new ErrorTrackingDatabase(testDbPath);
  });

  afterEach(() => {
    db.close();
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });

  describe('recordError', () => {
    it('should record an error', () => {
      const id = db.recordError(
        'com.test.task',
        'run-123',
        new Date('2026-04-29T10:00:00Z'),
        1,
        'Error message',
        'Output'
      );

      expect(id).toBeDefined();
      expect(id.length).toBeGreaterThan(0);
    });
  });

  describe('getErrors', () => {
    beforeEach(() => {
      db.recordError('task1', 'run1', new Date('2026-04-29T10:00:00Z'), 1, 'Error 1');
      db.recordError('task2', 'run2', new Date('2026-04-29T11:00:00Z'), 2, 'Error 2');
      db.recordError('task1', 'run3', new Date('2026-04-29T12:00:00Z'), 1, 'Error 3');
    });

    it('should get all errors', () => {
      const { errors, total } = db.getErrors();
      expect(errors.length).toBe(3);
      expect(total).toBe(3);
    });

    it('should filter by task label', () => {
      const { errors, total } = db.getErrors({ taskLabel: 'task1' });
      expect(errors.length).toBe(2);
      expect(total).toBe(2);
    });

    it('should filter by date range', () => {
      const { errors, total } = db.getErrors({
        startDate: new Date('2026-04-29T10:30:00Z'),
        endDate: new Date('2026-04-29T11:30:00Z'),
      });
      expect(errors.length).toBe(1);
      expect(errors[0].runId).toBe('run2');
    });

    it('should support pagination', () => {
      const { errors, total } = db.getErrors(undefined, 1, 2);
      expect(errors.length).toBe(2);
      expect(total).toBe(3);
    });
  });

  describe('dismissError', () => {
    it('should dismiss an error', () => {
      const id = db.recordError('task1', 'run1', new Date(), 1);
      const result = db.dismissError(id);
      expect(result).toBe(true);

      const { errors } = db.getErrors({ dismissed: true });
      expect(errors.length).toBe(1);
      expect(errors[0].dismissed).toBe(true);
    });
  });

  describe('dismissAllForTask', () => {
    it('should dismiss all errors for a task', () => {
      db.recordError('task1', 'run1', new Date(), 1);
      db.recordError('task1', 'run2', new Date(), 1);
      db.recordError('task2', 'run3', new Date(), 1);

      const count = db.dismissAllForTask('task1');
      expect(count).toBe(2);

      const { total } = db.getErrors({ dismissed: false });
      expect(total).toBe(1);
    });
  });

  describe('getErrorsGroupedByTask', () => {
    beforeEach(() => {
      db.recordError('task1', 'run1', new Date('2026-04-29T10:00:00Z'), 1);
      db.recordError('task1', 'run2', new Date('2026-04-29T11:00:00Z'), 1);
      db.recordError('task2', 'run3', new Date('2026-04-29T12:00:00Z'), 2);
    });

    it('should group errors by task', () => {
      const groups = db.getErrorsGroupedByTask();
      expect(groups.length).toBe(2);

      const task1Group = groups.find((g) => g.taskLabel === 'task1');
      expect(task1Group?.errorCount).toBe(2);
    });
  });

  describe('getNewErrorCount', () => {
    it('should return count of undismissed errors', () => {
      const id1 = db.recordError('task1', 'run1', new Date(), 1);
      db.recordError('task1', 'run2', new Date(), 1);

      expect(db.getNewErrorCount()).toBe(2);

      db.dismissError(id1);
      expect(db.getNewErrorCount()).toBe(1);
    });
  });
});
