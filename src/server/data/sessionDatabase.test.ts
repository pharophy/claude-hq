import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import { SessionDatabase } from './sessionDatabase';
import fs from 'fs';
import path from 'path';

describe('SessionDatabase', () => {
  let testDb: Database.Database;
  let testDbPath: string;
  let sessionDb: SessionDatabase;

  beforeEach(() => {
    testDbPath = path.join(__dirname, 'test-sessions.db');
    testDb = new Database(testDbPath);

    testDb.exec(`
      CREATE TABLE sessions (
        id TEXT PRIMARY KEY,
        working_directory TEXT,
        model TEXT,
        start_time TEXT,
        end_time TEXT,
        status TEXT,
        conversation_turns INTEGER
      );

      CREATE TABLE conversation_turns (
        id TEXT PRIMARY KEY,
        session_id TEXT,
        timestamp TEXT,
        role TEXT,
        content TEXT
      );

      CREATE TABLE tool_executions (
        id TEXT PRIMARY KEY,
        turn_id TEXT,
        name TEXT,
        parameters TEXT,
        result TEXT,
        start_time TEXT,
        end_time TEXT,
        status TEXT
      );
    `);

    testDb.prepare(`
      INSERT INTO sessions VALUES
        ('s1', '/home/user/project', 'claude-opus-4', '2026-04-29T10:00:00Z', NULL, 'active', 5),
        ('s2', '/home/user/other', 'claude-sonnet-4', '2026-04-29T09:00:00Z', '2026-04-29T09:30:00Z', 'completed', 3)
    `).run();

    testDb.prepare(`
      INSERT INTO conversation_turns VALUES
        ('t1', 's1', '2026-04-29T10:00:00Z', 'user', 'Hello'),
        ('t2', 's1', '2026-04-29T10:00:01Z', 'assistant', 'Hi there!')
    `).run();

    testDb.close();
    sessionDb = new SessionDatabase(testDbPath);
  });

  afterEach(() => {
    sessionDb.close();
    if (fs.existsSync(testDbPath)) {
      fs.unlinkSync(testDbPath);
    }
  });

  describe('getActiveSessions', () => {
    it('should return only active sessions', () => {
      const sessions = sessionDb.getActiveSessions();
      expect(sessions).toHaveLength(1);
      expect(sessions[0].id).toBe('s1');
      expect(sessions[0].endTime).toBeUndefined();
    });

    it('should filter by working directory', () => {
      const sessions = sessionDb.getActiveSessions({ workingDirectory: '/home/user/project' });
      expect(sessions).toHaveLength(1);
      expect(sessions[0].workingDirectory).toBe('/home/user/project');
    });

    it('should filter by model', () => {
      const sessions = sessionDb.getActiveSessions({ model: 'claude-opus-4' });
      expect(sessions).toHaveLength(1);
      expect(sessions[0].model).toBe('claude-opus-4');
    });
  });

  describe('getHistoricalSessions', () => {
    it('should return completed sessions', () => {
      const result = sessionDb.getHistoricalSessions(1, 50);
      expect(result.sessions).toHaveLength(1);
      expect(result.sessions[0].id).toBe('s2');
      expect(result.sessions[0].endTime).toBeDefined();
      expect(result.total).toBe(1);
    });

    it('should support pagination', () => {
      const result = sessionDb.getHistoricalSessions(1, 1);
      expect(result.sessions).toHaveLength(1);
      expect(result.total).toBe(1);
    });
  });

  describe('getSession', () => {
    it('should return session with conversation', () => {
      const session = sessionDb.getSession('s1');
      expect(session).toBeDefined();
      expect(session?.id).toBe('s1');
      expect(session?.conversation).toHaveLength(2);
      expect(session?.conversation[0].content).toBe('Hello');
    });

    it('should return null for non-existent session', () => {
      const session = sessionDb.getSession('nonexistent');
      expect(session).toBeNull();
    });
  });

  describe('searchSessions', () => {
    it('should find sessions by conversation content', () => {
      const result = sessionDb.searchSessions('Hello', 1, 50);
      expect(result.sessions).toHaveLength(1);
      expect(result.sessions[0].id).toBe('s1');
    });

    it('should return empty for non-matching query', () => {
      const result = sessionDb.searchSessions('nonexistent', 1, 50);
      expect(result.sessions).toHaveLength(0);
    });
  });
});
