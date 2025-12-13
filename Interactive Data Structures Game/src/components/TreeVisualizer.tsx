import { useEffect, useRef } from 'react';
import { TreeNode } from './TreeBuilder';

interface TreeVisualizerProps {
  root: TreeNode | null;
  highlightedNodes?: Set<number>;
  selectedNode?: TreeNode | null;
  onNodeClick?: (node: TreeNode) => void;
  validationErrors?: Set<number>;
}

interface NodePosition {
  x: number;
  y: number;
  node: TreeNode;
}

export function TreeVisualizer({ root, highlightedNodes = new Set(), selectedNode, onNodeClick, validationErrors = new Set() }: TreeVisualizerProps) {
  const svgRef = useRef<SVGSVGElement>(null);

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

  if (!root) {
    return (
      <div className="bg-white/5 rounded-lg border border-white/10 p-12 text-center">
        <p className="text-white/50">No tree to display. Start by inserting values!</p>
      </div>
    );
  }

  const depth = getTreeDepth(root);
  const initialSpacing = Math.max(150, 50 * Math.pow(2, depth - 1));
  const positions: NodePosition[] = [];
  calculatePositions(root, 400, 50, initialSpacing, positions);

  // Calculate SVG bounds
  const minX = Math.min(...positions.map(p => p.x)) - 50;
  const maxX = Math.max(...positions.map(p => p.x)) + 50;
  const maxY = Math.max(...positions.map(p => p.y)) + 50;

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

        {/* Draw nodes */}
        {positions.map((pos, idx) => {
          const isHighlighted = highlightedNodes.has(pos.node.value);
          const isSelected = selectedNode?.value === pos.node.value;
          const hasValidationError = validationErrors.has(pos.node.value);
          return (
            <g key={`node-${idx}`} style={{ cursor: onNodeClick ? 'pointer' : 'default' }}>
              <circle
                cx={pos.x}
                cy={pos.y}
                r="30"
                fill={isHighlighted ? '#8b5cf6' : (isSelected ? '#ec4899' : (hasValidationError ? '#ef4444' : '#1e293b'))}
                stroke={isHighlighted ? '#a78bfa' : (isSelected ? '#f9a8d4' : (hasValidationError ? '#f87171' : '#64748b'))}
                strokeWidth="3"
                className="transition-all duration-300"
                onClick={() => onNodeClick && onNodeClick(pos.node)}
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