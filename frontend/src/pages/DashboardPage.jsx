import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Film,
  PlayCircle,
  Plus,
  Star,
} from 'lucide-react';
import { getMovies, getStatistics, updateMovie } from '../api/movies';
import MovieCard from '../components/movies/MovieCard';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import ErrorBanner from '../components/ui/ErrorBanner';
import Skeleton, { MovieGridSkeleton } from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import { MOVIE_STATUS } from '../constants/movieFields';
import { safeText } from '../utils/formatters';
import {
  deriveDashboardMetrics,
  normalizeMoviesResponse,
  sortMoviesByDateDesc,
} from '../utils/movieHelpers';

export default function DashboardPage() {
  const { openAddModal, refreshToken } = useOutletContext();
  const toast = useToast();

  const [movies, setMovies] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (signal) => {
    setIsLoading(true);
    setError('');

    const [statsResult, moviesResult] = await Promise.allSettled([
      getStatistics({ signal }),
      getMovies({}, { signal }),
    ]);

    if (signal?.aborted) {
      return;
    }

    if (statsResult.status === 'fulfilled') {
      setStatistics(statsResult.value?.data ?? statsResult.value ?? null);
    } else if (statsResult.reason?.code !== 'ABORTED') {
      setStatistics(null);
    }

    if (moviesResult.status === 'fulfilled') {
      setMovies(normalizeMoviesResponse(moviesResult.value));
    } else if (moviesResult.reason?.code !== 'ABORTED') {
      setError(
        moviesResult.reason?.message ||
          'Unable to load dashboard data from the local API.'
      );
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadDashboard(controller.signal);
    return () => controller.abort();
  }, [loadDashboard, refreshToken]);

  async function handleToggleFavorite(movie) {
    if (!movie?.id) return;
    const nextFavorite = !movie.isFavorite;
    const title = safeText(movie.title, 'Movie');
    const previous = movies;

    setMovies((prev) =>
      prev.map((item) =>
        item.id === movie.id ? { ...item, isFavorite: nextFavorite } : item
      )
    );

    try {
      const updated = await updateMovie(movie.id, {
        ...movie,
        isFavorite: nextFavorite,
      });
      if (updated && updated.id) {
        setMovies((prev) =>
          prev.map((item) => (item.id === movie.id ? updated : item))
        );
      }
      toast.success(
        nextFavorite
          ? `Added "${title}" to favorites.`
          : `Removed "${title}" from favorites.`
      );
    } catch (err) {
      setMovies(previous);
      toast.error(
        err?.message || `Could not update favorite status for "${title}".`
      );
    }
  }

  const metrics = useMemo(
    () => deriveDashboardMetrics(movies, statistics),
    [movies, statistics]
  );

  const watchingMovies = useMemo(
    () =>
      sortMoviesByDateDesc(
        movies.filter((m) => m.status === MOVIE_STATUS.WATCHING),
        'addedDate'
      ),
    [movies]
  );

  const recentMovies = useMemo(
    () => sortMoviesByDateDesc(movies, 'addedDate').slice(0, 8),
    [movies]
  );

  const formattedAverage =
    metrics.averageRating !== null
      ? `${Number(metrics.averageRating).toFixed(1)} / 10`
      : '—';

  const summaryCards = [
    {
      label: 'Total movies',
      value: metrics.totalMovies,
      icon: Film,
      accent: 'text-main',
    },
    {
      label: 'Watched',
      value: metrics.watchedCount,
      icon: CheckCircle2,
      accent: 'text-emerald-400',
    },
    {
      label: 'Watchlist',
      value: metrics.watchlistCount,
      icon: Bookmark,
      accent: 'text-sky-400',
    },
    {
      label: 'Average Rating',
      value: formattedAverage,
      icon: Star,
      accent: 'text-rating',
      isRating: true,
    },
  ];

  return (
    <div className="space-y-8">
      {error && (
        <ErrorBanner
          title="Could not reach movie collection"
          message={error}
          onRetry={() => loadDashboard()}
        />
      )}

      {/* Top 4 Summary Metric Cards */}
      <section aria-label="Collection summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-xl border border-white/10 bg-surface p-5 transition-all duration-200 hover:border-white/20"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                    {card.label}
                  </span>
                  <Icon
                    className={`h-4 w-4 ${card.accent} ${
                      card.isRating ? 'fill-rating' : ''
                    }`}
                    aria-hidden="true"
                  />
                </div>
                {isLoading ? (
                  <Skeleton className="mt-3 h-8 w-24" />
                ) : (
                  <p
                    className={`mt-2 text-2xl font-bold tracking-tight ${
                      card.isRating ? 'text-rating' : 'text-main'
                    }`}
                  >
                    {card.value}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Currently Watching Row */}
      {!isLoading && watchingMovies.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PlayCircle className="h-5 w-5 text-amber-400" aria-hidden="true" />
              <h2 className="text-lg font-semibold text-main">
                Currently Watching
              </h2>
            </div>
            <Link
              to="/watchlist"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-400 transition-colors hover:text-main focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
            >
              <span>Manage queue</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {watchingMovies.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </div>
        </section>
      )}

      {/* Recently Added Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-main">Recently Added</h2>
          <Link
            to="/movies"
            className="inline-flex items-center gap-1 text-sm font-medium text-slate-400 transition-colors hover:text-main focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
          >
            <span>View all</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <MovieGridSkeleton count={8} />
        ) : recentMovies.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {recentMovies.map((movie) => (
              <MovieCard
                key={movie.id}
                movie={movie}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Film}
            title="Your movie collection is empty"
            description="Start building your personal watchlist by adding movies you want to watch or films you have already reviewed."
            action={
              <Button variant="primary" onClick={() => openAddModal(null)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add movie</span>
              </Button>
            }
          />
        )}
      </section>
    </div>
  );
}
