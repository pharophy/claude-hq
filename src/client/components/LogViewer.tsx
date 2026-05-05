import { useState, useEffect } from 'react';
import * as ReactWindow from 'react-window';

const FixedSizeList = (ReactWindow as any).FixedSizeList;

interface LogViewerProps {
  stdout?: string;
  stderr?: string;
  taskId?: string;
  runId?: string;
}

export function LogViewer({ stdout, stderr, taskId, runId }: LogViewerProps) {
  const [lines, setLines] = useState<Array<{ type: 'stdout' | 'stderr'; text: string }>>([]);
  const [showSizeWarning, setShowSizeWarning] = useState(false);
  const [totalSize, setTotalSize] = useState(0);
  const [loadedLines, setLoadedLines] = useState(0);
  const [loading, setLoading] = useState(false);
  const INITIAL_LINES = 1000;
  const LINES_PER_PAGE = 1000;

  useEffect(() => {
    if (!stdout && !stderr) {
      setLines([]);
      return;
    }

    const allLines: Array<{ type: 'stdout' | 'stderr'; text: string }> = [];

    if (stdout) {
      const stdoutLines = stdout.split('\n');
      stdoutLines.forEach(line => {
        allLines.push({ type: 'stdout', text: line });
      });
    }

    if (stderr) {
      const stderrLines = stderr.split('\n');
      stderrLines.forEach(line => {
        allLines.push({ type: 'stderr', text: line });
      });
    }

    const totalBytes = (stdout?.length || 0) + (stderr?.length || 0);
    setTotalSize(totalBytes);

    // Show warning for files >10MB
    if (totalBytes > 10 * 1024 * 1024) {
      setShowSizeWarning(true);
    }

    // Only load initial lines
    const initialLines = allLines.slice(0, INITIAL_LINES);
    setLines(initialLines);
    setLoadedLines(initialLines.length);
  }, [stdout, stderr]);

  const loadMoreLines = () => {
    if (loading) return;

    setLoading(true);

    // Simulate async loading
    setTimeout(() => {
      const allLines: Array<{ type: 'stdout' | 'stderr'; text: string }> = [];

      if (stdout) {
        stdout.split('\n').forEach(line => {
          allLines.push({ type: 'stdout', text: line });
        });
      }

      if (stderr) {
        stderr.split('\n').forEach(line => {
          allLines.push({ type: 'stderr', text: line });
        });
      }

      const newEndIndex = Math.min(loadedLines + LINES_PER_PAGE, allLines.length);
      const newLines = allLines.slice(0, newEndIndex);
      setLines(newLines);
      setLoadedLines(newLines.length);
      setLoading(false);
    }, 100);
  };

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (lines.length === 0) {
    return <div className="text-xs text-gray-400">No output captured</div>;
  }

  const allLinesCount = ((stdout?.split('\n').length || 0) + (stderr?.split('\n').length || 0));
  const hasMore = loadedLines < allLinesCount;

  const Row = ({ index, style }: { index: number; style: React.CSSProperties }) => {
    const line = lines[index];
    const isStderr = line.type === 'stderr';

    return (
      <div
        style={style}
        className={`text-xs font-mono px-2 whitespace-pre ${
          isStderr ? 'bg-red-50 text-red-900' : 'bg-white text-gray-900'
        }`}
      >
        {line.text}
      </div>
    );
  };

  return (
    <div>
      {showSizeWarning && totalSize > 50 * 1024 * 1024 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded p-3 mb-2 text-sm">
          <div className="font-medium text-yellow-900">Large log file ({formatSize(totalSize)})</div>
          <p className="text-yellow-700 mt-1">
            This log file is very large. Consider using command-line tools for analysis:
          </p>
          <pre className="text-xs bg-yellow-100 p-2 rounded mt-2">
            # View with pagination{'\n'}
            less /path/to/log/file{'\n\n'}
            # Search for patterns{'\n'}
            grep "error" /path/to/log/file
          </pre>
        </div>
      )}

      {showSizeWarning && totalSize > 10 * 1024 * 1024 && totalSize <= 50 * 1024 * 1024 && (
        <div className="bg-blue-50 border border-blue-200 rounded p-2 mb-2 text-xs">
          <span className="font-medium text-blue-900">Large file ({formatSize(totalSize)})</span>
          <span className="text-blue-700 ml-2">
            Showing {loadedLines.toLocaleString()} of {allLinesCount.toLocaleString()} lines
          </span>
        </div>
      )}

      <div className="border rounded">
        <FixedSizeList
          height={400}
          itemCount={lines.length}
          itemSize={20}
          width="100%"
        >
          {Row}
        </FixedSizeList>
      </div>

      {hasMore && (
        <button
          onClick={loadMoreLines}
          disabled={loading}
          className="mt-2 px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Loading...' : `Load More (${allLinesCount - loadedLines} lines remaining)`}
        </button>
      )}
    </div>
  );
}
