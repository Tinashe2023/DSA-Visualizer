export enum DSAMode {
  BST = 'Binary Search Tree',
  AVL = 'AVL Tree',
  MAX_HEAP = 'Max Heap',
  MIN_HEAP = 'Min Heap',
  GRAPH = 'Graph (General)',
  TOWERS_OF_HANOI = 'Towers of Hanoi',
}

export interface NodeData {
  id: string;
  value: number;
  x: number;
  y: number;
}

export interface EdgeData {
  id: string;
  source: string;
  target: string;
}

export interface ValidationResult {
  isValid: boolean;
  message: string;
  nodeId?: string; // ID of the node causing the issue
}

export interface TraversalResult {
  type: string;
  sequence: number[];
}

export type HanoiState = number[][]; // 3 arrays representing rods, containing disk sizes
