import React, { useState, useRef, useEffect, useMemo } from 'react';
import { DSAMode, NodeData, EdgeData, ValidationResult, HanoiState } from './types';
import { validateBST, validateHeap, getTraversal, getHanoiSolution } from './services/dsaLogic';
import { askGemini } from './services/geminiService';
import { NodeComponent } from './components/NodeComponent';
import { RefreshCcw, CheckCircle, AlertTriangle, BrainCircuit, X, Undo2, Trash2, Play, FastForward, HelpCircle } from 'lucide-react';

interface HistoryState {
  nodes: NodeData[];
  edges: EdgeData[];
  generatedNumbers: number[];
  hanoiState?: HanoiState;
}

const App: React.FC = () => {
  // --- State ---
  const [mode, setMode] = useState<DSAMode>(DSAMode.BST);
  const [nodes, setNodes] = useState<NodeData[]>([]);
  const [edges, setEdges] = useState<EdgeData[]>([]);
  const [generatedNumbers, setGeneratedNumbers] = useState<number[]>([]);
  
  // Hanoi State
  const [hanoiState, setHanoiState] = useState<HanoiState>([[3, 2, 1], [], []]);
  const [hanoiDiskCount, setHanoiDiskCount] = useState(3);
  const [isSolvingHanoi, setIsSolvingHanoi] = useState(false);

  // History for Undo
  const [history, setHistory] = useState<HistoryState[]>([]);

  // Interaction State
  const [draggedNumber, setDraggedNumber] = useState<number | null>(null); // Number being dragged (or Disk size)
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null); // ID of node or Index of source Rod for Hanoi
  const [hoveredPlaceholderId, setHoveredPlaceholderId] = useState<string | null>(null); // Placeholder ID or 'rod-X'
  const [isOverSidebar, setIsOverSidebar] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isRepelling, setIsRepelling] = useState(false); // Magnet repulsion effect
  
  // Feedback State
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [traversalOrder, setTraversalOrder] = useState<number[] | null>(null);
  const [activeTraversalIndex, setActiveTraversalIndex] = useState<number>(-1);
  const [aiFeedback, setAiFeedback] = useState<string | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });

  // --- Constants & Helpers ---
  const ROOT_Y = 80;
  const VERTICAL_SPACING = 100;
  const BASE_HORIZONTAL_SPACING = 200;

  // Track canvas size for centering
  useEffect(() => {
    const updateSize = () => {
      if (canvasRef.current) {
        setCanvasSize({
          width: canvasRef.current.clientWidth,
          height: canvasRef.current.clientHeight
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    // Initial fallback if 0
    if (canvasRef.current && canvasRef.current.clientWidth === 0) {
         setTimeout(updateSize, 100);
    }
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Auto-dismiss validation result (Popup logic)
  useEffect(() => {
    if (validationResult) {
      const timer = setTimeout(() => {
        setValidationResult(null);
      }, 4000); // Dismiss after 4 seconds
      return () => clearTimeout(timer);
    }
  }, [validationResult]);

  const saveHistory = () => {
    setHistory(prev => [...prev, { 
        nodes: [...nodes], 
        edges: [...edges], 
        generatedNumbers: [...generatedNumbers],
        hanoiState: hanoiState.map(rod => [...rod]) // Deep copy rods
    }]);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const lastState = history[history.length - 1];
    setNodes(lastState.nodes);
    setEdges(lastState.edges);
    setGeneratedNumbers(lastState.generatedNumbers);
    if (lastState.hanoiState) {
        setHanoiState(lastState.hanoiState);
    }
    setHistory(prev => prev.slice(0, -1));
    setValidationResult(null);
    setTraversalOrder(null);
    setAiFeedback(null);
    setIsSolvingHanoi(false);
  };

  const generateRandomNumbers = () => {
    saveHistory();
    const nums = Array.from({ length: 10 }, () => Math.floor(Math.random() * 99) + 1);
    setGeneratedNumbers(nums);
    setNodes([]);
    setEdges([]);
    setValidationResult(null);
    setTraversalOrder(null);
    setAiFeedback(null);
    // Reset Hanoi too if active
    resetHanoi(hanoiDiskCount);
  };

  const resetHanoi = (count: number) => {
      const newRodA = Array.from({length: count}, (_, i) => count - i); // [3, 2, 1] for count 3
      setHanoiState([newRodA, [], []]);
      setHanoiDiskCount(count);
      setIsSolvingHanoi(false);
  };

  useEffect(() => {
    const nums = Array.from({ length: 10 }, () => Math.floor(Math.random() * 99) + 1);
    setGeneratedNumbers(nums);
    resetHanoi(3);
  }, []);

  // Auto-switch to Hanoi reset when mode changes
  useEffect(() => {
      if (mode === DSAMode.TOWERS_OF_HANOI) {
          resetHanoi(hanoiDiskCount);
      } else {
          // Clean up Hanoi state when leaving
          setValidationResult(null);
      }
      setAiFeedback(null);
  }, [mode]);

  // --- Tree Layout & Placeholders ---
  const { nodeDepths } = useMemo(() => {
      const depths = new Map<string, number>();
      const adj = new Map<string, string[]>();
      const parentMap = new Map<string, string>();

      nodes.forEach(n => adj.set(n.id, []));
      edges.forEach(e => {
          const children = adj.get(e.source) || [];
          children.push(e.target);
          adj.set(e.source, children);
          parentMap.set(e.target, e.source);
      });

      const roots = nodes.filter(n => !parentMap.has(n.id));
      const queue: {id: string, depth: number}[] = [];
      roots.forEach(r => queue.push({ id: r.id, depth: 0 }));

      while(queue.length > 0) {
          const { id, depth } = queue.shift()!;
          depths.set(id, depth);
          const children = adj.get(id) || [];
          children.forEach(childId => queue.push({ id: childId, depth: depth + 1 }));
      }
      return { nodeDepths: depths };
  }, [nodes, edges]);

  const placeholders = useMemo(() => {
      if (mode === DSAMode.TOWERS_OF_HANOI) return [];
      
      // Center Calculation: Use current canvas width or fallback to window width logic if 0
      const safeWidth = canvasSize.width > 0 ? canvasSize.width : (window.innerWidth - 256); 
      const centerX = safeWidth / 2;

      if (nodes.length === 0) {
          return [{ id: 'root-placeholder', x: centerX, y: ROOT_Y, type: 'Root', parentId: null }];
      }

      const newPlaceholders: { id: string, x: number, y: number, type: 'L' | 'R', parentId: string }[] = [];
      
      nodes.forEach(node => {
          const depth = nodeDepths.get(node.id) || 0;
          const spread = Math.max(40, BASE_HORIZONTAL_SPACING / Math.pow(2, depth));
          
          const outgoingEdges = edges.filter(e => e.source === node.id);
          const children = outgoingEdges.map(e => nodes.find(n => n.id === e.target)).filter(n => !!n) as NodeData[];
          
          const hasLeft = children.some(c => c.x < node.x);
          const hasRight = children.some(c => c.x > node.x);

          if (!hasLeft) {
              newPlaceholders.push({
                  id: `ph-${node.id}-L`,
                  x: node.x - spread,
                  y: node.y + VERTICAL_SPACING,
                  type: 'L',
                  parentId: node.id
              });
          }
          if (!hasRight) {
              newPlaceholders.push({
                  id: `ph-${node.id}-R`,
                  x: node.x + spread,
                  y: node.y + VERTICAL_SPACING,
                  type: 'R',
                  parentId: node.id
              });
          }
      });

      return newPlaceholders;
  }, [nodes, edges, nodeDepths, mode, canvasSize]);


  // --- Drag & Drop Handlers ---

  const handleSidebarDragStart = (e: React.MouseEvent, num: number) => {
      e.preventDefault();
      setDraggedNumber(num);
      setDraggingNodeId(null);
      setMousePos({ x: e.clientX, y: e.clientY });
  };

  const handleCanvasNodeDragStart = (e: React.MouseEvent, id: string) => {
      e.preventDefault();
      e.stopPropagation();
      const node = nodes.find(n => n.id === id);
      if (node) {
          setDraggingNodeId(id);
          setDraggedNumber(node.value);
          setMousePos({ x: e.clientX, y: e.clientY });
      }
  };

  const handleHanoiDragStart = (e: React.MouseEvent, rodIndex: number, diskValue: number) => {
      e.preventDefault();
      e.stopPropagation();
      const rod = hanoiState[rodIndex];
      if (rod[rod.length - 1] === diskValue && !isSolvingHanoi) {
          setDraggedNumber(diskValue);
          setDraggingNodeId(`rod-${rodIndex}`); 
          setMousePos({ x: e.clientX, y: e.clientY });
      }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
      if (draggedNumber !== null) {
          setMousePos({ x: e.clientX, y: e.clientY });
          
          const sidebarWidth = 256;
          const overSidebar = e.clientX < sidebarWidth;
          setIsOverSidebar(overSidebar);

          if (!overSidebar && canvasRef.current) {
             const canvasRect = canvasRef.current.getBoundingClientRect();
             const relX = e.clientX - canvasRect.left;
             const relY = e.clientY - canvasRect.top;

             if (mode === DSAMode.TOWERS_OF_HANOI) {
                const width = canvasRect.width;
                let hoveredRod = null;
                if (relX < width * 0.33) hoveredRod = 'rod-0';
                else if (relX < width * 0.66) hoveredRod = 'rod-1';
                else hoveredRod = 'rod-2';
                
                setHoveredPlaceholderId(hoveredRod);

                // Repel / Invalid Move Check
                if (hoveredRod && draggingNodeId && draggedNumber !== null) {
                    const rodIdx = parseInt(hoveredRod.split('-')[1]);
                    const targetRod = hanoiState[rodIdx];
                    if (targetRod.length > 0) {
                        const topDisk = targetRod[targetRod.length - 1];
                        if (topDisk < draggedNumber) {
                             setIsRepelling(true);
                             return;
                        }
                    }
                }
                setIsRepelling(false);

             } else {
                  const hit = placeholders.find(ph => {
                      const dist = Math.sqrt(Math.pow(ph.x - relX, 2) + Math.pow(ph.y - relY, 2));
                      return dist < 30; 
                  });
                  setHoveredPlaceholderId(hit ? hit.id : null);
                  setIsRepelling(false);
             }
          }
      }
  };

  const handleMouseUp = () => {
      if (draggedNumber !== null) {
          // --- HANOI DROPPING ---
          if (mode === DSAMode.TOWERS_OF_HANOI && hoveredPlaceholderId && hoveredPlaceholderId.startsWith('rod-') && draggingNodeId?.startsWith('rod-')) {
              const sourceRodIndex = parseInt(draggingNodeId.split('-')[1]);
              const targetRodIndex = parseInt(hoveredPlaceholderId.split('-')[1]);

              if (sourceRodIndex !== targetRodIndex && !isRepelling) {
                  const targetRod = hanoiState[targetRodIndex];
                  const topDisk = targetRod.length > 0 ? targetRod[targetRod.length - 1] : Infinity;
                  
                  if (draggedNumber < topDisk) {
                      saveHistory();
                      setHanoiState(prev => {
                          const newState = prev.map(r => [...r]);
                          newState[sourceRodIndex].pop();
                          newState[targetRodIndex].push(draggedNumber);
                          return newState;
                      });
                      setValidationResult(null);
                  }
              }
          }
          // --- TREE DROPPING ---
          else if (mode !== DSAMode.TOWERS_OF_HANOI) {
            if (isOverSidebar && draggingNodeId) {
                saveHistory();
                performDelete(draggingNodeId);
            }
            else if (hoveredPlaceholderId) {
                saveHistory();
                if (draggingNodeId) performDelete(draggingNodeId); 
                
                setNodes(prevNodes => {
                    let currentNodes = [...prevNodes];
                    let currentEdges = [...edges];

                    // Logic to ensure we can move nodes by deleting old one and creating new one
                    // (Simplification: rely on performDelete happening above for ID/edge cleanup, here we just add)
                    // Need to ensure pool management logic is consistent if we did a 'move'.
                    // Since performDelete puts it back in pool, we must remove it again here.
                    
                    if (draggingNodeId) {
                         // The performDelete put it back in pool. Remove it again.
                         setGeneratedNumbers(prev => prev.filter(v => v !== draggedNumber));
                    } else {
                         // New from pool
                         setGeneratedNumbers(prev => {
                             const idx = prev.indexOf(draggedNumber);
                             if (idx > -1) {
                                 const newNums = [...prev];
                                 newNums.splice(idx, 1);
                                 return newNums;
                             }
                             return prev;
                         });
                    }

                    const placeholder = placeholders.find(p => p.id === hoveredPlaceholderId);
                    if (!placeholder) return prevNodes; 

                    const newNodeId = `${draggedNumber}-${Date.now()}`;
                    const newNode: NodeData = {
                        id: newNodeId,
                        value: draggedNumber,
                        x: placeholder.x,
                        y: placeholder.y
                    };
                    
                    if (placeholder.parentId) {
                        setEdges(prev => [...prev, {
                            id: `e-${placeholder.parentId}-${newNodeId}`,
                            source: placeholder.parentId,
                            target: newNodeId
                        }]);
                    }
                    return [...currentNodes, newNode];
                });
            }
          }
      }
      
      setDraggedNumber(null);
      setDraggingNodeId(null);
      setHoveredPlaceholderId(null);
      setIsOverSidebar(false);
      setIsRepelling(false);
  };

  const getDeleteState = (nodeId: string, currentNodes: NodeData[], currentEdges: EdgeData[]) => {
      const nodesToDelete = new Set<string>();
      const stack = [nodeId];
      while (stack.length > 0) {
          const curr = stack.pop()!;
          nodesToDelete.add(curr);
          currentEdges.filter(e => e.source === curr).forEach(e => stack.push(e.target));
      }
      const recoveredValues: number[] = [];
      nodesToDelete.forEach(id => {
          const n = currentNodes.find(node => node.id === id);
          if (n) recoveredValues.push(n.value);
      });
      const newNodes = currentNodes.filter(n => !nodesToDelete.has(n.id));
      const newEdges = currentEdges.filter(e => !nodesToDelete.has(e.source) && !nodesToDelete.has(e.target));
      return { newNodes, newEdges, recoveredValues };
  };

  const performDelete = (nodeId: string) => {
      setNodes(prevNodes => {
          const { newNodes, newEdges, recoveredValues } = getDeleteState(nodeId, prevNodes, edges);
          setEdges(newEdges);
          setGeneratedNumbers(prev => [...prev, ...recoveredValues]);
          return newNodes;
      });
      setValidationResult(null);
  };

  // --- Validation & AI ---
  const handleValidate = async () => {
      if (mode === DSAMode.TOWERS_OF_HANOI) {
           const complete = hanoiState[2].length === hanoiDiskCount;
           setValidationResult({
               isValid: complete,
               message: complete ? "Puzzle Solved! Great job!" : "Not solved yet. Move all disks to Rod C."
           });
           return;
      }

      if (nodes.length === 0) {
          setValidationResult({ isValid: true, message: "Tree is empty." });
          return;
      }
      
      let res: ValidationResult = { isValid: true, message: "Unknown Mode" };
      if (mode === DSAMode.BST || mode === DSAMode.AVL) {
          res = validateBST(nodes, edges);
      } else if (mode === DSAMode.MAX_HEAP || mode === DSAMode.MIN_HEAP) {
          res = validateHeap(nodes, edges, mode);
      }
      setValidationResult(res);
      setAiFeedback(null);
  };

  const handleAskAI = async () => {
      setLoadingAi(true);
      const feedback = await askGemini(mode, nodes, edges, undefined, validationResult?.isValid ? undefined : validationResult?.message, mode === DSAMode.TOWERS_OF_HANOI ? hanoiState : undefined);
      setAiFeedback(feedback);
      setLoadingAi(false);
  };

  const runTraversal = (type: 'inorder' | 'preorder' | 'postorder' | 'bfs') => {
      const sequence = getTraversal(type, nodes, edges);
      setTraversalOrder(sequence);
      setActiveTraversalIndex(-1);
      let idx = 0;
      const interval = setInterval(() => {
          setActiveTraversalIndex(idx);
          idx++;
          if (idx >= sequence.length) clearInterval(interval);
      }, 800);
  };

  const solveHanoiAnimation = () => {
      if (isSolvingHanoi) return;
      setIsSolvingHanoi(true);
      resetHanoi(hanoiDiskCount); 
      
      setTimeout(() => {
        const moves = getHanoiSolution(hanoiDiskCount, 0, 2, 1); 
        let moveIdx = 0;
        const interval = setInterval(() => {
            if (moveIdx >= moves.length) {
                clearInterval(interval);
                setIsSolvingHanoi(false);
                setValidationResult({ isValid: true, message: "Auto-solve complete!" });
                return;
            }
            const { from, to } = moves[moveIdx];
            setHanoiState(prev => {
                const next = prev.map(r => [...r]);
                const disk = next[from].pop();
                if (disk) next[to].push(disk);
                return next;
            });
            moveIdx++;
        }, 600);
      }, 500);
  };

  return (
    <div 
        className="flex flex-col h-screen bg-slate-50 font-sans text-slate-800 select-none"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
    >
      {/* Header */}
      <header className="h-16 bg-white border-b flex items-center justify-between px-6 shadow-sm z-20 relative">
        <div className="flex items-center gap-3">
            <div className="bg-primary/10 p-2 rounded-lg">
                <BrainCircuit className="text-primary w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-indigo-600">DSA Builder</h1>
        </div>
        
        <div className="flex items-center gap-3">
             <button 
                onClick={handleUndo} 
                disabled={history.length === 0 || isSolvingHanoi}
                className={`p-2 rounded-lg flex items-center gap-2 font-medium text-sm transition
                    ${history.length === 0 ? 'text-slate-300 cursor-not-allowed' : 'text-slate-600 hover:bg-slate-100 hover:text-primary'}
                `}
             >
                 <Undo2 size={18} /> Undo
             </button>
             
             <div className="h-6 w-px bg-slate-200 mx-1"></div>

             <select 
                value={mode} 
                onChange={(e) => { setMode(e.target.value as DSAMode); setValidationResult(null); }}
                className="bg-slate-100 border-none rounded-lg px-4 py-2 font-medium text-sm focus:ring-2 focus:ring-primary outline-none cursor-pointer hover:bg-slate-200 transition"
             >
                 {Object.values(DSAMode).map(m => <option key={m} value={m}>{m}</option>)}
             </select>
             
             {mode !== DSAMode.TOWERS_OF_HANOI && (
                 <button 
                    onClick={generateRandomNumbers} 
                    className="p-2 rounded-full hover:bg-slate-100 text-slate-600 transition tooltip" 
                    title="Reset & Generate New Numbers"
                 >
                     <RefreshCcw size={20} />
                 </button>
             )}
        </div>
      </header>

      <main className="flex flex-1 overflow-hidden relative">
        
        {/* Sidebar */}
        <aside 
            className={`w-64 border-r flex flex-col shadow-lg z-10 transition-colors duration-300 bg-white
                ${isOverSidebar && draggingNodeId && mode !== DSAMode.TOWERS_OF_HANOI ? 'bg-red-50 border-red-200' : ''}
            `}
        >
            {mode === DSAMode.TOWERS_OF_HANOI ? (
                <div className="p-4 space-y-6 flex flex-col h-full">
                    <div>
                        <h2 className="font-semibold text-slate-600 mb-2">Controls</h2>
                        <p className="text-xs text-slate-400 mb-4">Move all disks from Rod A to Rod C. Larger disks cannot go on top of smaller ones.</p>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Disk Count: {hanoiDiskCount}</label>
                        <input 
                            type="range" min="3" max="7" 
                            value={hanoiDiskCount} 
                            onChange={(e) => { 
                                saveHistory();
                                resetHanoi(parseInt(e.target.value)); 
                            }}
                            disabled={isSolvingHanoi}
                            className="w-full accent-primary cursor-pointer"
                        />
                    </div>
                    
                    <button 
                        onClick={handleValidate}
                        className="w-full py-3 bg-green-600 text-white rounded-lg font-bold shadow hover:bg-green-700 transition flex items-center justify-center gap-2"
                    >
                        <CheckCircle size={18} /> Validate Solution
                    </button>

                    <div className="mt-auto flex gap-2 pb-4">
                        <button 
                            onClick={() => resetHanoi(hanoiDiskCount)}
                            disabled={isSolvingHanoi}
                            className="flex-1 py-2 border rounded-lg hover:bg-slate-50 text-slate-600 text-sm font-medium transition"
                        >
                            Reset
                        </button>
                        <button 
                            onClick={solveHanoiAnimation}
                            disabled={isSolvingHanoi}
                            className="flex-1 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm font-medium transition flex items-center justify-center gap-2"
                        >
                           {isSolvingHanoi ? 'Solving...' : <><Play size={14}/> Auto Solve</>}
                        </button>
                    </div>
                </div>
            ) : (
                <>
                    <div className="p-4 border-b">
                        <h2 className={`font-semibold text-sm uppercase tracking-wider mb-1 flex items-center gap-2
                            ${isOverSidebar && draggingNodeId ? 'text-red-500' : 'text-slate-500'}
                        `}>
                            {isOverSidebar && draggingNodeId ? (
                                <> <Trash2 size={16}/> Drop to Remove </>
                            ) : "Number Pool"}
                        </h2>
                        <p className="text-xs text-slate-400">
                            {isOverSidebar && draggingNodeId ? "Release to return to pool" : "Drag numbers to placeholders."}
                        </p>
                    </div>
                    
                    <div className="p-4 flex flex-wrap gap-3 overflow-y-auto content-start flex-1">
                        {generatedNumbers.map((num, idx) => (
                            <div 
                                key={`${num}-${idx}`} 
                                onMouseDown={(e) => handleSidebarDragStart(e, num)}
                                className="w-10 h-10 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center font-bold text-slate-700 cursor-grab hover:bg-blue-50 hover:border-blue-400 hover:scale-110 transition shadow-sm active:cursor-grabbing"
                            >
                                {num}
                            </div>
                        ))}
                        {generatedNumbers.length === 0 && (
                            <p className="text-sm text-slate-400 w-full text-center mt-10 italic">Pool empty</p>
                        )}
                    </div>
                    
                    <div className="p-4 border-t bg-slate-50 space-y-3">
                        <button 
                            onClick={handleValidate}
                            className="w-full py-2.5 px-4 bg-primary text-white rounded-lg font-semibold shadow-md hover:bg-blue-700 transition flex items-center justify-center gap-2 active:scale-95"
                        >
                            <CheckCircle size={18} /> Validate Tree
                        </button>
                        
                        <div className="grid grid-cols-2 gap-2">
                            {['InOrder', 'PreOrder', 'PostOrder', 'BFS'].map(t => (
                                <button 
                                    key={t}
                                    onClick={() => runTraversal(t.toLowerCase() as any)} 
                                    className="py-1.5 px-2 text-xs font-medium bg-white border border-slate-200 rounded hover:bg-slate-100 hover:border-slate-300 transition text-slate-600"
                                >
                                    {t}
                                </button>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </aside>

        {/* Main Canvas */}
        <div className="flex-1 relative bg-slate-50 overflow-hidden cursor-default">
             <div ref={canvasRef} className="w-full h-full relative">
                
                {mode === DSAMode.TOWERS_OF_HANOI ? (
                    // --- Towers of Hanoi View ---
                    <div className="absolute inset-0 flex items-end justify-center pb-20 px-10">
                         {/* Base */}
                         <div className="absolute bottom-20 w-3/4 h-4 bg-slate-300 rounded shadow-sm"></div>
                         
                         {[0, 1, 2].map(rodIdx => {
                             const isInvalidTarget = hoveredPlaceholderId === `rod-${rodIdx}` && isRepelling;
                             const currentRod = hanoiState[rodIdx];
                             const topDiskValue = currentRod.length > 0 ? currentRod[currentRod.length - 1] : -1;
                             
                             return (
                                <div key={`rod-${rodIdx}`} className="flex-1 relative h-72 flex flex-col-reverse items-center group">
                                    {/* Rod Pole - Absolute to remove from flex flow */}
                                    <div className={`absolute bottom-0 w-4 h-full bg-slate-400 rounded-t-lg z-10 transition-colors left-1/2 -translate-x-1/2 ${isInvalidTarget ? 'bg-red-400 animate-shake' : ''}`}></div>
                                    
                                    {/* Hitbox */}
                                    <div className={`absolute inset-0 -top-20 z-0 rounded-xl transition-all
                                        ${hoveredPlaceholderId === `rod-${rodIdx}` ? 'bg-indigo-50/50 border-2 border-dashed border-indigo-300' : ''}
                                        ${isInvalidTarget ? 'bg-red-50/50 border-red-300' : ''}
                                    `}>
                                        {isInvalidTarget && (
                                            <div className="absolute top-4 left-1/2 -translate-x-1/2 text-red-500 font-bold text-xs bg-white px-2 py-1 rounded shadow animate-bounce">
                                                Invalid Move
                                            </div>
                                        )}
                                    </div>

                                    {/* Disks - Mapped directly without reverse since flex-col-reverse handles the bottom-up stacking */}
                                    {currentRod.map((diskSize, idx) => {
                                        const isTop = diskSize === topDiskValue;
                                        const widthPct = 30 + (diskSize / hanoiDiskCount) * 60; 
                                        const isBeingDragged = draggingNodeId === `rod-${rodIdx}` && draggedNumber === diskSize;

                                        if (isBeingDragged) return null;

                                        return (
                                            <div 
                                                key={diskSize}
                                                onMouseDown={(e) => isTop && handleHanoiDragStart(e, rodIdx, diskSize)}
                                                className={`h-8 rounded-lg mb-1 z-20 shadow-md border border-white/20 flex items-center justify-center text-white font-bold text-xs select-none transition-transform
                                                    ${isTop && !isSolvingHanoi ? 'cursor-grab hover:scale-105 active:cursor-grabbing' : ''}
                                                `}
                                                style={{ 
                                                    width: `${widthPct}%`,
                                                    backgroundColor: `hsl(${200 + diskSize * 30}, 70%, 50%)`,
                                                    cursor: isTop && !isSolvingHanoi ? 'grab' : 'default'
                                                }}
                                            >
                                                {diskSize}
                                            </div>
                                        );
                                    })}
                                </div>
                             );
                         })}
                    </div>
                ) : (
                    // --- Tree View ---
                    <>
                         {/* Edges */}
                         <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
                            {edges.map(edge => {
                                const src = nodes.find(n => n.id === edge.source);
                                const tgt = nodes.find(n => n.id === edge.target);
                                if (!src || !tgt) return null;
                                return (
                                    <line 
                                        key={edge.id}
                                        x1={src.x} y1={src.y}
                                        x2={tgt.x} y2={tgt.y}
                                        stroke="#cbd5e1"
                                        strokeWidth="2"
                                    />
                                );
                            })}
                         </svg>

                         {/* Placeholders */}
                         {placeholders.map(ph => (
                            <NodeComponent
                                key={ph.id}
                                id={ph.id}
                                x={ph.x}
                                y={ph.y}
                                isPlaceholder
                                placeholderType={ph.type as any}
                                isHovered={hoveredPlaceholderId === ph.id}
                            />
                         ))}

                         {/* Nodes */}
                         {nodes.map(node => {
                             const isHighlighted = activeTraversalIndex !== -1 && 
                                traversalOrder?.[activeTraversalIndex] === node.value;
                             const isError = validationResult?.nodeId === node.id;
                             const isBeingDragged = draggingNodeId === node.id;

                             if (isBeingDragged) return null; // Hide original when dragging

                             return (
                                <NodeComponent
                                    key={node.id}
                                    id={node.id}
                                    value={node.value}
                                    x={node.x}
                                    y={node.y}
                                    highlight={isHighlighted}
                                    isError={isError}
                                    onMouseDown={handleCanvasNodeDragStart}
                                />
                             );
                         })}
                    </>
                )}

                {/* Drag Preview */}
                {draggedNumber !== null && (
                    <div 
                        className={`fixed pointer-events-none z-50 w-12 h-12 rounded-full shadow-xl flex items-center justify-center font-bold text-lg
                            ${mode === DSAMode.TOWERS_OF_HANOI ? 'rounded-lg h-8 text-white text-xs w-24' : 'bg-white border-2 border-primary text-primary'}
                        `}
                        style={{ 
                            left: mousePos.x, 
                            top: mousePos.y,
                            transform: 'translate(-50%, -50%)',
                            backgroundColor: mode === DSAMode.TOWERS_OF_HANOI ? `hsl(${200 + draggedNumber * 30}, 70%, 50%)` : undefined
                        }}
                    >
                        {draggedNumber}
                    </div>
                )}
             </div>
        </div>

        {/* Notification Popup (Toast) */}
        {validationResult && (
             <div className="absolute top-6 right-6 z-50 animate-[slideIn_0.3s_ease-out]">
                 <div className={`flex items-start gap-3 p-4 rounded-xl shadow-2xl border w-80 backdrop-blur-sm
                    ${validationResult.isValid 
                        ? 'bg-white/90 border-green-200 text-slate-800' 
                        : 'bg-red-50/95 border-red-200 text-red-900'}
                 `}>
                    {validationResult.isValid ? <CheckCircle className="text-green-500 shrink-0" /> : <AlertTriangle className="text-red-500 shrink-0" />}
                    <div>
                        <h3 className={`font-bold text-sm ${validationResult.isValid ? 'text-green-700' : 'text-red-700'}`}>
                            {validationResult.isValid ? 'Structure Valid' : 'Validation Error'}
                        </h3>
                        <p className="text-xs mt-1 leading-relaxed opacity-90">{validationResult.message}</p>
                    </div>
                    <button onClick={() => setValidationResult(null)} className="ml-auto text-slate-400 hover:text-slate-600">
                        <X size={16} />
                    </button>
                 </div>
             </div>
        )}

        {/* AI Feedback Panel */}
        {aiFeedback && (
             <div className="absolute bottom-6 right-6 max-w-sm w-full bg-white rounded-xl shadow-2xl border border-indigo-100 z-40 overflow-hidden animate-[fadeIn_0.3s_ease-out]">
                 <div className="bg-indigo-50 px-4 py-3 border-b border-indigo-100 flex justify-between items-center">
                     <div className="flex items-center gap-2 text-indigo-700 font-bold text-sm">
                         <BrainCircuit size={18} /> AI Assistant
                     </div>
                     <button onClick={() => setAiFeedback(null)} className="text-indigo-400 hover:text-indigo-600"><X size={16}/></button>
                 </div>
                 <div className="p-4 text-sm text-slate-600 leading-relaxed max-h-60 overflow-y-auto">
                     {aiFeedback}
                 </div>
             </div>
        )}

        {/* Ask AI Button (Float) */}
        {!aiFeedback && validationResult && !validationResult.isValid && (
            <button 
                onClick={handleAskAI}
                disabled={loadingAi}
                className="absolute bottom-6 right-6 z-40 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-full shadow-lg flex items-center gap-2 font-medium text-sm transition hover:scale-105"
            >
               {loadingAi ? 'Thinking...' : <><HelpCircle size={16}/> Ask AI to fix this</>}
            </button>
        )}

      </main>
    </div>
  );
};

export default App;