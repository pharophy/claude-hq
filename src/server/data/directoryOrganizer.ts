export interface DirectoryNode {
  path: string;
  name: string;
  children: DirectoryNode[];
  sessionCount: number;
  taskCount: number;
  isExpanded: boolean;
}

export class DirectoryOrganizer {
  buildTree(paths: string[]): DirectoryNode {
    const root: DirectoryNode = {
      path: '/',
      name: '/',
      children: [],
      sessionCount: 0,
      taskCount: 0,
      isExpanded: false,
    };

    for (const fullPath of paths) {
      const parts = fullPath.split('/').filter((p) => p.length > 0);
      let currentNode = root;
      let currentPath = '';

      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        currentPath += '/' + part;

        let child = currentNode.children.find((c) => c.name === part);

        if (!child) {
          child = {
            path: currentPath,
            name: part,
            children: [],
            sessionCount: 0,
            taskCount: 0,
            isExpanded: false,
          };
          currentNode.children.push(child);
        }

        currentNode = child;
      }
    }

    this.sortTree(root);
    return root;
  }

  private sortTree(node: DirectoryNode): void {
    node.children.sort((a, b) => a.name.localeCompare(b.name));
    for (const child of node.children) {
      this.sortTree(child);
    }
  }

  findNode(root: DirectoryNode, path: string): DirectoryNode | null {
    if (root.path === path) {
      return root;
    }

    for (const child of root.children) {
      const found = this.findNode(child, path);
      if (found) {
        return found;
      }
    }

    return null;
  }

  expandNode(root: DirectoryNode, path: string): void {
    const node = this.findNode(root, path);
    if (node) {
      node.isExpanded = true;
    }
  }

  collapseNode(root: DirectoryNode, path: string): void {
    const node = this.findNode(root, path);
    if (node) {
      node.isExpanded = false;
    }
  }

  aggregateCounts(
    root: DirectoryNode,
    sessionsByDir: Map<string, number>,
    tasksByDir: Map<string, number>
  ): void {
    this.aggregateCountsRecursive(root, sessionsByDir, tasksByDir);
  }

  private aggregateCountsRecursive(
    node: DirectoryNode,
    sessionsByDir: Map<string, number>,
    tasksByDir: Map<string, number>
  ): { sessions: number; tasks: number } {
    let sessions = sessionsByDir.get(node.path) || 0;
    let tasks = tasksByDir.get(node.path) || 0;

    for (const child of node.children) {
      const childCounts = this.aggregateCountsRecursive(child, sessionsByDir, tasksByDir);
      sessions += childCounts.sessions;
      tasks += childCounts.tasks;
    }

    node.sessionCount = sessions;
    node.taskCount = tasks;

    return { sessions, tasks };
  }

  filterByDirectory<T extends { workingDirectory?: string }>(
    items: T[],
    directory: string
  ): T[] {
    return items.filter((item) => item.workingDirectory?.startsWith(directory));
  }

  getAllDescendantPaths(root: DirectoryNode, path: string): string[] {
    const node = this.findNode(root, path);
    if (!node) return [];

    const paths: string[] = [node.path];
    this.collectPaths(node, paths);
    return paths;
  }

  private collectPaths(node: DirectoryNode, paths: string[]): void {
    for (const child of node.children) {
      paths.push(child.path);
      this.collectPaths(child, paths);
    }
  }
}
