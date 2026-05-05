import path from 'path';
import os from 'os';
import fs from 'fs';
import { Session, SessionDetail } from '../../shared/types/session.js';
import { SummaryService } from '../services/summaryService.js';
import { retryWithBackoff, readFileWithRetry, writeFileWithRetry } from '../utils/retry.js';

interface ClaudeSessionFile {
  pid: number;
  sessionId: string;
  cwd: string;
  startedAt: number;
  procStart: string;
  version: string;
  status: 'busy' | 'idle' | 'stopped';
  updatedAt: number;
}

interface JsonlMessage {
  type: string;
  uuid?: string;
  timestamp?: string;
  cwd?: string;
  message?: {
    role: 'user' | 'assistant';
    content: string | Array<{ type: string; text?: string }>;
    model?: string;
  };
  parentUuid?: string | null;
}

export class SessionDatabase {
  private claudeDir: string;
  private sessionsDir: string;
  private projectsDir: string;
  private summaryService: SummaryService;
  private metadataPath: string;
  private metadata: Map<string, { customTitle?: string }>;

  constructor() {
    this.claudeDir = path.join(os.homedir(), '.claude');
    this.sessionsDir = path.join(this.claudeDir, 'sessions');
    this.projectsDir = path.join(this.claudeDir, 'projects');
    this.summaryService = new SummaryService();
    this.metadataPath = path.join(this.claudeDir, 'session-metadata.json');
    this.metadata = this.loadMetadata();
  }

  private loadMetadata(): Map<string, { customTitle?: string }> {
    try {
      if (fs.existsSync(this.metadataPath)) {
        const data = fs.readFileSync(this.metadataPath, 'utf-8');
        return new Map(Object.entries(JSON.parse(data)));
      }
    } catch (error: any) {
      console.error('Error loading session metadata:', {
        error: error.message,
        code: error.code,
        path: this.metadataPath
      });
    }
    return new Map();
  }

  private saveMetadata(): void {
    try {
      const data = Object.fromEntries(this.metadata);
      fs.writeFileSync(this.metadataPath, JSON.stringify(data, null, 2));
    } catch (error: any) {
      console.error('Error saving session metadata:', {
        error: error.message,
        code: error.code,
        path: this.metadataPath
      });
    }
  }

  updateSessionTitle(sessionId: string, customTitle: string): boolean {
    try {
      this.metadata.set(sessionId, { customTitle });
      this.saveMetadata();
      return true;
    } catch (error) {
      console.error('Error updating session title:', error);
      return false;
    }
  }

  getCustomTitle(sessionId: string): string | undefined {
    return this.metadata.get(sessionId)?.customTitle;
  }

  close(): void {
    // No resources to clean up
  }

  getActiveSessions(filters?: { workingDirectory?: string; model?: string }): Session[] {
    try {
      if (!fs.existsSync(this.sessionsDir)) {
        console.warn('Sessions directory not found, returning empty list:', this.sessionsDir);
        return [];
      }

      const sessionFiles = fs.readdirSync(this.sessionsDir)
        .filter(f => f.endsWith('.json'));

      const sessions: Session[] = [];

      for (const file of sessionFiles) {
        try {
          const filePath = path.join(this.sessionsDir, file);
          const content = fs.readFileSync(filePath, 'utf-8');
          const data: ClaudeSessionFile = JSON.parse(content);

          // Apply filters
          if (filters?.workingDirectory && !data.cwd.startsWith(filters.workingDirectory)) {
            continue;
          }

          // Find the session's JSONL file to get model info
          const projectDir = this.getProjectDir(data.cwd);
          const jsonlPath = path.join(projectDir, `${data.sessionId}.jsonl`);

          let model = 'unknown';
          let conversationTurns = 0;

          if (fs.existsSync(jsonlPath)) {
            const firstLine = this.readFirstLine(jsonlPath);
            if (firstLine) {
              try {
                const parsed = JSON.parse(firstLine);
                // Extract model from first assistant message
                if (parsed.message?.model) {
                  model = parsed.message.model;
                }
              } catch (e) {
                // Ignore parse errors
              }
            }

            // Count conversation turns
            conversationTurns = this.countConversationTurns(jsonlPath);
          }

          if (filters?.model && model !== filters.model) {
            continue;
          }

          sessions.push({
            id: data.sessionId,
            workingDirectory: data.cwd,
            model,
            startTime: new Date(data.startedAt),
            status: data.status === 'stopped' ? 'completed' : 'active',
            conversationTurns,
            customTitle: this.getCustomTitle(data.sessionId),
          });
        } catch (error: any) {
          console.error(`Error reading session file ${file}:`, {
            error: error.message,
            code: error.code
          });
        }
      }

      return sessions.sort((a, b) => b.startTime.getTime() - a.startTime.getTime());
    } catch (error: any) {
      console.error('Error getting active sessions:', {
        error: error.message,
        code: error.code,
        path: this.sessionsDir
      });
      return [];
    }
  }

