import { useRef, useState } from 'react';
import { TreeNode } from './TreeBuilder';

interface TreeVisualizerDragDropProps {
  root: TreeNode | null;
  highlightedNodes?: Set<number>;
  validationErrors?: Set<number>;
  onDropOnRoot: (number: number) => void;
  onDropOnNode: (node: TreeNode, position: 'left' | 'right', number: number) => void;
  isDragging: boolean;
}

interface NodePosition {
  x: number;
  y: number;
  node: TreeNode;
}

export function TreeVisualizerDragDrop({ 
  root, 
  highlightedNodes = new Set(), 
  validationErrors = new Set(),
  onDropOnRoot,
  onDropOnNode,
  isDragging
}: TreeVisualizerDragDropProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoveredDropZone, setHoveredDropZone] = useState<{ nodeValue: number; position: 'left' | 'right' } | null>(null);
  const [isHoveringRoot, setIsHoveringRoot] = useState(false);

  const calculatePositions = (
    node: TreeNode | null,
    x: number,
    y: number,
    horizontalSpacing: number,
    positions: NodePosition[]
  ): void => {
    if (!node) return;

    positions.push({ x, y, node });

    const verticalSpacing = 80;
    if (node.left) {
      calculatePositions(node.left, x - horizontalSpacing, y + verticalSpacing, horizontalSpacing / 2, positions);
    }
    if (node.right) {
      calculatePositions(node.right, x + horizontalSpacing, y + verticalSpacing, horizontalSpacing / 2, positions);
    }
  };

  const getTreeDepth = (node: TreeNode | null): number => {
    if (!node) return 0;
    return 1 + Math.max(getTreeDepth(node.left), getTreeDepth(node.right));
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDropRoot = (e: React.DragEvent) => {
    e.preventDefault();
    const number = parseInt(e.dataTransfer.getData('number'));
    if (!isNaN(number)) {
      onDropOnRoot(number);
    }
    setIsHoveringRoot(false);
  };

  const handleDropOnNodeZone = (e: React.DragEvent, node: TreeNode, position: 'left' | 'right') => {
    e.preventDefault();
    e.stopPropagation();
    const number = parseInt(e.dataTransfer.getData('number'));
    if (!isNaN(number)) {
      onDropOnNode(node, position, number);
    }
    setHoveredDropZone(null);
  };

  if (!root) {
    return (
      <div 
        className={`bg-white/5 rounded-lg border-2 border-dashed p-12 text-center transition-all ${
          isHoveringRoot && isDragging 
            ? 'border-green-500 bg-green-500/10' 
            : isDragging 
            ? 'border-purple-500 bg-purple-500/10' 
            : 'border-white/10'
        }`}
        onDragOver={handleDragOver}
        onDrop={handleDropRoot}
        onDragEnter={() => isDragging && setIsHoveringRoot(true)}
        onDragLeave={() => setIsHoveringRoot(false)}
      >
        <p className="text-white/70 text-lg mb-2">
          {isDragging ? '👆 Drop here to create root!' : '📦 Root Zone'}
        </p>
        <p className="text-white/50">Drag a number here to create the root node</p>
      </div>
    );
  }

  const depth = getTreeDepth(root);
  const initialSpacing = Math.max(150, 50 * Math.pow(2, depth - 1));
  const positions: NodePosition[] = [];
  calculatePositions(root, 400, 50, initialSpacing, positions);

  // Calculate SVG bounds
  const minX = Math.min(...positions.map(p => p.x)) - 100;
  const maxX = Math.max(...positions.map(p => p.x)) + 100;
  const maxY = Math.max(...positions.map(p => p.y)) + 80;

  return (
    <div className="bg-white/5 rounded-lg border border-white/10 p-6 overflow-auto">
      <svg
        ref={svgRef}
        viewBox={`${minX} 0 ${maxX - minX} ${maxY}`}
        className="w-full h-[500px]"
      >
        {/* Draw edges */}
        {positions.map((pos, idx) => (
          <g key={`edges-${idx}`}>
            {pos.node.left && (
              <line
                x1={pos.x}
                y1={pos.y}
                x2={positions.find(p => p.node === pos.node.left)?.x}
                y2={positions.find(p => p.node === pos.node.left)?.y}
                stroke="rgba(255, 255, 255, 0.4)"
                strokeWidth="3"
              />
            )}
            {pos.node.right && (
              <line
                x1={pos.x}
                y1={pos.y}
                x2={positions.find(p => p.node === pos.node.right)?.x}
                y2={positions.find(p => p.node === pos.node.right)?.y}
                stroke="rgba(255, 255, 255, 0.4)"
                strokeWidth="3"
              />
            )}
          </g>
        ))}

        {/* Draw nodes with drop zones */}
        {positions.map((pos, idx) => {
          const isHighlighted = highlightedNodes.has(pos.node.value);
          const hasValidationError = validationErrors.has(pos.node.value);
          const hasLeftChild = pos.node.left !== null;
          const hasRightChild = pos.node.right !== null;
          
          return (
            <g key={`node-${idx}`}>
              {/* Left Drop Zone */}
              {!hasLeftChild && isDragging && (
                <foreignObject
                  x={pos.x - 70}
                  y={pos.y + 20}
                  width="40"
                  height="40"
                >
                  <div
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDropOnNodeZone(e, pos.node, 'left')}
                    onDragEnter={() => setHoveredDropZone({ nodeValue: pos.node.value, position: 'left' })}
                    onDragLeave={() => setHoveredDropZone(null)}
                    className={`w-full h-full rounded-full border-2 border-dashed flex items-center justify-center text-xs transition-all ${
                      hoveredDropZone?.nodeValue === pos.node.value && hoveredDropZone?.position === 'left'
                        ? 'border-green-500 bg-green-500/30 text-green-200'
                        : 'border-purple-400 bg-purple-500/10 text-purple-200'
                    }`}
                    style={{ cursor: 'pointer' }}
                  >
                    L
                  </div>
                </foreignObject>
              )}

              {/* Right Drop Zone */}
              {!hasRightChild && isDragging && (
                <foreignObject
                  x={pos.x + 30}
                  y={pos.y + 20}
                  width="40"
                  height="40"
                >
                  <div
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDropOnNodeZone(e, pos.node, 'right')}
                    onDragEnter={() => setHoveredDropZone({ nodeValue: pos.node.value, position: 'right' })}
                    onDragLeave={() => setHoveredDropZone(null)}
                    className={`w-full h-full rounded-full border-2 border-dashed flex items-center justify-center text-xs transition-all ${
                      hoveredDropZone?.nodeValue === pos.node.value && hoveredDropZone?.position === 'right'
                        ? 'border-green-500 bg-green-500/30 text-green-200'
                        : 'border-purple-400 bg-purple-500/10 text-purple-200'
                    }`}
                    style={{ cursor: 'pointer' }}
                  >
                    R
                  </div>
                </foreignObject>
              )}

              {/* Node Circle */}
              <circle
                cx={pos.x}
                cy={pos.y}
                r="30"
                fill={isHighlighted ? '#8b5cf6' : (hasValidationError ? '#ef4444' : '#1e293b')}
                stroke={isHighlighted ? '#a78bfa' : (hasValidationError ? '#f87171' : '#64748b')}
                strokeWidth="3"
                className="transition-all duration-300"
              />
              <text
                x={pos.x}
                y={pos.y}
                textAnchor="middle"
                dominantBaseline="middle"
                fill="white"
                fontSize="20"
                fontWeight="700"
                style={{ textShadow: '0 2px 4px rgba(0,0,0,0.5)', pointerEvents: 'none' }}
              >
                {pos.node.value}
              </text>
              {pos.node.height !== undefined && (
                <text
                  x={pos.x}
                  y={pos.y + 45}
                  textAnchor="middle"
                  fill="rgba(255, 255, 255, 0.7)"
                  fontSize="14"
                  fontWeight="600"
                  style={{ pointerEvents: 'none' }}
                >
                  h:{pos.node.height}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
