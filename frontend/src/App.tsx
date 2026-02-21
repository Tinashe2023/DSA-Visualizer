import { useState } from 'react';
import { TreeBuilder } from './components/TreeBuilder';
import { GraphVisualizer } from './components/GraphVisualizer';
import { HashTableVisualizer } from './components/HashTableVisualizer';
import { QuantumEntanglementVisualizer } from './components/QuantumEntanglementVisualizer';
import { Button } from './components/ui/button';
import { Toaster } from './components/ui/sonner';
import { TreePine, Network, Hash, Atom } from 'lucide-react';

type Mode = 'tree' | 'graph' | 'hash' | 'quantum';

export default function App() {
  const [mode, setMode] = useState<Mode>('tree');

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <Toaster />
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-white mb-2">DSA Visualizer</h1>
          <p className="text-purple-200">
            Interactive Data Structures & Algorithms Learning Platform
          </p>
        </div>

        {/* Mode Selection */}
        <div className="flex justify-center gap-4 mb-8">
          <Button
            onClick={() => setMode('tree')}
            variant={mode === 'tree' ? 'default' : 'outline'}
            className="flex items-center gap-2"
          >
            <TreePine className="w-5 h-5" />
            Trees
          </Button>
          <Button
            onClick={() => setMode('graph')}
            variant={mode === 'graph' ? 'default' : 'outline'}
            className="flex items-center gap-2"
          >
            <Network className="w-5 h-5" />
            Graphs
          </Button>
          <Button
            onClick={() => setMode('hash')}
            variant={mode === 'hash' ? 'default' : 'outline'}
            className="flex items-center gap-2"
          >
            <Hash className="w-5 h-5" />
            Hash Table
          </Button>
          <Button
            onClick={() => setMode('quantum')}
            variant={mode === 'quantum' ? 'default' : 'outline'}
            className="flex items-center gap-2"
          >
            <Atom className="w-5 h-5" />
            Quantum
          </Button>
        </div>

        {/* Content */}
        <div className="bg-white/10 backdrop-blur-lg rounded-xl p-6 shadow-2xl border border-white/20">
          {mode === 'tree' && <TreeBuilder />}
          {mode === 'graph' && <GraphVisualizer />}
          {mode === 'hash' && <HashTableVisualizer />}
          {mode === 'quantum' && <QuantumEntanglementVisualizer />}
        </div>
      </div>
    </div>
  );
}