  getHistoricalSessions(
    page: number = 1,
    pageSize: number = 50,
    filters?: { workingDirectory?: string; model?: string; startDate?: Date; endDate?: Date }
  ): { sessions: Session[]; total: number } {
    try {
      if (!fs.existsSync(this.projectsDir)) {
        return { sessions: [], total: 0 };
      }

      const allSessions: Session[] = [];
      const projectDirs = fs.readdirSync(this.projectsDir);

      for (const projectDir of projectDirs) {
        const projectPath = path.join(this.projectsDir, projectDir);
        if (!fs.statSync(projectPath).isDirectory()) continue;

        const jsonlFiles = fs.readdirSync(projectPath)
          .filter(f => f.endsWith('.jsonl'));

        for (const jsonlFile of jsonlFiles) {
          try {
            const sessionId = path.basename(jsonlFile, '.jsonl');
            const jsonlPath = path.join(projectPath, jsonlFile);
            const session = this.parseSessionFromJsonl(sessionId, jsonlPath);

            if (!session || !session.endTime || session.status === 'active') continue;

            // Apply filters
            if (filters?.workingDirectory && !session.workingDirectory.startsWith(filters.workingDirectory)) {
              continue;
            }
            if (filters?.model && session.model !== filters.model) {
              continue;
            }
            if (filters?.startDate && session.startTime < filters.startDate) {
              continue;
            }
            if (filters?.endDate && session.endTime && session.endTime > filters.endDate) {
              continue;
            }

            allSessions.push(session);
          } catch (error) {
            console.error(`Error parsing session ${jsonlFile}:`, error);
          }
        }
      }

      const sortedSessions = allSessions.sort((a, b) =>
        (b.endTime?.getTime() || 0) - (a.endTime?.getTime() || 0)
      );

      const start = (page - 1) * pageSize;
      const paginatedSessions = sortedSessions.slice(start, start + pageSize);

      return {
        sessions: paginatedSessions,
        total: sortedSessions.length,
      };
    } catch (error) {
      console.error('Error getting historical sessions:', error);
      return { sessions: [], total: 0 };
    }
  }

  searchSessions(
    query: string,
    page: number = 1,
    pageSize: number = 50
  ): { sessions: Session[]; total: number } {
    try {
      const searchLower = query.toLowerCase();
      const allSessions: Session[] = [];

      if (!fs.existsSync(this.projectsDir)) {
        return { sessions: [], total: 0 };
      }

      const projectDirs = fs.readdirSync(this.projectsDir);

      for (const projectDir of projectDirs) {
        const projectPath = path.join(this.projectsDir, projectDir);
        if (!fs.statSync(projectPath).isDirectory()) continue;

        const jsonlFiles = fs.readdirSync(projectPath)
          .filter(f => f.endsWith('.jsonl'));

        for (const jsonlFile of jsonlFiles) {
          try {
            const sessionId = path.basename(jsonlFile, '.jsonl');
            const jsonlPath = path.join(projectPath, jsonlFile);

            // Search in JSONL content
            if (this.jsonlContainsQuery(jsonlPath, searchLower)) {
              const session = this.parseSessionFromJsonl(sessionId, jsonlPath);
              if (session) {
                allSessions.push(session);
              }
            }
          } catch (error) {
            console.error(`Error searching session ${jsonlFile}:`, error);
          }
        }
      }

      const sortedSessions = allSessions.sort((a, b) =>
        b.startTime.getTime() - a.startTime.getTime()
      );

      const start = (page - 1) * pageSize;
      const paginatedSessions = sortedSessions.slice(start, start + pageSize);

      return {
        sessions: paginatedSessions,
        total: sortedSessions.length,
      };
    } catch (error) {
      console.error('Error searching sessions:', error);
      return { sessions: [], total: 0 };
    }
  }

