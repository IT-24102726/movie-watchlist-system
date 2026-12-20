import { useMemo } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Heart } from 'lucide-react';
import MovieCard from '../components/movies/MovieCard';
import EmptyState from '../components/ui/EmptyState';
import ErrorBanner from '../components/ui/ErrorBanner';
import { MovieGridSkeleton } from '../components/ui/Skeleton';
import { useMovies } from '../hooks/useMovies';
import { sortMoviesByDateDesc } from '../utils/movieHelpers';

export default function FavoritesPage() {
  const { refreshToken } = useOutletContext();
  const { movies, isLoading, error, refetch, toggleFavorite } = useMovies({
    params: { isFavorite: true },
    refreshToken,
    removeWhenUnfavorited: true,
  });

  const favoriteMovies = useMemo(() => {
    const favorites = movies.filter((movie) => Boolean(movie.isFavorite));
    return sortMoviesByDateDesc(favorites, 'addedDate');
  }, [movies]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-surface p-4">
        <div className="flex items-center gap-2.5">
          <Heart
            className="h-5 w-5 fill-primary text-primary"
            aria-hidden="true"
          />
          <div>
            <h2 className="text-sm font-semibold text-main">
              Favorite Films
            </h2>
            <p className="text-xs text-slate-400">
              Your all-time top picks. Click the heart icon on any card to unfavorite.
            </p>
          </div>
        </div>
        {!isLoading && (
          <span className="rounded-full border border-white/10 bg-canvas px-3 py-1 text-xs font-medium text-slate-300">
            {favoriteMovies.length}{' '}
            {favoriteMovies.length === 1 ? 'favorite' : 'favorites'}
          </span>
        )}
      </div>

      {error && (
        <ErrorBanner
          title="Unable to load favorites"
          message={error}
          onRetry={refetch}
        />
      )}

      {isLoading ? (
        <MovieGridSkeleton count={8} />
      ) : favoriteMovies.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {favoriteMovies.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Heart}
          title="No favorite movies yet"
          description="Tap the heart icon on any movie card or details page to curate your personal favorites."
          action={
            <Link
              to="/movies"
              className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-main transition-all duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
            >
              Browse All Movies
            </Link>
          }
        />
      )}
    </div>
  );
}
