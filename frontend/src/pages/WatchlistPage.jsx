import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Bookmark, Plus } from 'lucide-react';
import MovieCard from '../components/movies/MovieCard';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import ErrorBanner from '../components/ui/ErrorBanner';
import { MovieGridSkeleton } from '../components/ui/Skeleton';
import { useMovies } from '../hooks/useMovies';
import { MOVIE_STATUS } from '../constants/movieFields';
import { sortMoviesByDateDesc } from '../utils/movieHelpers';

const TABS = [
  { id: 'ALL', label: 'All' },
  { id: MOVIE_STATUS.PLANNED, label: 'Planned' },
  { id: MOVIE_STATUS.WATCHING, label: 'Watching' },
];

export default function WatchlistPage() {
  const { openAddModal, refreshToken } = useOutletContext();
  const [activeTab, setActiveTab] = useState('ALL');

  const { movies, isLoading, error, refetch, toggleFavorite } = useMovies({
    refreshToken,
  });

  const watchlistMovies = useMemo(() => {
    const queue = movies.filter(
      (movie) =>
        movie.status === MOVIE_STATUS.PLANNED ||
        movie.status === MOVIE_STATUS.WATCHING
    );
    return sortMoviesByDateDesc(queue, 'addedDate');
  }, [movies]);

  const counts = useMemo(
    () => ({
      ALL: watchlistMovies.length,
      [MOVIE_STATUS.PLANNED]: watchlistMovies.filter(
        (m) => m.status === MOVIE_STATUS.PLANNED
      ).length,
      [MOVIE_STATUS.WATCHING]: watchlistMovies.filter(
        (m) => m.status === MOVIE_STATUS.WATCHING
      ).length,
    }),
    [watchlistMovies]
  );

  const visibleMovies = useMemo(() => {
    if (activeTab === 'ALL') return watchlistMovies;
    return watchlistMovies.filter((m) => m.status === activeTab);
  }, [watchlistMovies, activeTab]);

  return (
    <div className="space-y-6">
      {/* Segmented Queue Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-surface p-4">
        <div
          role="tablist"
          aria-label="Watchlist status filter"
          className="inline-flex rounded-xl border border-white/10 bg-canvas p-1"
        >
          {TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] sm:text-sm ${
                  isSelected
                    ? 'bg-primary text-main shadow-sm'
                    : 'text-slate-400 hover:text-main'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                    isSelected
                      ? 'bg-black/25 text-main'
                      : 'bg-white/5 text-slate-400'
                  }`}
                >
                  {counts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-400">
          Movies queued to watch or currently in progress
        </p>
      </div>

      {error && (
        <ErrorBanner
          title="Unable to load watchlist"
          message={error}
          onRetry={refetch}
        />
      )}

      {isLoading ? (
        <MovieGridSkeleton count={8} />
      ) : visibleMovies.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visibleMovies.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Bookmark}
          title={
            activeTab === 'ALL'
              ? 'Your watchlist is empty'
              : `No ${activeTab.toLowerCase()} movies right now`
          }
          description="Add a movie with status Planned or Watching to keep track of what you want to watch next."
          action={
            activeTab !== 'ALL' && watchlistMovies.length > 0 ? (
              <Button variant="outline" onClick={() => setActiveTab('ALL')}>
                Show all queued ({watchlistMovies.length})
              </Button>
            ) : (
              <Button variant="primary" onClick={() => openAddModal(null)}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add movie</span>
              </Button>
            )
          }
        />
      )}
    </div>
  );
}
