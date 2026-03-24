import React, { useState } from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  onRate?: (rating: number) => void;
  size?: number;
  interactive?: boolean;
  showValue?: boolean;
  className?: string;
}

export default function StarRating({
  rating,
  onRate,
  size = 16,
  interactive = false,
  showValue = false,
  className = '',
}: StarRatingProps) {
  const [hoverRating, setHoverRating] = useState(0);

  const displayRating = hoverRating || rating;

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            disabled={!interactive}
            onClick={() => onRate?.(n)}
            onMouseEnter={() => interactive && setHoverRating(n)}
            onMouseLeave={() => interactive && setHoverRating(0)}
            className={`${interactive ? 'cursor-pointer hover:scale-110 transition-transform' : 'cursor-default'} focus:outline-none`}
          >
            <Star
              size={size}
              className={`transition-colors ${
                n <= displayRating
                  ? 'text-[#C9A961] fill-[#C9A961]'
                  : 'text-[#3E2723]'
              }`}
            />
          </button>
        ))}
      </div>
      {showValue && rating > 0 && (
        <span className="text-[#8B7355] font-serif text-sm ml-1">
          {rating.toFixed(1)}
        </span>
      )}
    </div>
  );
}
