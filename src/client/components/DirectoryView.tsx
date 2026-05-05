import { useEffect, useState } from 'react';
import { api } from '../lib/client';
import { DirectoryTree, DirectoryNode } from './DirectoryTree';

export function DirectoryView() {
  const [tree, setTree] = useState<DirectoryNode | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadTree();

    // Auto-refresh every 5 seconds
    const interval = setInterval(() => {
      refreshTree();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  async function loadTree() {
    setLoading(true);
    try {
      const data = await api.get('/api/directories');

      // Preserve expanded state
      const newTree = restoreExpandedState(data.tree, expandedPaths);
      setTree(newTree);
      setLastUpdated(new Date());
      setLoading(false);
    } catch (error) {
      console.error('Failed to load directory tree:', error);
      setLoading(false);
    }
  }

  async function refreshTree() {
    setRefreshing(true);
    try {
      const data = await api.get('/api/directories');

      // Check if tree changed (compare session count and max timestamp)
      if (hasTreeChanged(tree, data.tree)) {
        const newTree = restoreExpandedState(data.tree, expandedPaths);
        setTree(newTree);
        setLastUpdated(new Date());
      }

      setRefreshing(false);
    } catch (error) {
      console.error('Failed to refresh directory tree:', error);
      setRefreshing(false);
    }
  }

  function restoreExpandedState(node: DirectoryNode, expanded: Set<string>): DirectoryNode {
    return {
      ...node,
      isExpanded: expanded.has(node.path),
      children: node.children.map(child => restoreExpandedState(child, expanded)),
    };
  }

  function hasTreeChanged(oldTree: DirectoryNode | null, newTree: DirectoryNode): boolean {
    if (!oldTree) return true;

    // Compare total counts
    const oldCount = countSessions(oldTree);
    const newCount = countSessions(newTree);

    return oldCount !== newCount;
  }

  function countSessions(node: DirectoryNode): number {
    return node.sessionCount + node.children.reduce((sum, child) => sum + countSessions(child), 0);
  }

  function handleSelect(path: string) {
    setExpandedPaths(prev => {
      const next = new Set(prev);
      if (next.has(path)) {
        next.delete(path);
      } else {
        next.add(path);
      }
      return next;
    });

    // Toggle expanded state in tree
    if (tree) {
      const newTree = toggleExpanded(tree, path);
      setTree(newTree);
    }
  }

  function toggleExpanded(node: DirectoryNode, targetPath: string): DirectoryNode {
    if (node.path === targetPath) {
      return { ...node, isExpanded: !node.isExpanded };
    }
    return {
      ...node,
      children: node.children.map(child => toggleExpanded(child, targetPath)),
    };
  }

  function handleManualRefresh() {
    refreshTree();
  }

  if (loading) {
    return <div className="text-center py-8">Loading directory tree...</div>;
  }

  if (!tree) {
    return <div className="text-center py-8 text-gray-500">No directories found</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Directory View</h2>
        <div className="flex items-center gap-4">
          {lastUpdated && (
            <span className="text-sm text-gray-500">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={handleManualRefresh}
            disabled={refreshing}
            className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
          >
            {refreshing ? (
              <>
                <span className="inline-block animate-spin">⟳</span>
                Refreshing...
              </>
            ) : (
              <>
                <span>⟳</span>
                Refresh
              </>
            )}
          </button>
        </div>
      </div>

      <div className="border rounded-lg bg-white">
        <DirectoryTree node={tree} onSelect={handleSelect} />
      </div>
    </div>
  );
}
