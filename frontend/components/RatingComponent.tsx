import React from 'react';
import { Star } from 'lucide-react';

export default function RatingComponent({ rating, count }: { rating: number; count?: number }) {
  const rounded = Math.round(rating || 5);

  return (
    <div className="flex items-center gap-1">
      <div className="flex text-amber-400">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-3.5 h-3.5 ${
              star <= rounded ? 'fill-amber-400' : 'text-gray-700'
            }`}
          />
        ))}
      </div>
      {count !== undefined && (
        <span className="text-[10px] text-gray-500 font-medium font-mono">({count})</span>
      )}
    </div>
  );
}
