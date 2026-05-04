import { describe, it, expect, beforeEach } from 'vitest';
import { DirectoryOrganizer } from './directoryOrganizer';

describe('DirectoryOrganizer', () => {
  let organizer: DirectoryOrganizer;

  beforeEach(() => {
    organizer = new DirectoryOrganizer();
  });

  describe('buildTree', () => {
    it('should build tree from paths', () => {
      const paths = [
        '/home/user/project1',
        '/home/user/project2',
        '/home/other/project',
      ];

      const tree = organizer.buildTree(paths);

      expect(tree.children).toHaveLength(1);
      expect(tree.children[0].name).toBe('home');
      expect(tree.children[0].children).toHaveLength(2);
    });

    it('should sort children alphabetically', () => {
      const paths = ['/z', '/a', '/m'];
      const tree = organizer.buildTree(paths);

      expect(tree.children[0].name).toBe('a');
      expect(tree.children[1].name).toBe('m');
      expect(tree.children[2].name).toBe('z');
    });
  });

  describe('findNode', () => {
    it('should find node by path', () => {
      const paths = ['/home/user/project'];
      const tree = organizer.buildTree(paths);

      const node = organizer.findNode(tree, '/home/user');
      expect(node).toBeDefined();
      expect(node?.name).toBe('user');
    });

    it('should return null for non-existent path', () => {
      const paths = ['/home/user/project'];
      const tree = organizer.buildTree(paths);

      const node = organizer.findNode(tree, '/nonexistent');
      expect(node).toBeNull();
    });
  });

  describe('expand/collapse', () => {
    it('should expand node', () => {
      const paths = ['/home/user/project'];
      const tree = organizer.buildTree(paths);

      organizer.expandNode(tree, '/home/user');
      const node = organizer.findNode(tree, '/home/user');
      expect(node?.isExpanded).toBe(true);
    });

    it('should collapse node', () => {
      const paths = ['/home/user/project'];
      const tree = organizer.buildTree(paths);

      organizer.expandNode(tree, '/home/user');
      organizer.collapseNode(tree, '/home/user');
      const node = organizer.findNode(tree, '/home/user');
      expect(node?.isExpanded).toBe(false);
    });
  });

  describe('aggregateCounts', () => {
    it('should aggregate session and task counts', () => {
      const paths = ['/home/user/project1', '/home/user/project2'];
      const tree = organizer.buildTree(paths);

      const sessionsByDir = new Map([
        ['/home/user/project1', 5],
        ['/home/user/project2', 3],
      ]);
      const tasksByDir = new Map([['/home/user/project1', 2]]);

      organizer.aggregateCounts(tree, sessionsByDir, tasksByDir);

      const homeNode = organizer.findNode(tree, '/home');
      expect(homeNode?.sessionCount).toBe(8);
      expect(homeNode?.taskCount).toBe(2);
    });
  });

  describe('filterByDirectory', () => {
    it('should filter items by directory prefix', () => {
      const items = [
        { id: '1', workingDirectory: '/home/user/project1' },
        { id: '2', workingDirectory: '/home/user/project2' },
        { id: '3', workingDirectory: '/other/project' },
      ];

      const filtered = organizer.filterByDirectory(items, '/home/user');
      expect(filtered).toHaveLength(2);
      expect(filtered[0].id).toBe('1');
    });
  });

  describe('getAllDescendantPaths', () => {
    it('should return all descendant paths', () => {
      const paths = ['/home/user/project1', '/home/user/project2', '/home/other'];
      const tree = organizer.buildTree(paths);

      const descendants = organizer.getAllDescendantPaths(tree, '/home/user');
      expect(descendants).toContain('/home/user');
      expect(descendants).toContain('/home/user/project1');
      expect(descendants).toContain('/home/user/project2');
      expect(descendants).not.toContain('/home/other');
    });
  });
});
