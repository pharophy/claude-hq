import { useState, useEffect, useMemo, useCallback } from 'react';
import { List } from 'react-window';

interface LogViewerProps {
  stdout?: string;
  stderr?: string;
  taskId?: string;
  runId?: string;
}

interface RowComponentProps {
  index: number;
  style: React.CSSProperties;
  ariaAttributes?: Record<string, any>;
}

export function LogViewer({ stdout, stderr, taskId, runId }: LogViewerProps) {
  const [lines, setLines] = useState<Array<{ type: 'stdout' | 'stderr'; text: string }>>([]);
  const [showSizeWarning, setShowSizeWarning] = useState(false);
  const [totalSize, setTotalSize] = useState(0);
  const [loadedLines, setLoadedLines] = useState(0);
  const [loading, setLoading] = useState(false);
  const INITIAL_LINES = 1000;
  const LINES_PER_PAGE = 1000;

  // Memoize the full lines array
  const allLines = useMemo(() => {
    const result: Array<{ type: 'stdout' | 'stderr'; text: string }> = [];

    if (stdout) {
      stdout.split('\n').forEach(line => {
        result.push({ type: 'stdout', text: line });
      });
    }

    if (stderr) {
      stderr.split('\n').forEach(line => {
        result.push({ type: 'stderr', text: line });
      });
    }

    return result;
  }, [stdout, stderr]);

  useEffect(() => {
    if (allLines.length === 0) {
      setLines([]);
      setLoadedLines(0);
      return;
    }

    const totalBytes = (stdout?.length || 0) + (stderr?.length || 0);
    setTotalSize(totalBytes);

    // Show warning for files >10MB
    setShowSizeWarning(totalBytes > 10 * 1024 * 1024);

    // Only load initial lines
    const initialLines = allLines.slice(0, INITIAL_LINES);
    setLines(initialLines);
    setLoadedLines(initialLines.length);
  }, [allLines, stdout, stderr]);

  const loadMoreLines = useCallback(() => {
    if (loading) return;

    setLoading(true);

    // Simulate async loading
    setTimeout(() => {
      setLoadedLines(currentLoaded => {
        const newEndIndex = Math.min(currentLoaded + LINES_PER_PAGE, allLines.length);
        return newEndIndex;
      });
      setLoading(false);
    }, 100);
  }, [loading, allLines.length]);

  // Update lines when loadedLines changes
  useEffect(() => {
    if (loadedLines > 0 && loadedLines <= allLines.length) {
      setLines(allLines.slice(0, loadedLines));
    }
  }, [loadedLines, allLines]);

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (lines.length === 0) {
    return <div className="text-xs text-gray-400">No output captured</div>;
  }

  const allLinesCount = allLines.length;
  const hasMore = loadedLines < allLinesCount;

  // Row component for react-window v2
  const RowComponent = ({ index, style, ariaAttributes }: RowComponentProps) => {
    const line = lines[index];
    if (!line) return null;

    const isStderr = line.type === 'stderr';

    return (
      <div
        {...ariaAttributes}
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

      <div className="border rounded" style={{ width: '100%' }}>
        <List
          height={400}
          rowCount={lines.length}
          rowHeight={20}
          rowComponent={RowComponent}
          rowProps={{}}
          style={{ width: '100%' }}
        />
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
