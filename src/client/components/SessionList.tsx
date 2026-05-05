import { useEffect, useState } from 'react';
import { api } from '../lib/client';

interface Session {
  id: string;
  workingDirectory: string;
  model: string;
  startTime: string;
  endTime?: string;
  status: string;
  conversationTurns: number;
  customTitle?: string;
}

export function SessionList() {
  const [activeSessions, setActiveSessions] = useState<Session[]>([]);
  const [historySessions, setHistorySessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbUnavailable, setDbUnavailable] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [selectedFolder, setSelectedFolder] = useState<string>('all');
  const [folders, setFolders] = useState<string[]>([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);
  const [eventCache, setEventCache] = useState<Map<string, number>>(new Map());
  const pageSize = 20;

  useEffect(() => {
    loadSessions();

    const eventSource = new EventSource('http://localhost:3737/api/sessions/stream');

    eventSource.onopen = () => {
      console.log('SSE connected');
      setSseConnected(true);
    };

    eventSource.onerror = () => {
      console.log('SSE disconnected, reconnecting...');
      setSseConnected(false);
    };

    eventSource.onmessage = (event) => {
      const data = JSON.parse(event.data);
      const eventId = data.eventId || event.lastEventId;

      // Deduplicate events
      if (eventId) {
        const now = Date.now();

        // Clean up old entries (older than 1 second)
        setEventCache(cache => {
          const newCache = new Map(cache);
          for (const [id, timestamp] of newCache.entries()) {
            if (now - timestamp > 1000) {
              newCache.delete(id);
            }
          }

          // Check if already processed
          if (newCache.has(eventId)) {
            return newCache;
          }

          // Add to cache
          newCache.set(eventId, now);
          return newCache;
        });

        // Skip if already processed
        if (eventCache.has(eventId)) {
          return;
        }
      }

      setActiveSessions(data.sessions);
    };

    return () => eventSource.close();
  }, []);

  useEffect(() => {
    loadHistory();
    setPage(1); // Reset to page 1 when folder changes
  }, [selectedFolder]);

  useEffect(() => {
    loadHistory();
  }, [page]);

  async function loadSessions() {
    try {
      const data = await api.sessions.getActive();
      setActiveSessions(data.sessions);
      setLoading(false);
      setDbUnavailable(false);

      // Load ALL sessions to get accurate folder list (increase limit)
      const allHistory = await api.sessions.getHistory(1, 500);

      // Get all unique folders
      const folderMap = new Map<string, number>();

      data.sessions.forEach(s => {
        const folder = getShortPath(s.workingDirectory);
        folderMap.set(folder, (folderMap.get(folder) || 0) + 1);
      });

      allHistory.sessions.forEach(s => {
        const folder = getShortPath(s.workingDirectory);
        folderMap.set(folder, (folderMap.get(folder) || 0) + 1);
      });

      // Sort folders by name
      const sortedFolders = Array.from(folderMap.keys()).sort();
      setFolders(sortedFolders);
    } catch (error: any) {
      console.error('Failed to load sessions:', error);
      setLoading(false);

      // Check if database is unavailable
      if (error.message?.includes('database') || error.message?.includes('ENOENT')) {
        setDbUnavailable(true);
        // Retry after 10 seconds
        setTimeout(() => loadSessions(), 10000);
      }
    }
  }

  // Remove the updateFolderList function and its useEffect

  async function loadHistory() {
    try {
      let allSessions: Session[] = [];

      if (selectedFolder === 'all') {
        // Normal pagination for "all"
        const data = await api.sessions.getHistory(page, pageSize);
        const sessionsWithMeta = await Promise.all(
          data.sessions.map(async (session) => {
            try {
              const summaryData = await api.sessions.getSummary(session.id);
              return { ...session, customTitle: summaryData.summary };
            } catch {
              return session;
            }
          })
        );
        allSessions = sessionsWithMeta;
        setTotal(data.total);
      } else {
        // Load all sessions and filter by folder
        const data = await api.sessions.getHistory(1, 500);
        const sessionsWithMeta = await Promise.all(
          data.sessions.map(async (session) => {
            try {
              const summaryData = await api.sessions.getSummary(session.id);
              return { ...session, customTitle: summaryData.summary };
            } catch {
              return session;
            }
          })
        );

        // Filter by folder
        const folderFiltered = sessionsWithMeta.filter(
          s => getShortPath(s.workingDirectory) === selectedFolder
        );

        // Apply pagination client-side
        const start = (page - 1) * pageSize;
        const end = start + pageSize;
        allSessions = folderFiltered.slice(start, end);
        setTotal(folderFiltered.length);
      }

      setHistorySessions(allSessions);
      setDbUnavailable(false);
    } catch (error: any) {
      console.error('Failed to load history:', error);

      // Check if database is unavailable
      if (error.message?.includes('database') || error.message?.includes('ENOENT')) {
        setDbUnavailable(true);
        setHistorySessions([]);
        // Retry after 10 seconds
        setTimeout(() => loadHistory(), 10000);
      }
    }
  }

  async function handleSaveTitle(sessionId: string) {
    try {
      await api.sessions.updateTitle(sessionId, editTitle);
      setHistorySessions(prev =>
        prev.map(s => s.id === sessionId ? { ...s, customTitle: editTitle } : s)
      );
      setActiveSessions(prev =>
        prev.map(s => s.id === sessionId ? { ...s, customTitle: editTitle } : s)
      );
      setEditingId(null);
    } catch (error) {
      console.error('Failed to save title:', error);
      alert('Failed to save title');
    }
  }

  function startEdit(session: Session) {
    setEditingId(session.id);
    setEditTitle(session.customTitle || getDefaultTitle(session));
  }

  function getDefaultTitle(session: Session): string {
    return session.customTitle || 'Untitled session';
  }

  function getShortPath(path: string): string {
    const parts = path.split('/');
    return parts[parts.length - 1] || path;
  }

  function handleResume(session: Session) {
    const command = `cd "${session.workingDirectory}" && claude resume ${session.id}`;
    navigator.clipboard.writeText(command).then(() => {
      alert(`Command copied to clipboard!\n\nPaste this in your terminal:\n\n${command}`);
    }).catch((err) => {
      console.error('Failed to copy to clipboard:', err);
      alert(`Copy this command:\n\n${command}`);
    });
  }

  if (loading) return <div className="text-center py-8">Loading...</div>;

  const totalPages = Math.ceil(total / pageSize);

  // Filter sessions by selected folder
  const filteredActiveSessions = selectedFolder === 'all'
    ? activeSessions
    : activeSessions.filter(s => getShortPath(s.workingDirectory) === selectedFolder);

  // Filter active sessions from history display (computed, not fetched)
  const displayedHistory = historySessions.filter(
    s => !activeSessions.some(active => active.id === s.id)
  );

  const filteredHistorySessions = displayedHistory;

  const renderSession = (session: Session, isActive: boolean = false) => (
    <div key={session.id} className="bg-white border rounded-lg p-4 hover:border-gray-300 transition-colors">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* Title */}
          {editingId === session.id ? (
            <div className="flex gap-2 mb-2">
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                className="flex-1 px-2 py-1 border rounded"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveTitle(session.id);
                  if (e.key === 'Escape') setEditingId(null);
                }}
              />
              <button
                onClick={() => handleSaveTitle(session.id)}
                className="px-3 py-1 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
              >
                Save
              </button>
              <button
                onClick={() => setEditingId(null)}
                className="px-3 py-1 border rounded text-sm hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          ) : (
            <h3
              className="text-lg font-medium mb-1 cursor-pointer hover:text-blue-600 truncate"
              onClick={() => startEdit(session)}
              title="Click to edit"
            >
              {getDefaultTitle(session)}
            </h3>
          )}

          {/* Path and metadata */}
          <div className="flex items-center gap-3 text-sm text-gray-600">
            <span className="font-mono">{getShortPath(session.workingDirectory)}</span>
            <span>•</span>
            <span>{new Date(session.startTime).toLocaleDateString()}</span>
            <span>•</span>
            <span>{session.conversationTurns} turns</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {isActive ? (
            <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">
              Active
            </span>
          ) : (
            <button
              onClick={() => handleResume(session)}
              className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Resume
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Connection Status */}
      <div className="flex items-center gap-2 text-sm">
        <span className={`inline-block w-2 h-2 rounded-full ${sseConnected ? 'bg-green-500' : 'bg-yellow-500'}`}></span>
        <span className="text-gray-600">
          {sseConnected ? 'Live updates connected' : 'Reconnecting...'}
        </span>
      </div>

      {/* Database Unavailable Warning */}
      {dbUnavailable && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <span className="text-yellow-600 text-xl">⚠</span>
            <div>
              <h3 className="font-medium text-yellow-900">Database unavailable</h3>
              <p className="text-sm text-yellow-700 mt-1">
                Cannot connect to session database. Will retry automatically every 10 seconds.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-gray-700">Folder:</label>
        <div className="relative">
          <button
            onClick={() => setDropdownOpen(!dropdownOpen)}
            className="px-3 py-2 border rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 min-w-[200px] text-left flex items-center justify-between"
          >
            <span>
              {selectedFolder === 'all' ? (
                'All folders'
              ) : (
                <>
                  {activeSessions.some(s => getShortPath(s.workingDirectory) === selectedFolder) && (
                    <span className="text-green-600 mr-1">●</span>
                  )}
                  {selectedFolder}
                </>
              )}
            </span>
            <span className="text-gray-400">▼</span>
          </button>

          {dropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setDropdownOpen(false)}
              />
              <div className="absolute z-20 mt-1 w-full bg-white border rounded-lg shadow-lg max-h-60 overflow-auto">
                <div
                  onClick={() => {
                    setSelectedFolder('all');
                    setDropdownOpen(false);
                  }}
                  className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm"
                >
                  All folders
                </div>
                {folders.map(folder => {
                  const hasActive = activeSessions.some(s => getShortPath(s.workingDirectory) === folder);
                  return (
                    <div
                      key={folder}
                      onClick={() => {
                        setSelectedFolder(folder);
                        setDropdownOpen(false);
                      }}
                      className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm flex items-center"
                    >
                      {hasActive && <span className="text-green-600 mr-2">●</span>}
                      <span className={hasActive ? 'font-medium' : ''}>{folder}</span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
        {selectedFolder !== 'all' && (
          <button
            onClick={() => setSelectedFolder('all')}
            className="text-sm text-gray-600 hover:text-gray-900"
          >
            Clear filter
          </button>
        )}
      </div>

      {/* Active Sessions */}
      {filteredActiveSessions.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-xl font-bold text-gray-900">Active</h2>
          <div className="space-y-2">
            {filteredActiveSessions.map((session) => renderSession(session, true))}
          </div>
        </div>
      )}

      {/* History */}
      <div className="space-y-3">
        <h2 className="text-xl font-bold text-gray-900">History</h2>
        {filteredHistorySessions.length === 0 ? (
          <div className="text-gray-500 text-center py-8">No sessions yet</div>
        ) : (
          <>
            <div className="space-y-2">
              {filteredHistorySessions.map((session) => renderSession(session, false))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center items-center gap-3 pt-4">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 border rounded disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  ← Previous
                </button>
                <span className="text-sm text-gray-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 border rounded disabled:opacity-40 disabled:cursor-not-allowed hover:bg-gray-50"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
