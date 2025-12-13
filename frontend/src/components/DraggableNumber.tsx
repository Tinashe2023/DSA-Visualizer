interface DraggableNumberProps {
  number: number;
  onDragStart: (number: number) => void;
  onDragEnd: () => void;
}

export function DraggableNumber({ number, onDragStart, onDragEnd }: DraggableNumberProps) {
  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('number', number.toString());
        onDragStart(number);
      }}
      onDragEnd={onDragEnd}
      className="min-w-[60px] px-6 py-3 bg-gradient-to-br from-purple-600 to-pink-600 text-white rounded-lg cursor-grab active:cursor-grabbing hover:scale-110 transition-all duration-200 text-center shadow-lg hover:shadow-xl"
    >
      <span className="text-lg font-bold">{number}</span>
    </div>
  );
}
