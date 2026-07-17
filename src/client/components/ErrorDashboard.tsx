import { useEffect, useState } from 'react';
import { api } from '../lib/client';

export function ErrorDashboard() {
  const [errors, setErrors] = useState<any[]>([]);
  const [grouped, setGrouped] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'grouped'>('list');
  const [errorCount, setErrorCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [dbUnavailable, setDbUnavailable] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadErrors();
    loadErrorCount();
  }, []);

  async function loadErrors() {
    try {
      const [listData, groupedData] = await Promise.all([
        api.errors.list(1, false),
        api.errors.getGrouped(),
      ]);
      setErrors(listData.errors);
      setGrouped(groupedData.groups);
      setLoading(false);
      setDbUnavailable(false);
    } catch (error: any) {
      console.error('Failed to load errors:', error);
      setLoading(false);

      // Check if database is unavailable
      if (error.message?.includes('database') || error.message?.includes('ENOENT')) {
        setDbUnavailable(true);
        // Retry after 10 seconds
        setTimeout(() => loadErrors(), 10000);
      }
    }
  }

  async function loadErrorCount() {
    try {
      const data = await api.errors.getCount();
      setErrorCount(data.count);
    } catch (error) {
      console.error('Failed to load error count:', error);
    }
  }

  async function handleDismiss(errorId: string) {
    try {
      await api.errors.dismiss(errorId);
      loadErrors();
      loadErrorCount();
    } catch (error) {
      console.error('Failed to dismiss error:', error);
    }
  }

  async function handleDismissAll(taskId: string) {
    try {
      await api.errors.dismissAll(taskId);
      loadErrors();
      loadErrorCount();
    } catch (error) {
      console.error('Failed to dismiss all errors:', error);
    }
  }

  function toggleGroup(taskLabel: string) {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(taskLabel)) {
        next.delete(taskLabel);
      } else {
        next.add(taskLabel);
      }
      return next;
    });
  }

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div className="space-y-4">
      {/* Database Unavailable Warning */}
      {dbUnavailable && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <span className="text-yellow-600 text-xl">⚠</span>
            <div>
              <h3 className="font-medium text-yellow-900">Error database unavailable</h3>
              <p className="text-sm text-yellow-700 mt-1">
                Cannot connect to error tracking database. Will retry automatically every 10 seconds.
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">
          Error Monitoring
          {errorCount > 0 && (
            <span className="ml-2 px-2 py-1 bg-red-500 text-white rounded text-sm">
              {errorCount} new
            </span>
          )}
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('list')}
            className={`px-4 py-2 rounded ${viewMode === 'list' ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
          >
            List View
          </button>
          <button
            onClick={() => setViewMode('grouped')}
            className={`px-4 py-2 rounded ${viewMode === 'grouped' ? 'bg-blue-500 text-white' : 'bg-gray-200'}`}
          >
            Group by Task
          </button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="grid gap-4">
          {errors.length === 0 ? (
            <div className="text-gray-500">No errors found</div>
          ) : (
            errors.map((error) => (
              <div key={error.id} className="bg-white shadow rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-lg">{error.taskLabel}</h3>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        error.exitCode === 0 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                      }`}>
                        Exit: {error.exitCode}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600 mb-2">
                      {new Date(error.timestamp).toLocaleString()}
                    </p>
                    {error.stderr && error.stderr.length > 0 && (
                      <div className="mt-2">
                        <div className="text-xs text-red-600 mb-1 font-semibold">Error Output:</div>
                        <pre className="text-xs bg-red-50 p-3 rounded overflow-x-auto max-h-60 overflow-y-auto whitespace-pre-wrap border border-red-200">
                          {error.stderr}
                        </pre>
                      </div>
                    )}
                    {error.stdout && error.stdout.length > 0 && (
                      <div className="mt-2">
                        <div className="text-xs text-gray-600 mb-1 font-semibold">Context (stdout):</div>
                        <pre className="text-xs bg-gray-50 p-3 rounded overflow-x-auto max-h-40 overflow-y-auto whitespace-pre-wrap border border-gray-200">
                          {error.stdout}
                        </pre>
                      </div>
                    )}
                  </div>
                  <button
                    onClick={() => handleDismiss(error.id)}
                    className="px-3 py-1 bg-gray-500 text-white rounded text-sm hover:bg-gray-600"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="grid gap-4">
          {grouped.length === 0 ? (
            <div className="text-gray-500">No error groups found</div>
          ) : (
            grouped.map((group) => {
              const isExpanded = expandedGroups.has(group.taskLabel);
              const groupErrors = errors.filter(e => e.taskLabel === group.taskLabel);

              return (
                <div key={group.taskLabel} className="bg-white shadow rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleGroup(group.taskLabel)}
                          className="text-gray-600 hover:text-gray-900"
                        >
                          {isExpanded ? '▼' : '▶'}
                        </button>
                        <h3 className="font-semibold text-lg">{group.taskLabel}</h3>
                      </div>
                      <p className="text-sm text-gray-600 ml-6">
                        {group.errorCount} errors out of {group.totalRuns} total runs | Failure rate: {group.failureRate}
                      </p>
                      <p className="text-sm text-gray-600 ml-6">
                        Latest error: {new Date(group.latestError).toLocaleString()}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDismissAll(group.taskLabel)}
                      className="px-3 py-1 bg-gray-500 text-white rounded text-sm hover:bg-gray-600"
                    >
                      Dismiss All
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="mt-4 border-t pt-4 space-y-3">
                      {groupErrors.map((error) => (
                        <div key={error.id} className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-1 rounded text-xs font-medium ${
                                error.exitCode === 0 ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'
                              }`}>
                                Exit: {error.exitCode}
                              </span>
                              <span className="text-sm text-gray-600">
                                {new Date(error.timestamp).toLocaleString()}
                              </span>
                            </div>
                            <button
                              onClick={() => handleDismiss(error.id)}
                              className="px-2 py-1 bg-gray-400 text-white rounded text-xs hover:bg-gray-500"
                            >
                              Dismiss
                            </button>
                          </div>
                          {error.stderr && error.stderr.length > 0 && (
                            <div className="mt-2">
                              <div className="text-xs text-red-600 mb-1 font-semibold">Error Output:</div>
                              <pre className="text-xs bg-red-50 p-3 rounded overflow-x-auto max-h-60 overflow-y-auto whitespace-pre-wrap border border-red-200">
                                {error.stderr}
                              </pre>
                            </div>
                          )}
                          {error.stdout && error.stdout.length > 0 && (
                            <div className="mt-2">
                              <div className="text-xs text-gray-600 mb-1 font-semibold">Context (stdout):</div>
                              <pre className="text-xs bg-gray-50 p-3 rounded overflow-x-auto max-h-40 overflow-y-auto whitespace-pre-wrap border border-gray-200">
                                {error.stdout}
                              </pre>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
