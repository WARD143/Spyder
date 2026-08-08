import React from 'react';
import { Tag } from 'lucide-react';

interface CategoryCardProps {
  name: string;
  active?: boolean;
  onClick?: () => void;
  count?: number;
}

export default function CategoryCard({ name, active, onClick, count }: CategoryCardProps) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between p-3.5 rounded-xl border transition-all text-left cursor-pointer active:scale-[0.99] ${
        active
          ? 'bg-cyan-500/10 border-cyan-400 text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.05)]'
          : 'bg-gray-900/40 border-gray-800/80 text-gray-400 hover:border-gray-700 hover:text-white'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <Tag className={`w-4 h-4 ${active ? 'text-cyan-400' : 'text-gray-500'}`} />
        <span className="text-sm font-semibold">{name}</span>
      </div>
      {count !== undefined && (
        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md ${
          active ? 'bg-cyan-400/20 text-cyan-300' : 'bg-gray-800 text-gray-500'
        }`}>
          {count}
        </span>
      )}
    </button>
  );
}
