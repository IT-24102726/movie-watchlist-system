import { useState } from 'react';
import { Star } from 'lucide-react';
import { RATING_MAX, RATING_MIN } from '../../constants/movieFields';
import { formatRating } from '../../utils/formatters';

const SIZE_CLASSES = {
  sm: { icon: 'h-3.5 w-3.5', text: 'text-xs', button: 'h-7 w-7' },
  md: { icon: 'h-4 w-4', text: 'text-sm', button: 'h-8 w-8' },
  lg: { icon: 'h-5 w-5', text: 'text-base', button: 'h-9 w-9' },
};

/**
 * Displays a 1-10 rating in display mode or provides a hover/click 1-10 star picker in interactive mode.
 */
export default function RatingStars({
  value = null,
  onChange,
  interactive = false,
  showAllStars = false,
  size = 'sm',
  disabled = false,
  className = '',
}) {
  const [hoveredScore, setHoveredScore] = useState(null);
  const sizeStyles = SIZE_CLASSES[size] || SIZE_CLASSES.sm;

  const numericValue =
    value === null || value === '' || value === undefined
      ? null
      : Number(value);
  const hasRating =
    numericValue !== null &&
    Number.isFinite(numericValue) &&
    numericValue >= RATING_MIN &&
    numericValue <= RATING_MAX;

  if (!interactive) {
    if (showAllStars) {
      const filledOutOfFive = hasRating ? numericValue / 2 : 0;
      return (
        <div
          className={`inline-flex items-center gap-2 ${className}`}
          aria-label={hasRating ? `Rated ${numericValue} out of 10` : 'Unrated'}
        >
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((starIndex) => {
              const isFull = filledOutOfFive >= starIndex;
              const isHalf =
                !isFull && filledOutOfFive >= starIndex - 0.5;
              return (
                <span key={starIndex} className="relative inline-flex">
                  <Star
                    className={`${sizeStyles.icon} text-slate-500/60`}
                    aria-hidden="true"
                  />
                  {(isFull || isHalf) && (
                    <span
                      className="absolute inset-0 overflow-hidden"
                      style={{ width: isFull ? '100%' : '50%' }}
                    >
                      <Star
                        className={`${sizeStyles.icon} fill-rating text-rating`}
                        aria-hidden="true"
                      />
                    </span>
                  )}
                </span>
              );
            })}
          </div>
          <span
            className={`font-semibold ${sizeStyles.text} ${
              hasRating ? 'text-rating' : 'text-slate-400'
            }`}
          >
            {formatRating(numericValue)}
          </span>
        </div>
      );
    }

    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold ${sizeStyles.text} ${
          hasRating ? 'text-rating' : 'text-slate-400'
        } ${className}`}
        aria-label={hasRating ? `Rated ${numericValue} out of 10` : 'Unrated'}
      >
        <Star
          className={`${sizeStyles.icon} ${
            hasRating ? 'fill-rating text-rating' : 'text-slate-400'
          }`}
          aria-hidden="true"
        />
        <span>{formatRating(numericValue)}</span>
      </span>
    );
  }

  const displayScore = hoveredScore ?? (hasRating ? numericValue : 0);

  return (
    <div
      className={`flex flex-wrap items-center gap-1.5 ${className}`}
      onMouseLeave={() => setHoveredScore(null)}
      role="group"
      aria-label="Select rating from 1 to 10"
    >
      {Array.from({ length: RATING_MAX }, (_, idx) => idx + 1).map((score) => {
        const isHighlighted = score <= displayScore;
        const isSelected = hasRating && score === numericValue;

        return (
          <button
            key={score}
            type="button"
            disabled={disabled}
            onMouseEnter={() => setHoveredScore(score)}
            onFocus={() => setHoveredScore(score)}
            onBlur={() => setHoveredScore(null)}
            onClick={() => onChange?.(isSelected ? null : score)}
            aria-label={`Rate ${score} out of ${RATING_MAX}`}
            aria-pressed={isSelected}
            className={`group relative flex items-center justify-center rounded-lg border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] disabled:cursor-not-allowed disabled:opacity-50 ${sizeStyles.button} ${
              isHighlighted
                ? 'border-rating/40 bg-rating/15 text-rating'
                : 'border-white/10 bg-canvas text-slate-400 hover:border-white/25 hover:text-main'
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 transition-transform duration-150 group-hover:scale-110 ${
                isHighlighted ? 'fill-rating text-rating' : 'text-slate-400'
              }`}
              aria-hidden="true"
            />
            <span className="sr-only">{score}</span>
          </button>
        );
      })}

      <span className="ml-auto inline-flex items-center gap-1 pl-2 text-xs font-semibold">
        <span className={displayScore > 0 ? 'text-rating' : 'text-slate-400'}>
          {displayScore > 0 ? `${displayScore}/10` : 'Unrated'}
        </span>
      </span>
    </div>
  );
}
