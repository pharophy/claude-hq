export interface DirectoryNode {
  path: string;
  name: string;
  children: DirectoryNode[];
  sessionCount: number;
  taskCount: number;
  isExpanded: boolean;
}

interface Props {
  node: DirectoryNode;
  onSelect: (path: string) => void;
  level?: number;
}

export function DirectoryTree({ node, onSelect, level = 0 }: Props) {
  return (
    <div className="space-y-1">
      <div
        className={`flex items-center gap-2 px-2 py-1 hover:bg-gray-100 cursor-pointer`}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={() => onSelect(node.path)}
      >
        <span className="text-gray-500">{node.children.length > 0 ? '📁' : '📄'}</span>
        <span className="flex-1 text-sm">{node.name}</span>
        <span className="text-xs text-gray-500">
          {node.sessionCount > 0 && `${node.sessionCount} sessions`}
          {node.sessionCount > 0 && node.taskCount > 0 && ', '}
          {node.taskCount > 0 && `${node.taskCount} tasks`}
        </span>
      </div>
      {node.isExpanded && node.children.map((child) => (
        <DirectoryTree key={child.path} node={child} onSelect={onSelect} level={level + 1} />
      ))}
    </div>
  );
}
