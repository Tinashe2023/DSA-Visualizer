import { NodeData, EdgeData, ValidationResult, DSAMode } from '../types';

// Helper to build adjacency list
const buildAdjacency = (nodes: NodeData[], edges: EdgeData[]) => {
  const adj: Record<string, string[]> = {};
  const inDegree: Record<string, number> = {};
  
  nodes.forEach(n => {
    adj[n.id] = [];
    inDegree[n.id] = 0;
  });

  edges.forEach(e => {
    if (adj[e.source]) {
      adj[e.source].push(e.target);
      inDegree[e.target] = (inDegree[e.target] || 0) + 1;
    }
  });

  return { adj, inDegree };
};

// Helper to get children sorted by X coordinate (Left child, Right child)
const getChildren = (nodeId: string, adj: Record<string, string[]>, nodes: NodeData[]) => {
  const childrenIds = adj[nodeId] || [];
  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  
  // Sort children by X position to determine Left vs Right visually
  const parent = nodeMap.get(nodeId);
  if (!parent) return { left: null, right: null, all: [] };

  const childrenNodes = childrenIds.map(id => nodeMap.get(id)).filter((n): n is NodeData => !!n);
  
  // Sort strictly by X
  childrenNodes.sort((a, b) => a.x - b.x);

  return {
    all: childrenNodes,
    left: childrenNodes.find(c => c.x < parent.x) || null,
    right: childrenNodes.find(c => c.x > parent.x) || null,
    // Warning: This assumes a binary structure where user intentionally places left/right
  };
};

export const validateTreeStructure = (nodes: NodeData[], edges: EdgeData[]): { rootId: string | null, error: string | null } => {
    if (nodes.length === 0) return { rootId: null, error: null };
    
    const { inDegree } = buildAdjacency(nodes, edges);
    const roots = nodes.filter(n => inDegree[n.id] === 0);

    if (roots.length === 0) return { rootId: null, error: "Cycle detected or no root found." };
    if (roots.length > 1) return { rootId: null, error: "Multiple roots detected. Ensure the tree is connected." };

    return { rootId: roots[0].id, error: null };
};

export const validateBST = (nodes: NodeData[], edges: EdgeData[]): ValidationResult => {
  const structure = validateTreeStructure(nodes, edges);
  if (structure.error) return { isValid: false, message: structure.error };
  if (!structure.rootId) return { isValid: true, message: "Empty tree is valid." };

  const { adj } = buildAdjacency(nodes, edges);
  const nodeMap = new Map(nodes.map(n => [n.id, n]));

  const validateNode = (nodeId: string, min: number, max: number): ValidationResult => {
    const node = nodeMap.get(nodeId);
    if (!node) return { isValid: false, message: "Node not found" };

    if (node.value <= min || node.value >= max) {
      return { 
        isValid: false, 
        message: `Node ${node.value} violates BST property. It must be between ${min === -Infinity ? '-∞' : min} and ${max === Infinity ? '∞' : max}.`,
        nodeId: node.id
      };
    }

    const { left, right, all } = getChildren(nodeId, adj, nodes);

    // Structural check for Binary Tree (max 2 children)
    if (all.length > 2) return { isValid: false, message: `Node ${node.value} has more than 2 children.`, nodeId: node.id };

    // Check overlapping X coordinates or ambiguous placement
    if (left && right && left.x > right.x) {
        return { isValid: false, message: `Visual confusion: Left child of ${node.value} is to the right of the Right child.`, nodeId: node.id };
    }

    if (left) {
      const res = validateNode(left.id, min, node.value);
      if (!res.isValid) return res;
    }
    if (right) {
      const res = validateNode(right.id, node.value, max);
      if (!res.isValid) return res;
    }

    return { isValid: true, message: "Valid BST" };
  };

  return validateNode(structure.rootId, -Infinity, Infinity);
};

export const validateHeap = (nodes: NodeData[], edges: EdgeData[], type: DSAMode): ValidationResult => {
  const structure = validateTreeStructure(nodes, edges);
  if (structure.error) return { isValid: false, message: structure.error };
  if (!structure.rootId) return { isValid: true, message: "Empty heap is valid." };

  const { adj } = buildAdjacency(nodes, edges);
  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  const isMax = type === DSAMode.MAX_HEAP;

  const queue = [structure.rootId];
  // Note: Completeness check is hard visually without strict grid, skipping strict "Complete Tree" geometric check for this MVP
  // Focusing on Heap Property (Parent vs Child values)

  while(queue.length > 0) {
      const currId = queue.shift()!;
      const curr = nodeMap.get(currId)!;
      const childrenIds = adj[currId] || [];

      for(const childId of childrenIds) {
          const child = nodeMap.get(childId)!;
          if (isMax && curr.value < child.value) {
              return { isValid: false, message: `Max Heap violation: Parent ${curr.value} is smaller than child ${child.value}`, nodeId: curr.id };
          }
          if (!isMax && curr.value > child.value) {
              return { isValid: false, message: `Min Heap violation: Parent ${curr.value} is larger than child ${child.value}`, nodeId: curr.id };
          }
          queue.push(childId);
      }
  }

  return { isValid: true, message: `Valid ${type}` };
};

export const getTraversal = (type: 'inorder' | 'preorder' | 'postorder' | 'bfs', nodes: NodeData[], edges: EdgeData[]): number[] => {
    const { rootId } = validateTreeStructure(nodes, edges);
    if (!rootId) return [];

    const { adj } = buildAdjacency(nodes, edges);
    const nodeMap = new Map(nodes.map(n => [n.id, n]));
    const result: number[] = [];

    const traverse = (nodeId: string, order: 'in' | 'pre' | 'post') => {
        const node = nodeMap.get(nodeId);
        if (!node) return;
        const { left, right } = getChildren(nodeId, adj, nodes);

        if (order === 'pre') result.push(node.value);
        if (left) traverse(left.id, order);
        if (order === 'in') result.push(node.value);
        if (right) traverse(right.id, order);
        if (order === 'post') result.push(node.value);
    };

    if (type === 'bfs') {
        const queue = [rootId];
        while(queue.length) {
            const u = queue.shift()!;
            const node = nodeMap.get(u);
            if (node) result.push(node.value);
            // BFS usually goes Left to Right
            const { all } = getChildren(u, adj, nodes);
            all.forEach(c => queue.push(c.id));
        }
    } else {
        traverse(rootId, type === 'inorder' ? 'in' : type === 'preorder' ? 'pre' : 'post');
    }

    return result;
};

export const getHanoiSolution = (n: number, source: number, target: number, auxiliary: number): {from: number, to: number}[] => {
    const moves: {from: number, to: number}[] = [];
    
    const solve = (n: number, s: number, t: number, a: number) => {
        if (n === 1) {
            moves.push({ from: s, to: t });
            return;
        }
        solve(n - 1, s, a, t);
        moves.push({ from: s, to: t });
        solve(n - 1, a, t, s);
    };

    solve(n, source, target, auxiliary);
    return moves;
};
