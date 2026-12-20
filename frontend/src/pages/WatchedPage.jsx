import { useMemo } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { Calendar, CheckCircle2, Plus } from 'lucide-react';
import MovieCard from '../components/movies/MovieCard';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import ErrorBanner from '../components/ui/ErrorBanner';
import { MovieGridSkeleton } from '../components/ui/Skeleton';
import { useMovies } from '../hooks/useMovies';
import { MOVIE_STATUS } from '../constants/movieFields';
import { formatDate } from '../utils/formatters';
import { sortMoviesByDateDesc } from '../utils/movieHelpers';

export default function WatchedPage() {
  const { openAddModal, refreshToken } = useOutletContext();

  const { movies, isLoading, error, refetch, toggleFavorite } = useMovies({
    params: { status: MOVIE_STATUS.WATCHED },
    refreshToken,
  });

  const watchedMovies = useMemo(() => {
    const completed = movies.filter(
      (movie) => movie.status === MOVIE_STATUS.WATCHED
    );
    return sortMoviesByDateDesc(completed, 'watchedDate', 'addedDate');
  }, [movies]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-surface p-4">
        <div className="flex items-center gap-2.5">
          <CheckCircle2
            className="h-5 w-5 text-emerald-400"
            aria-hidden="true"
          />
          <div>
            <h2 className="text-sm font-semibold text-main">
              Completed Films
            </h2>
            <p className="text-xs text-slate-400">
              Sorted by most recently watched with your ratings and completion dates
            </p>
          </div>
        </div>
        {!isLoading && (
          <span className="rounded-full border border-white/10 bg-canvas px-3 py-1 text-xs font-medium text-slate-300">
            {watchedMovies.length}{' '}
            {watchedMovies.length === 1 ? 'film' : 'films'}
          </span>
        )}
      </div>

      {error && (
        <ErrorBanner
          title="Unable to load watched films"
          message={error}
          onRetry={refetch}
        />
      )}

      {isLoading ? (
        <MovieGridSkeleton count={8} />
      ) : watchedMovies.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {watchedMovies.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              onToggleFavorite={toggleFavorite}
              footerExtra={
                <span
                  className="inline-flex items-center gap-1 text-[11px] text-slate-400"
                  title="Completion date"
                >
                  <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>
                    {formatDate(movie.watchedDate || movie.addedDate, 'Logged')}
                  </span>
                </span>
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={CheckCircle2}
          title="No watched movies logged yet"
          description="Mark a movie from your watchlist as Watched—or add a movie you have already seen—to start recording ratings and reviews."
          action={
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/watchlist"
                className="inline-flex items-center justify-center rounded-lg border border-white/10 bg-canvas px-4 py-2 text-sm font-semibold text-main transition-all duration-200 hover:border-white/20 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
              >
                Browse watchlist
              </Link>
              <Button variant="primary" onClick={() => openAddModal(null)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add watched movie</span>
              </Button>
            </div>
          }
        />
      )}
    </div>
  );
}
