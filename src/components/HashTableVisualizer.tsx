import { useState } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Plus, Search, Trash2, RotateCcw } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface HashEntry {
  key: string;
  value: string;
}

export function HashTableVisualizer() {
  const tableSize = 10;
  const [hashTable, setHashTable] = useState<(HashEntry[] | null)[]>(Array(tableSize).fill(null));
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const [searchKey, setSearchKey] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState<number | null>(null);

  const hashFunction = (key: string): number => {
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      hash = (hash + key.charCodeAt(i) * (i + 1)) % tableSize;
    }
    return hash;
  };

  const insert = () => {
    if (!key || !value) {
      toast.error('Please enter both key and value');
      return;
    }

    const index = hashFunction(key);
    const newTable = [...hashTable];

    if (newTable[index] === null) {
      newTable[index] = [];
    }

    const bucket = newTable[index]!;
    const existingIndex = bucket.findIndex(entry => entry.key === key);

    if (existingIndex !== -1) {
      bucket[existingIndex].value = value;
      toast.info(`Updated key "${key}" at index ${index}`);
    } else {
      bucket.push({ key, value });
      toast.success(`Inserted key "${key}" at index ${index}`);
    }

    setHashTable(newTable);
    setHighlightedIndex(index);
    setTimeout(() => setHighlightedIndex(null), 1000);
    setKey('');
    setValue('');
  };

  const search = () => {
    if (!searchKey) {
      toast.error('Please enter a key to search');
      return;
    }

    const index = hashFunction(searchKey);
    setHighlightedIndex(index);

    const bucket = hashTable[index];
    if (bucket) {
      const entry = bucket.find(e => e.key === searchKey);
      if (entry) {
        toast.success(`Found: ${searchKey} = ${entry.value} at index ${index}`);
      } else {
        toast.error(`Key "${searchKey}" not found (collision bucket at index ${index})`);
      }
    } else {
      toast.error(`Key "${searchKey}" not found (empty at index ${index})`);
    }

    setTimeout(() => setHighlightedIndex(null), 2000);
  };

  const deleteKey = () => {
    if (!searchKey) {
      toast.error('Please enter a key to delete');
      return;
    }

    const index = hashFunction(searchKey);
    const bucket = hashTable[index];

    if (bucket) {
      const newBucket = bucket.filter(e => e.key !== searchKey);
      const newTable = [...hashTable];
      newTable[index] = newBucket.length > 0 ? newBucket : null;
      setHashTable(newTable);
      toast.success(`Deleted key "${searchKey}"`);
      setHighlightedIndex(index);
      setTimeout(() => setHighlightedIndex(null), 1000);
    } else {
      toast.error(`Key "${searchKey}" not found`);
    }
  };

  const reset = () => {
    setHashTable(Array(tableSize).fill(null));
    setKey('');
    setValue('');
    setSearchKey('');
    setHighlightedIndex(null);
  };

  return (
    <div className="space-y-6">
      {/* Hash Function Info */}
      <div className="p-4 bg-purple-500/20 rounded-lg border border-purple-500/30">
        <h3 className="text-white mb-1">Hash Function</h3>
        <code className="text-purple-200 text-sm">
          hash(key) = Σ(charCode(i) × (i + 1)) % {tableSize}
        </code>
      </div>

      {/* Insert Controls */}
      <div>
        <label className="block text-white mb-2">Insert Key-Value Pair:</label>
        <div className="flex gap-2">
          <Input
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Key (e.g., 'apple')"
            className="bg-white/10 text-white border-white/20"
          />
          <Input
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Value (e.g., 'red fruit')"
            className="bg-white/10 text-white border-white/20"
          />
          <Button onClick={insert} className="flex items-center gap-2">
            <Plus className="w-4 h-4" />
            Insert
          </Button>
        </div>
      </div>

      {/* Search/Delete Controls */}
      <div>
        <label className="block text-white mb-2">Search or Delete:</label>
        <div className="flex gap-2">
          <Input
            value={searchKey}
            onChange={(e) => setSearchKey(e.target.value)}
            placeholder="Key to search/delete"
            className="flex-1 bg-white/10 text-white border-white/20"
          />
          <Button onClick={search} variant="secondary" className="flex items-center gap-2">
            <Search className="w-4 h-4" />
            Search
          </Button>
          <Button onClick={deleteKey} variant="destructive" className="flex items-center gap-2">
            <Trash2 className="w-4 h-4" />
            Delete
          </Button>
          <Button onClick={reset} variant="outline" className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4" />
            Reset
          </Button>
        </div>
      </div>

      {/* Hash Table Visualization */}
      <div className="bg-white/5 rounded-lg border border-white/10 p-6">
        <h3 className="text-white mb-4">Hash Table (with Chaining for Collisions)</h3>
        <div className="space-y-2">
          {hashTable.map((bucket, index) => (
            <div
              key={index}
              className={`flex items-start gap-3 p-3 rounded-md border transition-all duration-300 ${
                highlightedIndex === index
                  ? 'bg-purple-500/30 border-purple-500'
                  : 'bg-white/5 border-white/10'
              }`}
            >
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-slate-700 text-white shrink-0">
                {index}
              </div>
              <div className="flex-1">
                {bucket && bucket.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {bucket.map((entry, entryIdx) => (
                      <div
                        key={entryIdx}
                        className="flex items-center gap-2 bg-purple-600/40 px-3 py-1.5 rounded border border-purple-400/30"
                      >
                        <span className="text-white">
                          {entry.key}
                        </span>
                        <span className="text-white/50">:</span>
                        <span className="text-purple-200">
                          {entry.value}
                        </span>
                      </div>
                    ))}
                    {bucket.length > 1 && (
                      <Badge variant="destructive" className="ml-2">
                        Collision ({bucket.length})
                      </Badge>
                    )}
                  </div>
                ) : (
                  <span className="text-white/40 italic">Empty</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white/5 rounded-lg border border-white/10 text-center">
          <div className="text-white/60 text-sm">Total Slots</div>
          <div className="text-white text-2xl">{tableSize}</div>
        </div>
        <div className="p-4 bg-white/5 rounded-lg border border-white/10 text-center">
          <div className="text-white/60 text-sm">Used Slots</div>
          <div className="text-white text-2xl">
            {hashTable.filter(b => b !== null).length}
          </div>
        </div>
        <div className="p-4 bg-white/5 rounded-lg border border-white/10 text-center">
          <div className="text-white/60 text-sm">Total Entries</div>
          <div className="text-white text-2xl">
            {hashTable.reduce((sum, bucket) => sum + (bucket?.length || 0), 0)}
          </div>
        </div>
        <div className="p-4 bg-white/5 rounded-lg border border-white/10 text-center">
          <div className="text-white/60 text-sm">Collisions</div>
          <div className="text-white text-2xl">
            {hashTable.filter(b => b && b.length > 1).length}
          </div>
        </div>
      </div>
    </div>
  );
}
