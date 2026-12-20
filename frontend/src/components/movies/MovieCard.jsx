import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Film, Heart, Star } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { RATING_MAX, RATING_MIN } from '../../constants/movieFields';
import { safeText } from '../../utils/formatters';

/**
 * Poster-first movie card with graceful fallback, favorite toggle, rating overlay,
 * and navigation to /movies/:id.
 */
export default function MovieCard({ movie, onToggleFavorite, footerExtra = null }) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [movie?.posterUrl]);

  if (!movie) {
    return null;
  }

  const numericRating =
    movie.rating === null || movie.rating === '' || movie.rating === undefined
      ? null
      : Number(movie.rating);
  const hasRating =
    numericRating !== null &&
    Number.isFinite(numericRating) &&
    numericRating >= RATING_MIN &&
    numericRating <= RATING_MAX;

  const showPoster = Boolean(movie.posterUrl?.trim()) && !imageFailed;
  const movieTitle = safeText(movie.title, 'Untitled Movie');
  const movieGenre = safeText(movie.genre, 'Genre N/A');

  function handleFavoriteClick(event) {
    event.preventDefault();
    event.stopPropagation();
    if (onToggleFavorite) {
      onToggleFavorite(movie);
    }
  }

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-xl border border-white/10 bg-surface transition-all duration-200 hover:-translate-y-1 hover:border-white/20 hover:shadow-xl">
      {/* Top-left rating badge overlay */}
      {hasRating && (
        <div
          className="pointer-events-none absolute left-2.5 top-2.5 z-10 inline-flex items-center gap-1 rounded-full border border-rating/40 bg-canvas/90 px-2.5 py-1 text-xs font-semibold text-rating backdrop-blur-sm"
          aria-label={`Rated ${numericRating} out of 10`}
        >
          <Star className="h-3.5 w-3.5 fill-rating text-rating" aria-hidden="true" />
          <span>{numericRating}/10</span>
        </div>
      )}

      {/* Top-right favorite heart toggle button */}
      <button
        type="button"
        onClick={handleFavoriteClick}
        aria-label={
          movie.isFavorite
            ? `Remove ${movieTitle} from favorites`
            : `Add ${movieTitle} to favorites`
        }
        aria-pressed={Boolean(movie.isFavorite)}
        className="absolute right-2.5 top-2.5 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-canvas/85 text-slate-300 backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:border-primary/50 hover:text-main focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
      >
        <Heart
          className={`h-4 w-4 transition-colors duration-200 ${
            movie.isFavorite
              ? 'fill-primary text-primary'
              : 'text-slate-300'
          }`}
          aria-hidden="true"
        />
      </button>

      <Link
        to={`/movies/${movie.id}`}
        aria-label={`View details for ${movieTitle}`}
        className="flex flex-1 flex-col rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
      >
        {/* Poster / Gradient Fallback */}
        <div className="relative aspect-[2/3] w-full overflow-hidden bg-canvas">
          {showPoster ? (
            <img
              src={movie.posterUrl}
              alt={`${movieTitle} poster`}
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#243044] via-[#1b2638] to-[#101827] p-5 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-canvas/60 text-primary">
                <Film className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="mt-3 line-clamp-2 text-sm font-semibold text-main">
                {movieTitle}
              </p>
              <p className="mt-1 line-clamp-1 text-xs text-slate-400">
                {movieGenre}
              </p>
            </div>
          )}
        </div>

        {/* Card metadata */}
        <div className="flex flex-1 flex-col justify-between p-4">
          <div>
            <h3 className="line-clamp-1 text-sm font-semibold text-main transition-colors duration-200 group-hover:text-primary">
              {movieTitle}
            </h3>
            <p className="mt-1 line-clamp-1 text-xs text-slate-400">
              <span>{safeText(movie.releaseYear)}</span>
              <span className="mx-1.5" aria-hidden="true">
                •
              </span>
              <span>{movieGenre}</span>
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
            <StatusBadge status={movie.status} />
            {footerExtra}
          </div>
        </div>
      </Link>
    </article>
  );
}
