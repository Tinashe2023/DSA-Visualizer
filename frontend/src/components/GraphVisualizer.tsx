import { useState, useCallback } from 'react';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Play, RotateCcw, Plus } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface GraphNode {
  id: number;
  x: number;
  y: number;
}

interface GraphEdge {
  from: number;
  to: number;
}

export function GraphVisualizer() {
  const [nodes, setNodes] = useState<GraphNode[]>([
    { id: 1, x: 200, y: 100 },
    { id: 2, x: 100, y: 250 },
    { id: 3, x: 300, y: 250 },
    { id: 4, x: 200, y: 400 },
  ]);
  const [edges, setEdges] = useState<GraphEdge[]>([
    { from: 1, to: 2 },
    { from: 1, to: 3 },
    { from: 2, to: 4 },
    { from: 3, to: 4 },
  ]);
  const [selectedNode, setSelectedNode] = useState<number | null>(null);
  const [highlightedNodes, setHighlightedNodes] = useState<Set<number>>(new Set());
  const [visitedNodes, setVisitedNodes] = useState<Set<number>>(new Set());
  const [traversalPath, setTraversalPath] = useState<number[]>([]);
  const [newNodeId, setNewNodeId] = useState('5');
  const [edgeFrom, setEdgeFrom] = useState('');
  const [edgeTo, setEdgeTo] = useState('');

  const addNode = () => {
    const id = parseInt(newNodeId);
    if (isNaN(id) || nodes.some(n => n.id === id)) {
      toast.error('Invalid or duplicate node ID');
      return;
    }
    const angle = (nodes.length * 60) * (Math.PI / 180);
    const x = 300 + Math.cos(angle) * 150;
    const y = 250 + Math.sin(angle) * 150;
    setNodes([...nodes, { id, x, y }]);
    setNewNodeId((id + 1).toString());
    toast.success(`Node ${id} added`);
  };

  const addEdge = () => {
    const from = parseInt(edgeFrom);
    const to = parseInt(edgeTo);
    if (isNaN(from) || isNaN(to)) {
      toast.error('Invalid node IDs');
      return;
    }
    if (!nodes.some(n => n.id === from) || !nodes.some(n => n.id === to)) {
      toast.error('Nodes do not exist');
      return;
    }
    if (edges.some(e => e.from === from && e.to === to)) {
      toast.error('Edge already exists');
      return;
    }
    setEdges([...edges, { from, to }]);
    setEdgeFrom('');
    setEdgeTo('');
    toast.success(`Edge ${from} → ${to} added`);
  };

  const getAdjacencyList = (): Map<number, number[]> => {
    const adjList = new Map<number, number[]>();
    nodes.forEach(node => adjList.set(node.id, []));
    edges.forEach(edge => {
      adjList.get(edge.from)?.push(edge.to);
      adjList.get(edge.to)?.push(edge.from); // For undirected graph
    });
    return adjList;
  };

  const bfs = async (startId: number) => {
    setHighlightedNodes(new Set());
    setVisitedNodes(new Set());
    setTraversalPath([]);

    const adjList = getAdjacencyList();
    const visited = new Set<number>();
    const queue = [startId];
    const path: number[] = [];

    visited.add(startId);

    while (queue.length > 0) {
      const current = queue.shift()!;
      path.push(current);
      setTraversalPath([...path]);
      setHighlightedNodes(new Set([current]));
      setVisitedNodes(new Set(visited));

      await new Promise(resolve => setTimeout(resolve, 800));

      const neighbors = adjList.get(current) || [];
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }
    setHighlightedNodes(new Set());
    toast.success('BFS completed');
  };

  const dfs = async (startId: number) => {
    setHighlightedNodes(new Set());
    setVisitedNodes(new Set());
    setTraversalPath([]);

    const adjList = getAdjacencyList();
    const visited = new Set<number>();
    const path: number[] = [];

    const dfsRecursive = async (nodeId: number) => {
      visited.add(nodeId);
      path.push(nodeId);
      setTraversalPath([...path]);
      setHighlightedNodes(new Set([nodeId]));
      setVisitedNodes(new Set(visited));

      await new Promise(resolve => setTimeout(resolve, 800));

      const neighbors = adjList.get(nodeId) || [];
      for (const neighbor of neighbors) {
        if (!visited.has(neighbor)) {
          await dfsRecursive(neighbor);
        }
      }
    };

    await dfsRecursive(startId);
    setHighlightedNodes(new Set());
    toast.success('DFS completed');
  };

  const handleReset = () => {
    setNodes([
      { id: 1, x: 200, y: 100 },
      { id: 2, x: 100, y: 250 },
      { id: 3, x: 300, y: 250 },
      { id: 4, x: 200, y: 400 },
    ]);
    setEdges([
      { from: 1, to: 2 },
      { from: 1, to: 3 },
      { from: 2, to: 4 },
      { from: 3, to: 4 },
    ]);
    setHighlightedNodes(new Set());
    setVisitedNodes(new Set());
    setTraversalPath([]);
    setSelectedNode(null);
    setNewNodeId('5');
  };

  return (
    <div className="space-y-6">
      {/* Add Node/Edge Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex gap-2">
          <Input
            type="number"
            value={newNodeId}
            onChange={(e) => setNewNodeId(e.target.value)}
            placeholder="Node ID"
            className="bg-white/10 text-white border-white/20"
          />
          <Button onClick={addNode} className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Add Node
          </Button>
        </div>
        <div className="flex gap-2">
          <Input
            type="number"
            value={edgeFrom}
            onChange={(e) => setEdgeFrom(e.target.value)}
            placeholder="From"
            className="bg-white/10 text-white border-white/20"
          />
          <Input
            type="number"
            value={edgeTo}
            onChange={(e) => setEdgeTo(e.target.value)}
            placeholder="To"
            className="bg-white/10 text-white border-white/20"
          />
          <Button onClick={addEdge} className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Add Edge
          </Button>
        </div>
      </div>

      {/* Algorithm Controls */}
      <div>
        <label className="block text-white mb-2">Select Start Node & Run Algorithm:</label>
        <div className="flex flex-wrap gap-2">
          {nodes.map(node => (
            <Button
              key={node.id}
              onClick={() => setSelectedNode(node.id)}
              variant={selectedNode === node.id ? 'default' : 'outline'}
              size="sm"
            >
              Node {node.id}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          <Button
            onClick={() => selectedNode && bfs(selectedNode)}
            disabled={!selectedNode}
            variant="secondary"
            className="flex items-center gap-2"
          >
            <Play className="w-4 h-4" />
            Run BFS
          </Button>
          <Button
            onClick={() => selectedNode && dfs(selectedNode)}
            disabled={!selectedNode}
            variant="secondary"
            className="flex items-center gap-2"
          >
            <Play className="w-4 h-4" />
            Run DFS
          </Button>
          <Button onClick={handleReset} variant="outline" className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4" />
            Reset
          </Button>
        </div>
      </div>

      {/* Traversal Path */}
      {traversalPath.length > 0 && (
        <div className="p-3 bg-white/5 rounded-md border border-white/10">
          <span className="text-white/70">Traversal Path: </span>
          {traversalPath.map((val, idx) => (
            <Badge key={idx} variant="secondary" className="ml-1">
              {val}
            </Badge>
          ))}
        </div>
      )}

      {/* Graph Visualization */}
      <div className="bg-white/5 rounded-lg border border-white/10 p-6">
        <svg viewBox="0 0 600 500" className="w-full h-[500px]">
          {/* Draw edges */}
          {edges.map((edge, idx) => {
            const fromNode = nodes.find(n => n.id === edge.from);
            const toNode = nodes.find(n => n.id === edge.to);
            if (!fromNode || !toNode) return null;
            return (
              <line
                key={`edge-${idx}`}
                x1={fromNode.x}
                y1={fromNode.y}
                x2={toNode.x}
                y2={toNode.y}
                stroke="rgba(255, 255, 255, 0.3)"
                strokeWidth="2"
              />
            );
          })}

          {/* Draw nodes */}
          {nodes.map(node => {
            const isHighlighted = highlightedNodes.has(node.id);
            const isVisited = visitedNodes.has(node.id);
            return (
              <g key={node.id}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r="30"
                  fill={isHighlighted ? '#8b5cf6' : isVisited ? '#4c1d95' : '#1e293b'}
                  stroke={isHighlighted ? '#a78bfa' : '#475569'}
                  strokeWidth="3"
                  className="transition-all duration-300 cursor-pointer"
                  onClick={() => setSelectedNode(node.id)}
                />
                <text
                  x={node.x}
                  y={node.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill="white"
                  fontSize="18"
                  fontWeight="600"
                  className="pointer-events-none"
                >
                  {node.id}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
