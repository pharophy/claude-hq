import { useEffect, useState } from 'react';
import { api } from '../lib/client';

export function ErrorDashboard() {
  const [errors, setErrors] = useState<any[]>([]);
  const [grouped, setGrouped] = useState<any[]>([]);
  const [viewMode, setViewMode] = useState<'list' | 'grouped'>('list');
  const [errorCount, setErrorCount] = useState(0);
  const [loading, setLoading] = useState(true);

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
    } catch (error) {
      console.error('Failed to load errors:', error);
      setLoading(false);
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

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div className="space-y-4">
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
                        error.exitCode === 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        Exit: {error.exitCode}
                      </span>
                    </div>
                    <p className="text-sm text-gray-600">
                      {new Date(error.timestamp).toLocaleString()}
                    </p>
                    {error.stderrExcerpt && (
                      <pre className="mt-2 text-xs bg-gray-100 p-2 rounded overflow-x-auto">
                        {error.stderrExcerpt}
                      </pre>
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
            grouped.map((group) => (
              <div key={group.taskLabel} className="bg-white shadow rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="font-semibold">{group.taskLabel}</h3>
                    <p className="text-sm text-gray-600">
                      {group.errorCount} errors | Failure rate: {group.failureRate}
                    </p>
                    <p className="text-sm text-gray-600">
                      Latest: {new Date(group.latestError).toLocaleString()}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDismissAll(group.taskLabel)}
                    className="px-3 py-1 bg-gray-500 text-white rounded text-sm hover:bg-gray-600"
                  >
                    Dismiss All
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
