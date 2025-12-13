import { Button } from './ui/button';

interface ArrayInputProps {
  numbers: number[];
  selectedNumber: number | null;
  onSelect: (num: number) => void;
}

export function ArrayInput({ numbers, selectedNumber, onSelect }: ArrayInputProps) {
  return (
    <div>
      <label className="block text-white mb-2">Available Numbers (Click to Select):</label>
      <div className="bg-white/5 rounded-lg border border-white/10 p-4">
        <div className="flex flex-wrap gap-2">
          {numbers.map((num, idx) => (
            <Button
              key={`${num}-${idx}`}
              onClick={() => onSelect(num)}
              variant={selectedNumber === num ? 'default' : 'secondary'}
              size="lg"
              className="min-w-[60px] transition-all duration-200 hover:scale-110"
            >
              {num}
            </Button>
          ))}
        </div>
        {numbers.length === 0 && (
          <p className="text-white/50 text-center py-4">No numbers available. Reset to start over!</p>
        )}
      </div>
    </div>
  );
}
