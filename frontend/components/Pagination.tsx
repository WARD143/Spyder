import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  onNext: () => void;
  onPrev: () => void;
  hasNext: boolean;
  hasPrev: boolean;
}

export default function Pagination({ onNext, onPrev, hasNext, hasPrev }: PaginationProps) {
  return (
    <div className="flex justify-center items-center gap-4 mt-8">
      <button
        onClick={onPrev}
        disabled={!hasPrev}
        className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
          hasPrev
            ? 'bg-gray-900/80 border-gray-800 text-white hover:bg-gray-800'
            : 'bg-gray-950/20 border-gray-900/50 text-gray-600 cursor-not-allowed'
        }`}
      >
        <ChevronLeft className="w-4 h-4" />
        Previous
      </button>

      <button
        onClick={onNext}
        disabled={!hasNext}
        className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
          hasNext
            ? 'bg-gray-900/80 border-gray-800 text-white hover:bg-gray-800'
            : 'bg-gray-950/20 border-gray-900/50 text-gray-600 cursor-not-allowed'
        }`}
      >
        Next
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );
}
