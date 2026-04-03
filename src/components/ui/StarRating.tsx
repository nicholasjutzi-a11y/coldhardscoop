"use client";

import { Star } from "lucide-react";

interface StarRatingProps {
  rating: number;       // e.g. 3.7
  maxStars?: number;    // defaults to 5
  size?: number;        // icon size in px, defaults to 16
}

// Displays a row of filled/partially-filled/empty stars.
// Works for any numeric rating — handles decimals.
export function StarRating({ rating, maxStars = 5, size = 16 }: StarRatingProps) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of ${maxStars} stars`}>
      {Array.from({ length: maxStars }, (_, i) => {
        const fill = Math.min(Math.max(rating - i, 0), 1); // 0, fractional, or 1

        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            {/* Empty star (background) */}
            <Star
              size={size}
              className="text-gray-200 absolute inset-0"
              fill="currentColor"
              strokeWidth={0}
            />
            {/* Filled star (clipped to fill fraction) */}
            <span
              className="absolute inset-0 overflow-hidden"
              style={{ width: `${fill * 100}%` }}
            >
              <Star
                size={size}
                className="text-amber-400"
                fill="currentColor"
                strokeWidth={0}
              />
            </span>
          </span>
        );
      })}
    </span>
  );
}
