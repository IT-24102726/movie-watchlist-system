import { useEffect, useMemo, useState } from 'react';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { Film, Plus, RotateCcw, Search, X } from 'lucide-react';
import MovieCard from '../components/movies/MovieCard';
import SortDropdown from '../components/movies/SortDropdown';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import ErrorBanner from '../components/ui/ErrorBanner';
import { MovieGridSkeleton } from '../components/ui/Skeleton';
import { useMovies } from '../hooks/useMovies';
import { MOVIE_STATUS } from '../constants/movieFields';
import { extractGenreTokens, toTimestamp } from '../utils/movieHelpers';

const STATUS_PILLS = [
  { value: 'ALL', label: 'All' },
  { value: MOVIE_STATUS.PLANNED, label: 'Planned' },
  { value: MOVIE_STATUS.WATCHING, label: 'Watching' },
  { value: MOVIE_STATUS.WATCHED, label: 'Watched' },
];

const SELECT_CLASS =
  'rounded-lg border border-white/10 bg-surface px-3 py-2 text-sm text-main transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]';

export default function AllMoviesPage() {
  const { openAddModal, refreshToken } = useOutletContext();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchInput, setSearchInput] = useState(
    () => searchParams.get('search') || ''
  );
  const [debouncedSearch, setDebouncedSearch] = useState(searchInput);
  const [statusFilter, setStatusFilter] = useState(
    () => searchParams.get('status') || 'ALL'
  );
  const [genreFilter, setGenreFilter] = useState(
    () => searchParams.get('genre') || ''
  );
  const [yearFilter, setYearFilter] = useState(
    () => searchParams.get('releaseYear') || ''
  );
  const [minRatingFilter, setMinRatingFilter] = useState(
    () => searchParams.get('minRating') || ''
  );
  const [sortBy, setSortBy] = useState(
    () => searchParams.get('sort') || 'newestAdded'
  );

  const [knownGenres, setKnownGenres] = useState([]);
  const [knownYears, setKnownYears] = useState([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const nextParams = new URLSearchParams();
    if (debouncedSearch) nextParams.set('search', debouncedSearch);
    if (statusFilter && statusFilter !== 'ALL') nextParams.set('status', statusFilter);
    if (genreFilter) nextParams.set('genre', genreFilter);
    if (yearFilter) nextParams.set('releaseYear', yearFilter);
    if (minRatingFilter) nextParams.set('minRating', minRatingFilter);
    if (sortBy && sortBy !== 'newestAdded') nextParams.set('sort', sortBy);
    setSearchParams(nextParams, { replace: true });
  }, [
    debouncedSearch,
    statusFilter,
    genreFilter,
    yearFilter,
    minRatingFilter,
    sortBy,
    setSearchParams,
  ]);

  const apiParams = useMemo(() => {
    const params = {};
    if (debouncedSearch) params.search = debouncedSearch;
    if (statusFilter && statusFilter !== 'ALL') params.status = statusFilter;
    if (genreFilter) params.genre = genreFilter;
    if (yearFilter) params.releaseYear = yearFilter;
    if (minRatingFilter) params.minRating = minRatingFilter;
    return params;
  }, [
    debouncedSearch,
    statusFilter,
    genreFilter,
    yearFilter,
    minRatingFilter,
  ]);

  const { movies, isLoading, error, refetch, toggleFavorite } = useMovies({
    params: apiParams,
    refreshToken,
  });

  useEffect(() => {
    if (!movies.length) return;

    setKnownGenres((prev) => {
      const merged = new Set(prev);
      movies.forEach((m) => {
        extractGenreTokens(m.genre).forEach((g) => merged.add(g));
      });
      return Array.from(merged).sort((a, b) => a.localeCompare(b));
    });

    setKnownYears((prev) => {
      const merged = new Set(prev);
      movies.forEach((m) => {
        if (m.releaseYear) merged.add(String(m.releaseYear));
      });
      return Array.from(merged).sort((a, b) => Number(b) - Number(a));
    });
  }, [movies]);

  const filteredMovies = useMemo(() => {
    const filtered = movies.filter((movie) => {
      if (debouncedSearch) {
        const title = String(movie.title || '').toLowerCase();
        if (!title.includes(debouncedSearch.toLowerCase())) {
          return false;
        }
      }

      if (statusFilter !== 'ALL' && movie.status !== statusFilter) {
        return false;
      }

      if (genreFilter) {
        const tokens = extractGenreTokens(movie.genre).map((g) =>
          g.toLowerCase()
        );
        if (!tokens.includes(genreFilter.toLowerCase())) {
          return false;
        }
      }

      if (yearFilter && String(movie.releaseYear || '') !== yearFilter) {
        return false;
      }

      if (minRatingFilter) {
        const numeric = Number(movie.rating);
        if (!Number.isFinite(numeric) || numeric < Number(minRatingFilter)) {
          return false;
        }
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'highestRated') {
        const rateA =
          a.rating !== null && a.rating !== undefined && a.rating !== ''
            ? Number(a.rating)
            : -1;
        const rateB =
          b.rating !== null && b.rating !== undefined && b.rating !== ''
            ? Number(b.rating)
            : -1;
        if (rateB !== rateA) return rateB - rateA;
        return toTimestamp(b.addedDate) - toTimestamp(a.addedDate);
      }

      if (sortBy === 'releaseYear') {
        const yearA = Number(a.releaseYear) || 0;
        const yearB = Number(b.releaseYear) || 0;
        if (yearB !== yearA) return yearB - yearA;
        return String(a.title || '').localeCompare(String(b.title || ''));
      }

      if (sortBy === 'titleAsc') {
        return String(a.title || '').localeCompare(String(b.title || ''), undefined, {
          sensitivity: 'base',
        });
      }

      return toTimestamp(b.addedDate) - toTimestamp(a.addedDate);
    });
  }, [
    movies,
    debouncedSearch,
    statusFilter,
    genreFilter,
    yearFilter,
    minRatingFilter,
    sortBy,
  ]);

  const hasActiveFilters = Boolean(
    searchInput.trim() ||
      statusFilter !== 'ALL' ||
      genreFilter ||
      yearFilter ||
      minRatingFilter
  );

  function clearFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('ALL');
    setGenreFilter('');
    setYearFilter('');
    setMinRatingFilter('');
  }

  return (
    <div className="space-y-6">
      {/* Search & Filter Toolbar */}
      <section className="space-y-4 rounded-2xl border border-white/10 bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          {/* Debounced Title Search */}
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search movies by title..."
              aria-label="Search movies by title"
              className="w-full rounded-lg border border-white/10 bg-canvas py-2 pl-10 pr-9 text-sm text-main placeholder:text-slate-400 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-main focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filter & Sort Dropdowns */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:items-center">
            <select
              value={genreFilter}
              onChange={(e) => setGenreFilter(e.target.value)}
              aria-label="Filter by genre"
              className={`${SELECT_CLASS} bg-canvas`}
            >
              <option value="">All genres</option>
              {knownGenres.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
                </option>
              ))}
            </select>

            <select
              value={yearFilter}
              onChange={(e) => setYearFilter(e.target.value)}
              aria-label="Filter by release year"
              className={`${SELECT_CLASS} bg-canvas`}
            >
              <option value="">All years</option>
              {knownYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>

            <select
              value={minRatingFilter}
              onChange={(e) => setMinRatingFilter(e.target.value)}
              aria-label="Filter by minimum rating"
              className={`${SELECT_CLASS} bg-canvas`}
            >
              <option value="">Any rating</option>
              {[9, 8, 7, 6, 5].map((score) => (
                <option key={score} value={String(score)}>
                  {score}+ / 10
                </option>
              ))}
            </select>

            <SortDropdown sortBy={sortBy} onSortChange={setSortBy} />
          </div>
        </div>

        {/* Status Pills + Clear Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filter by watch status"
          >
            {STATUS_PILLS.map((pill) => {
              const active = statusFilter === pill.value;
              return (
                <button
                  key={pill.value}
                  type="button"
                  onClick={() => setStatusFilter(pill.value)}
                  aria-pressed={active}
                  className={`rounded-full border px-3.5 py-1 text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] ${
                    active
                      ? 'border-primary bg-primary text-main'
                      : 'border-white/10 bg-canvas text-slate-400 hover:border-white/25 hover:text-main'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3">
            {!isLoading && (
              <span className="text-xs text-slate-400">
                {filteredMovies.length}{' '}
                {filteredMovies.length === 1 ? 'movie' : 'movies'}
              </span>
            )}
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Filters</span>
              </Button>
            )}
          </div>
        </div>
      </section>

      {error && (
        <ErrorBanner
          title="Unable to load movies"
          message={error}
          onRetry={refetch}
        />
      )}

      {/* Catalog Grid */}
      {isLoading ? (
        <MovieGridSkeleton count={10} />
      ) : filteredMovies.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filteredMovies.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              onToggleFavorite={toggleFavorite}
            />
          ))}
        </div>
      ) : hasActiveFilters ? (
        <EmptyState
          icon={Search}
          title="No movies match your filters"
          description="Try adjusting your search query or clearing active genre, year, status, or rating filters."
          action={
            <Button variant="outline" onClick={clearFilters}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset filters</span>
            </Button>
          }
        />
      ) : (
        <EmptyState
          icon={Film}
          title="No movies in your catalog yet"
          description="Add your first movie to start tracking your watchlist, ratings, and personal reviews."
          action={
            <Button variant="primary" onClick={() => openAddModal(null)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add movie</span>
            </Button>
          }
        />
      )}
    </div>
  );
}
