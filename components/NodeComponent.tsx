import React from 'react';

interface NodeProps {
  id: string;
  value?: number; // Optional for placeholders
  x: number;
  y: number;
  isPlaceholder?: boolean;
  placeholderType?: 'L' | 'R' | 'Root';
  isError?: boolean;
  highlight?: boolean;
  isHovered?: boolean; // For drop target feedback
  isDragging?: boolean; // New prop to hide original when dragging
  onMouseDown?: (e: React.MouseEvent, id: string) => void;
  onContextMenu?: (e: React.MouseEvent, id: string) => void;
}

export const NodeComponent: React.FC<NodeProps> = ({ 
  id, value, x, y, 
  isPlaceholder, placeholderType, 
  isError, highlight, isHovered, isDragging,
  onMouseDown, onContextMenu 
}) => {
  if (isPlaceholder) {
    return (
      <div
        className={`absolute flex items-center justify-center w-12 h-12 rounded-full border-2 border-dashed transition-all z-0 select-none
          ${isHovered ? 'border-blue-500 bg-blue-50 scale-110 shadow-[0_0_15px_rgba(59,130,246,0.5)]' : 'border-slate-300 bg-slate-50/50 text-slate-400'}
        `}
        style={{ 
          left: x - 24, 
          top: y - 24,
        }}
      >
        <span className="text-[10px] font-bold uppercase tracking-wide opacity-70">{placeholderType === 'Root' ? 'Root' : placeholderType}</span>
      </div>
    );
  }

  return (
    <div
      className={`absolute flex items-center justify-center w-12 h-12 rounded-full border-2 shadow-md cursor-grab active:cursor-grabbing transition-all z-10 select-none
        ${isError ? 'border-red-500 bg-red-50 animate-pulse-fast text-red-700' : 'border-slate-600 bg-white'}
        ${highlight ? 'bg-yellow-300 scale-125 border-yellow-600 shadow-lg z-20' : ''}
        ${isDragging ? 'opacity-20 grayscale' : 'opacity-100'}
      `}
      style={{ 
        left: x - 24,
        top: y - 24,
        touchAction: 'none' 
      }}
      onMouseDown={(e) => onMouseDown && onMouseDown(e, id)}
      onContextMenu={(e) => onContextMenu && onContextMenu(e, id)}
    >
      <span className="font-bold text-slate-800 text-lg">{value}</span>
    </div>
  );
};