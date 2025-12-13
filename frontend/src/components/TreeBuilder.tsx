import { useState } from 'react';
import { TreeVisualizerDragDrop } from './TreeVisualizerDragDrop';
import { DraggableNumber } from './DraggableNumber';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { Play, RotateCcw, CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

type TreeType = 'BST' | 'AVL' | 'Complete' | 'Balanced';
type TraversalType = 'inorder' | 'preorder' | 'postorder' | 'bfs' | 'dfs';

export interface TreeNode {
  value: number;
  left: TreeNode | null;
  right: TreeNode | null;
  height?: number;
  parent?: TreeNode | null;
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
  errorNodes: Set<number>;
}

export function TreeBuilder() {
  const [treeType, setTreeType] = useState<TreeType>('BST');
  const [root, setRoot] = useState<TreeNode | null>(null);
  const [availableNumbers, setAvailableNumbers] = useState<number[]>([5, 3, 7, 2, 4, 6, 8, 1, 9, 10]);
  const [draggedNumber, setDraggedNumber] = useState<number | null>(null);
  const [traversalPath, setTraversalPath] = useState<number[]>([]);
  const [highlightedNodes, setHighlightedNodes] = useState<Set<number>>(new Set());
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);

  // Helper function to clone tree structure
  const cloneTree = (node: TreeNode | null, parent: TreeNode | null = null): TreeNode | null => {
    if (!node) return null;
    const newNode: TreeNode = {
      value: node.value,
      left: null,
      right: null,
      height: node.height,
      parent: parent
    };
    newNode.left = cloneTree(node.left, newNode);
    newNode.right = cloneTree(node.right, newNode);
    return newNode;
  };

  const handleDragStart = (number: number) => {
    setDraggedNumber(number);
  };

  const handleDragEnd = () => {
    setDraggedNumber(null);
  };

  const handleDropOnRoot = (number: number) => {
    if (root !== null) {
      toast.error('Root already exists. Reset to create a new tree.');
      return;
    }
    const newRoot: TreeNode = { value: number, left: null, right: null, parent: null };
    setRoot(newRoot);
    setAvailableNumbers(availableNumbers.filter(n => n !== number));
    setValidationResult(null);
    toast.success(`Created root with value ${number}`);
  };

  const handleDropOnNode = (parentNode: TreeNode, position: 'left' | 'right', number: number) => {
    if (position === 'left' && parentNode.left !== null) {
      toast.error('This node already has a left child');
      return;
    }
    if (position === 'right' && parentNode.right !== null) {
      toast.error('This node already has a right child');
      return;
    }

    const newNode: TreeNode = { value: number, left: null, right: null, parent: parentNode };
    
    if (position === 'left') {
      parentNode.left = newNode;
    } else {
      parentNode.right = newNode;
    }
    
    setRoot(cloneTree(root));
    setAvailableNumbers(availableNumbers.filter(n => n !== number));
    setValidationResult(null);
    toast.success(`Added ${number} as ${position} child of ${parentNode.value}`);
  };

  // Validation functions
  const validateBST = (node: TreeNode | null, min: number = -Infinity, max: number = Infinity, errors: string[], errorNodes: Set<number>): boolean => {
    if (!node) return true;
    
    if (node.value <= min || node.value >= max) {
      errors.push(`Node ${node.value} violates BST property (must be between ${min === -Infinity ? '-∞' : min} and ${max === Infinity ? '∞' : max})`);
      errorNodes.add(node.value);
      return false;
    }
    
    return validateBST(node.left, min, node.value, errors, errorNodes) && 
           validateBST(node.right, node.value, max, errors, errorNodes);
  };

  const getHeight = (node: TreeNode | null): number => {
    if (!node) return 0;
    return 1 + Math.max(getHeight(node.left), getHeight(node.right));
  };

  const getBalance = (node: TreeNode | null): number => {
    if (!node) return 0;
    return getHeight(node.left) - getHeight(node.right);
  };

  const validateAVL = (node: TreeNode | null, errors: string[], errorNodes: Set<number>): boolean => {
    if (!node) return true;
    
    const balance = getBalance(node);
    if (Math.abs(balance) > 1) {
      errors.push(`Node ${node.value} is unbalanced (balance factor: ${balance}, must be -1, 0, or 1)`);
      errorNodes.add(node.value);
      return false;
    }
    
    return validateAVL(node.left, errors, errorNodes) && validateAVL(node.right, errors, errorNodes);
  };

  const isCompleteBinaryTree = (node: TreeNode | null): boolean => {
    if (!node) return true;
    
    const queue: (TreeNode | null)[] = [node];
    let foundNull = false;
    
    while (queue.length > 0) {
      const current = queue.shift()!;
      
      if (current === null) {
        foundNull = true;
      } else {
        if (foundNull) {
          return false;
        }
        queue.push(current.left);
        queue.push(current.right);
      }
    }
    return true;
  };

  const validateComplete = (node: TreeNode | null, errors: string[], errorNodes: Set<number>): boolean => {
    if (!isCompleteBinaryTree(node)) {
      errors.push('Tree is not a Complete Binary Tree. All levels must be filled except possibly the last, which must be filled from left to right.');
      // Mark all nodes as errors for complete binary tree
      const markAllNodes = (n: TreeNode | null) => {
        if (n) {
          errorNodes.add(n.value);
          markAllNodes(n.left);
          markAllNodes(n.right);
        }
      };
      markAllNodes(node);
      return false;
    }
    return true;
  };

  const validateBalanced = (node: TreeNode | null, errors: string[], errorNodes: Set<number>): { isBalanced: boolean; height: number } => {
    if (!node) return { isBalanced: true, height: 0 };
    
    const left = validateBalanced(node.left, errors, errorNodes);
    const right = validateBalanced(node.right, errors, errorNodes);
    
    const heightDiff = Math.abs(left.height - right.height);
    const isBalanced = left.isBalanced && right.isBalanced && heightDiff <= 1;
    
    if (!isBalanced && left.isBalanced && right.isBalanced) {
      errors.push(`Node ${node.value} is unbalanced (left height: ${left.height}, right height: ${right.height}, difference: ${heightDiff})`);
      errorNodes.add(node.value);
    }
    
    return {
      isBalanced: isBalanced,
      height: 1 + Math.max(left.height, right.height)
    };
  };

  const validateTree = () => {
    if (!root) {
      toast.error('No tree to validate');
      return;
    }

    const errors: string[] = [];
    const errorNodes = new Set<number>();
    let isValid = true;

    switch (treeType) {
      case 'BST':
        isValid = validateBST(root, -Infinity, Infinity, errors, errorNodes);
        break;
      case 'AVL':
        // AVL must be BST first
        isValid = validateBST(root, -Infinity, Infinity, errors, errorNodes);
        if (isValid) {
          isValid = validateAVL(root, errors, errorNodes);
        }
        break;
      case 'Complete':
        isValid = validateComplete(root, errors, errorNodes);
        break;
      case 'Balanced':
        const result = validateBalanced(root, errors, errorNodes);
        isValid = result.isBalanced;
        break;
    }

    setValidationResult({ isValid, errors, errorNodes });
    
    if (isValid) {
      toast.success(`✅ Valid ${treeType} tree!`);
    } else {
      toast.error(`❌ Invalid ${treeType} tree. Check the errors below.`);
    }
  };

  // Traversal operations
  const inorderTraversal = (node: TreeNode | null, result: number[] = []): number[] => {
    if (node) {
      inorderTraversal(node.left, result);
      result.push(node.value);
      inorderTraversal(node.right, result);
    }
    return result;
  };

  const preorderTraversal = (node: TreeNode | null, result: number[] = []): number[] => {
    if (node) {
      result.push(node.value);
      preorderTraversal(node.left, result);
      preorderTraversal(node.right, result);
    }
    return result;
  };

  const postorderTraversal = (node: TreeNode | null, result: number[] = []): number[] => {
    if (node) {
      postorderTraversal(node.left, result);
      postorderTraversal(node.right, result);
      result.push(node.value);
    }
    return result;
  };

  const bfsTraversal = (root: TreeNode | null): number[] => {
    if (!root) return [];
    const result: number[] = [];
    const queue: TreeNode[] = [root];
    while (queue.length > 0) {
      const node = queue.shift()!;
      result.push(node.value);
      if (node.left) queue.push(node.left);
      if (node.right) queue.push(node.right);
    }
    return result;
  };

  const dfsTraversal = (node: TreeNode | null, result: number[] = []): number[] => {
    if (node) {
      result.push(node.value);
      dfsTraversal(node.left, result);
      dfsTraversal(node.right, result);
    }
    return result;
  };

  const handleTraversal = (type: TraversalType) => {
    let result: number[] = [];
    switch (type) {
      case 'inorder':
        result = inorderTraversal(root);
        break;
      case 'preorder':
        result = preorderTraversal(root);
        break;
      case 'postorder':
        result = postorderTraversal(root);
        break;
      case 'bfs':
        result = bfsTraversal(root);
        break;
      case 'dfs':
        result = dfsTraversal(root);
        break;
    }
    setTraversalPath(result);
    animateTraversal(result);
  };

  const animateTraversal = async (path: number[]) => {
    setHighlightedNodes(new Set());
    for (let i = 0; i < path.length; i++) {
      await new Promise(resolve => setTimeout(resolve, 500));
      setHighlightedNodes(prev => new Set([...prev, path[i]]));
    }
  };

  const handleReset = () => {
    setRoot(null);
    setAvailableNumbers([5, 3, 7, 2, 4, 6, 8, 1, 9, 10]);
    setTraversalPath([]);
    setHighlightedNodes(new Set());
    setValidationResult(null);
    setDraggedNumber(null);
  };

  return (
    <div className="space-y-6">
      {/* Tree Type Selection */}
      <div>
        <label className="block text-white mb-2">Select Tree Type to Build:</label>
        <div className="flex flex-wrap gap-2">
          {(['BST', 'AVL', 'Complete', 'Balanced'] as TreeType[]).map(type => (
            <Button
              key={type}
              onClick={() => {
                setTreeType(type);
                setValidationResult(null);
              }}
              variant={treeType === type ? 'default' : 'outline'}
              size="sm"
            >
              {type}
            </Button>
          ))}
        </div>
        <p className="text-white/60 text-sm mt-2">
          {treeType === 'BST' && 'Binary Search Tree: Left child < Parent < Right child'}
          {treeType === 'AVL' && 'AVL Tree: Self-balancing BST with balance factor -1, 0, or 1'}
          {treeType === 'Complete' && 'Complete Binary Tree: All levels filled except last, filled left to right'}
          {treeType === 'Balanced' && 'Balanced Binary Tree: Height difference between subtrees ≤ 1'}
        </p>
      </div>

      {/* Drag and Drop Instructions */}
      <div className="p-4 bg-blue-500/20 rounded-lg border border-blue-500/30">
        <h3 className="text-blue-200 mb-1">🎯 How to Build Your Tree:</h3>
        <ol className="text-blue-100 text-sm space-y-1 list-decimal list-inside">
          <li>Drag a number from the array below</li>
          <li>Drop it on the "Root Zone" to create the root (if tree is empty)</li>
          <li>Or drop it on the left/right drop zones next to any existing node</li>
          <li>Once you've built your tree, click "Validate Tree" to check if it's correct!</li>
        </ol>
      </div>

      {/* Array Input - Draggable */}
      <div>
        <label className="block text-white mb-2">Available Numbers (Drag to Build Tree):</label>
        <div className="bg-white/5 rounded-lg border border-white/10 p-4">
          <div className="flex flex-wrap gap-3">
            {availableNumbers.map((num, idx) => (
              <DraggableNumber
                key={`${num}-${idx}`}
                number={num}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
              />
            ))}
          </div>
          {availableNumbers.length === 0 && (
            <p className="text-white/50 text-center py-4">No numbers available. Reset to start over!</p>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-3">
        <Button onClick={validateTree} disabled={!root} className="flex items-center gap-2">
          {validationResult?.isValid ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <XCircle className="w-4 h-4" />
          )}
          Validate Tree
        </Button>
        <Button onClick={handleReset} variant="outline" className="flex items-center gap-2">
          <RotateCcw className="w-4 h-4" />
          Reset
        </Button>
      </div>

      {/* Validation Result */}
      {validationResult && (
        <Alert className={`${validationResult.isValid ? 'bg-green-500/20 border-green-500/30' : 'bg-red-500/20 border-red-500/30'}`}>
          <AlertDescription>
            <div className={validationResult.isValid ? 'text-green-200' : 'text-red-200'}>
              {validationResult.isValid ? (
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>✅ This is a valid {treeType} tree!</span>
                </div>
              ) : (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <XCircle className="w-5 h-5" />
                    <span>❌ Invalid {treeType} tree</span>
                  </div>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    {validationResult.errors.map((error, idx) => (
                      <li key={idx}>{error}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Traversals */}
      <div>
        <label className="block text-white mb-2">Traversals:</label>
        <div className="flex flex-wrap gap-2">
          {(['inorder', 'preorder', 'postorder', 'bfs', 'dfs'] as TraversalType[]).map(type => (
            <Button
              key={type}
              onClick={() => handleTraversal(type)}
              variant="secondary"
              size="sm"
              disabled={!root}
              className="flex items-center gap-2"
            >
              <Play className="w-3 h-3" />
              {type.toUpperCase()}
            </Button>
          ))}
        </div>
        {traversalPath.length > 0 && (
          <div className="mt-3 p-3 bg-white/5 rounded-md border border-white/10">
            <span className="text-white/70">Path: </span>
            {traversalPath.map((val, idx) => (
              <Badge key={idx} variant="secondary" className="ml-1">
                {val}
              </Badge>
            ))}
          </div>
        )}
      </div>

      {/* Tree Visualization with Drop Zones */}
      <TreeVisualizerDragDrop
        root={root}
        highlightedNodes={highlightedNodes}
        validationErrors={validationResult?.errorNodes || new Set()}
        onDropOnRoot={handleDropOnRoot}
        onDropOnNode={handleDropOnNode}
        isDragging={draggedNumber !== null}
      />
    </div>
  );
}