  getSession(id: string): SessionDetail | null {
    try {
      // Find the JSONL file for this session
      const projectDirs = fs.readdirSync(this.projectsDir);

      for (const projectDir of projectDirs) {
        const projectPath = path.join(this.projectsDir, projectDir);
        const jsonlPath = path.join(projectPath, `${id}.jsonl`);

        if (fs.existsSync(jsonlPath)) {
          const session = this.parseSessionFromJsonl(id, jsonlPath);
          if (!session) return null;

          const conversation = this.parseConversation(jsonlPath);

          return {
            ...session,
            conversation,
          };
        }
      }

      return null;
    } catch (error) {
      console.error('Error getting session:', error);
      return null;
    }
  }

  private getProjectDir(cwd: string): string {
    const sanitized = cwd.replace(/\//g, '-').replace(/^-/, '');
    return path.join(this.projectsDir, sanitized);
  }

  private readFirstLine(filePath: string): string | null {
    try {
      const fd = fs.openSync(filePath, 'r');
      const buffer = Buffer.alloc(4096);
      fs.readSync(fd, buffer, 0, 4096, 0);
      fs.closeSync(fd);

      const content = buffer.toString('utf-8');
      const firstNewline = content.indexOf('\n');
      return firstNewline > 0 ? content.substring(0, firstNewline) : content;
    } catch (error) {
      return null;
    }
  }

  private countConversationTurns(filePath: string): number {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      const lines = content.trim().split('\n');
      let count = 0;

      for (const line of lines) {
        try {
          const parsed: JsonlMessage = JSON.parse(line);
          if (parsed.type === 'user' || parsed.type === 'assistant') {
            count++;
          }
        } catch (e) {
          // Ignore parse errors
        }
      }

      return count;
    } catch (error) {
      return 0;
    }
  }

  private parseSessionFromJsonl(sessionId: string, jsonlPath: string): Session | null {
    try {
      const content = fs.readFileSync(jsonlPath, 'utf-8');
      const lines = content.trim().split('\n');

      let cwd = '';
      let model = 'unknown';
      let startTime: Date | null = null;
      let endTime: Date | null = null;
      let conversationTurns = 0;

      for (const line of lines) {
        try {
          const parsed: JsonlMessage = JSON.parse(line);

          if (parsed.cwd && !cwd) {
            cwd = parsed.cwd;
          }

          if (parsed.message?.model && model === 'unknown') {
            model = parsed.message.model;
          }

          if (parsed.timestamp && !startTime) {
            startTime = new Date(parsed.timestamp);
          }

          if (parsed.timestamp) {
            endTime = new Date(parsed.timestamp);
          }

          if (parsed.type === 'user' || parsed.type === 'assistant') {
            conversationTurns++;
          }
        } catch (e) {
          // Ignore parse errors
        }
      }

      if (!cwd || !startTime) {
        return null;
      }

      return {
        id: sessionId,
        workingDirectory: cwd,
        model,
        startTime,
        endTime: endTime || undefined,
        status: 'completed',
        conversationTurns,
      };
    } catch (error) {
      return null;
    }
  }

  private parseConversation(jsonlPath: string): SessionDetail['conversation'] {
    try {
      const content = fs.readFileSync(jsonlPath, 'utf-8');
      const lines = content.trim().split('\n');
      const conversation: SessionDetail['conversation'] = [];

      for (const line of lines) {
        try {
          const parsed: JsonlMessage = JSON.parse(line);

          if (parsed.type === 'user' || parsed.type === 'assistant') {
            let textContent = '';

            if (typeof parsed.message?.content === 'string') {
              textContent = parsed.message.content;
            } else if (Array.isArray(parsed.message?.content)) {
              textContent = parsed.message.content
                .filter(block => block.type === 'text' && block.text)
                .map(block => block.text)
                .join('\n');
            }

            conversation.push({
              id: parsed.uuid || '',
              timestamp: new Date(parsed.timestamp || ''),
              role: parsed.type as 'user' | 'assistant',
              content: textContent,
            });
          }
        } catch (e) {
          // Ignore parse errors
        }
      }

      return conversation;
    } catch (error) {
      console.error('Error parsing conversation:', error);
      return [];
    }
  }

  private jsonlContainsQuery(filePath: string, query: string): boolean {
    try {
      const content = fs.readFileSync(filePath, 'utf-8');
      return content.toLowerCase().includes(query);
    } catch (error) {
      return false;
    }
  }

  async generateSessionSummary(sessionId: string): Promise<string | null> {
    try {
      const session = this.getSession(sessionId);
      if (!session) return null;

      // Use AI summary service via hyperspace proxy
      const aiSummary = await this.summaryService.generateSessionSummary(session.conversation);
      return aiSummary;
    } catch (error) {
      console.error('Error generating summary:', error);
      return 'Unable to generate summary';
    }
  }
}
