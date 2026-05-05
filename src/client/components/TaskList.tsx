import { useEffect, useState } from 'react';
import { api } from '../lib/client';

export function TaskList() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedTask, setExpandedTask] = useState<string | null>(null);
  const [logs, setLogs] = useState<Record<string, any[]>>({});
  const [loadingLogs, setLoadingLogs] = useState<Record<string, boolean>>({});
  const [controllingTask, setControllingTask] = useState<Record<string, boolean>>({});

  useEffect(() => {
    loadTasks();
    // Poll for task status updates every 2 seconds
    const interval = setInterval(loadTasks, 2000);
    return () => clearInterval(interval);
  }, []);

  // Auto-refresh logs for running tasks
  useEffect(() => {
    const runningTasks = tasks.filter(t => t.status === 'running' && expandedTask === t.label);
    if (runningTasks.length === 0) return;

    const interval = setInterval(() => {
      runningTasks.forEach(task => {
        loadTaskLogs(task.label, true);
      });
    }, 3000); // Refresh logs every 3 seconds for running tasks

    return () => clearInterval(interval);
  }, [tasks, expandedTask]);

  async function loadTasks() {
    try {
      const data = await api.tasks.list();
      setTasks(data.tasks);
      setLoading(false);
    } catch (error) {
      console.error('Failed to load tasks:', error);
      setLoading(false);
    }
  }

  async function loadTaskLogs(taskLabel: string, force = false) {
    if (logs[taskLabel] && !force) {
      // Already loaded, just toggle
      setExpandedTask(expandedTask === taskLabel ? null : taskLabel);
      return;
    }

    setLoadingLogs(prev => ({ ...prev, [taskLabel]: true }));
    try {
      const data = await api.tasks.getRuns(taskLabel);
      console.log(`Loaded ${data.runs?.length || 0} runs for ${taskLabel}`);
      setLogs(prev => ({ ...prev, [taskLabel]: data.runs || [] }));
      setExpandedTask(taskLabel);
    } catch (error) {
      console.error('Failed to load task logs for', taskLabel, ':', error);
    } finally {
      setLoadingLogs(prev => ({ ...prev, [taskLabel]: false }));
    }
  }

  async function handleControl(taskId: string, action: 'start' | 'stop') {
    setControllingTask(prev => ({ ...prev, [taskId]: true }));
    try {
      let result;
      if (action === 'start') {
        result = await api.tasks.start(taskId);
      } else {
        result = await api.tasks.stop(taskId);
      }

      // Show result message
      if (!result.success) {
        alert(`Failed to ${action}: ${result.message}`);
      } else {
        // For scheduled tasks (not long-running), show success message
        const task = tasks.find(t => t.label === taskId);
        if (action === 'start' && !task?.keepAlive) {
          alert(`Task "${taskId}" executed successfully!\n\nThis is a scheduled task that runs and exits. Check the logs to see the output.`);
        }
      }

      // Reload tasks and logs
      await loadTasks();

      // If we just started a task, expand its logs
      if (action === 'start' && result.success) {
        setTimeout(() => loadTaskLogs(taskId, true), 1000);
      }
    } catch (error) {
      console.error(`Failed to ${action} task:`, error);
      alert(`Error: ${error}`);
    } finally {
      setControllingTask(prev => ({ ...prev, [taskId]: false }));
    }
  }

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Launchd Tasks</h2>
      {tasks.length === 0 ? (
        <div className="text-gray-500">No tasks found</div>
      ) : (
        <div className="grid gap-4">
          {tasks.map((task) => (
            <div key={task.label} className="bg-white shadow rounded-lg p-4">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{task.label}</h3>
                    {task.status === 'running' && task.pid && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        Running (PID: {task.pid})
                      </span>
                    )}
                    {task.keepAlive === false && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        Scheduled Task
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">
                    Status: {task.status}
                    {task.keepAlive === false && ' (runs on schedule, not persistent)'}
                  </p>
                  {task.workingDirectory && (
                    <p className="text-sm text-gray-600">Directory: {task.workingDirectory}</p>
                  )}
                  {task.lastExitCode !== undefined && (
                    <p className="text-sm text-gray-600">Last exit code: {task.lastExitCode}</p>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => loadTaskLogs(task.label)}
                    className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600 disabled:opacity-50"
                    disabled={controllingTask[task.label]}
                  >
                    {loadingLogs[task.label] ? 'Loading...' : expandedTask === task.label ? 'Hide Logs' : 'Show Logs'}
                  </button>
                  <button
                    onClick={() => handleControl(task.label, 'start')}
                    className="px-3 py-1 bg-green-500 text-white rounded text-sm hover:bg-green-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={task.status === 'running' || controllingTask[task.label]}
                    title={task.keepAlive === false ? 'Run task now (executes and exits)' : 'Start service'}
                  >
                    {controllingTask[task.label] ? 'Starting...' : task.keepAlive === false ? 'Run Now' : 'Start'}
                  </button>
                  <button
                    onClick={() => handleControl(task.label, 'stop')}
                    className="px-3 py-1 bg-red-500 text-white rounded text-sm hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={task.status !== 'running' || controllingTask[task.label]}
                  >
                    {controllingTask[task.label] ? 'Stopping...' : 'Stop'}
                  </button>
                </div>
              </div>

              {expandedTask === task.label && logs[task.label] && (
                <div className="mt-4 border-t pt-4">
                  <h4 className="font-semibold mb-2">
                    Run History ({logs[task.label].length} runs)
                    {task.keepAlive === false && ' - Scheduled task executions'}
                  </h4>
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {logs[task.label].length === 0 ? (
                      <div className="text-gray-500 text-sm">No runs found</div>
                    ) : (
                      logs[task.label].map((run: any, idx: number) => (
                        <div key={idx} className="border rounded p-3 bg-gray-50">
                          <div className="flex justify-between items-start mb-2">
                            <span className="text-sm font-medium">
                              {run.timestamp ? new Date(run.timestamp).toLocaleString() : 'Unknown time'}
                            </span>
                            <span className={`text-xs px-2 py-1 rounded ${
                              run.exitCode === 0 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              Exit: {run.exitCode ?? 'N/A'}
                            </span>
                          </div>
                          {run.stdout && run.stdout.length > 0 && (
                            <div className="mb-2">
                              <div className="text-xs text-gray-500 mb-1">stdout:</div>
                              <pre className="text-xs bg-white p-2 rounded overflow-x-auto max-h-40 overflow-y-auto whitespace-pre-wrap">
                                {run.stdout}
                              </pre>
                            </div>
                          )}
                          {run.stderr && run.stderr.length > 0 && (
                            <div>
                              <div className="text-xs text-red-600 mb-1">stderr:</div>
                              <pre className="text-xs bg-red-50 p-2 rounded overflow-x-auto max-h-40 overflow-y-auto whitespace-pre-wrap">
                                {run.stderr}
                              </pre>
                            </div>
                          )}
                          {(!run.stdout || run.stdout.length === 0) && (!run.stderr || run.stderr.length === 0) && (
                            <div className="text-xs text-gray-400">No output captured</div>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
              {expandedTask === task.label && !logs[task.label] && (
                <div className="mt-4 border-t pt-4 text-gray-500">Loading logs...</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
