import { useCallback, useEffect, useState } from 'react';
import {
  Link,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Clock,
  ExternalLink,
  Film,
  Heart,
  Pencil,
  Trash2,
  User,
} from 'lucide-react';
import { deleteMovie, getMovieById, updateMovie } from '../api/movies';
import ConfirmDeleteModal from '../components/movies/ConfirmDeleteModal';
import RatingStars from '../components/movies/RatingStars';
import StatusBadge from '../components/movies/StatusBadge';
import Button from '../components/ui/Button';
import ErrorBanner from '../components/ui/ErrorBanner';
import Skeleton from '../components/ui/Skeleton';
import { useToast } from '../components/ui/Toast';
import {
  MOVIE_STATUS,
  MOVIE_STATUS_OPTIONS,
} from '../constants/movieFields';
import { formatDate, formatDuration, safeText } from '../utils/formatters';

function unwrapMovie(payload) {
  if (!payload || typeof payload !== 'object') return null;
  if (payload.movie && typeof payload.movie === 'object') return payload.movie;
  if (payload.data && typeof payload.data === 'object') return payload.data;
  return payload;
}

export default function MovieDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { openAddModal, refreshToken } = useOutletContext();
  const toast = useToast();

  const [movie, setMovie] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isNotFound, setIsNotFound] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const [isUpdating, setIsUpdating] = useState(false);
  const [isEditingReview, setIsEditingReview] = useState(false);
  const [reviewDraft, setReviewDraft] = useState('');
  const [isSavingReview, setIsSavingReview] = useState(false);

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const fetchDetails = useCallback(
    async (signal) => {
      setIsLoading(true);
      setError('');
      setIsNotFound(false);

      try {
        const result = await getMovieById(id, { signal });
        const loaded = unwrapMovie(result);
        if (!loaded || !loaded.id) {
          setIsNotFound(true);
          setMovie(null);
          return;
        }
        setMovie(loaded);
        setReviewDraft(loaded.review || '');
        setImageFailed(false);
      } catch (err) {
        if (err?.code === 'ABORTED') return;
        if (err?.status === 404) {
          setIsNotFound(true);
          setError('This movie could not be found.');
        } else {
          setError(err?.message || 'Unable to load movie details.');
        }
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    [id]
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchDetails(controller.signal);
    return () => controller.abort();
  }, [fetchDetails, refreshToken]);

  async function applyInlineUpdate(patch, successMessage) {
    if (!movie?.id) return false;
    const previous = movie;
    const optimistic = { ...movie, ...patch };
    setMovie(optimistic);
    setIsUpdating(true);

    try {
      const result = await updateMovie(movie.id, optimistic);
      const updated = unwrapMovie(result);
      if (updated && updated.id) {
        setMovie(updated);
      }
      if (successMessage) {
        toast.success(successMessage);
      }
      return true;
    } catch (err) {
      setMovie(previous);
      toast.error(err?.message || 'Unable to update movie.');
      return false;
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleStatusChange(nextStatus) {
    if (!movie || movie.status === nextStatus) return;

    const patch = { status: nextStatus };
    if (nextStatus === MOVIE_STATUS.WATCHED && !movie.watchedDate) {
      patch.watchedDate = new Date().toISOString();
    } else if (nextStatus === MOVIE_STATUS.PLANNED) {
      patch.watchedDate = null;
    }

    const label =
      MOVIE_STATUS_OPTIONS.find((opt) => opt.value === nextStatus)?.label ||
      nextStatus;
    await applyInlineUpdate(patch, `Marked as ${label}.`);
  }

  async function handleToggleFavorite() {
    if (!movie) return;
    const nextFavorite = !movie.isFavorite;
    await applyInlineUpdate(
      { isFavorite: nextFavorite },
      nextFavorite ? 'Added to favorites.' : 'Removed from favorites.'
    );
  }

  async function handleRatingChange(nextRating) {
    if (!movie) return;
    await applyInlineUpdate(
      { rating: nextRating },
      nextRating ? `Rated ${nextRating}/10.` : 'Rating cleared.'
    );
  }

  async function handleSaveReview(event) {
    event.preventDefault();
    if (!movie) return;

    setIsSavingReview(true);
    const trimmed = reviewDraft.trim();
    const ok = await applyInlineUpdate(
      { review: trimmed },
      'Personal review saved.'
    );
    setIsSavingReview(false);
    if (ok) {
      setIsEditingReview(false);
    }
  }

  async function handleConfirmDelete() {
    if (!movie?.id) return;
    setIsDeleting(true);
    setDeleteError('');

    try {
      await deleteMovie(movie.id);
      toast.success(`Deleted "${safeText(movie.title, 'Movie')}".`);
      setIsDeleteModalOpen(false);
      navigate('/movies', { replace: true });
    } catch (err) {
      setDeleteError(err?.message || 'Failed to delete movie.');
    } finally {
      setIsDeleting(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-40" />
        <div className="grid grid-cols-1 gap-8 rounded-2xl border border-white/10 bg-surface p-6 lg:grid-cols-12">
          <Skeleton className="aspect-[2/3] w-full rounded-xl lg:col-span-4" />
          <div className="space-y-4 lg:col-span-8">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (isNotFound || (!movie && error)) {
    return (
      <div className="space-y-6">
        <Link
          to="/movies"
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-surface px-3.5 py-2 text-sm font-medium text-main transition-all duration-200 hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
        >
          <ArrowLeft className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <span>Back to All Movies</span>
        </Link>

        <div className="rounded-2xl border border-white/10 bg-surface p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl border border-primary/30 bg-primary/15 text-primary">
            <Film className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-main">
            {isNotFound ? 'Movie not found' : 'Unable to load movie'}
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            {error || 'The requested movie could not be retrieved.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {!isNotFound && (
              <Button variant="outline" onClick={() => fetchDetails()}>
                Retry
              </Button>
            )}
            <Link
              to="/movies"
              className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-main transition-all duration-200 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
            >
              Back to All Movies
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!movie) {
    return null;
  }

  const movieTitle = safeText(movie.title, 'Untitled Movie');
  const movieGenre = safeText(movie.genre, 'Genre N/A');
  const showPoster = Boolean(movie.posterUrl?.trim()) && !imageFailed;
  const formattedDuration =
    movie.duration && Number(movie.duration) > 0
      ? formatDuration(movie.duration)
      : null;
  const trimmedMovieUrl =
    typeof movie.movieUrl === 'string' ? movie.movieUrl.trim() : '';
  const hasValidMovieUrl = /^https?:\/\//i.test(trimmedMovieUrl);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/movies"
          className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-surface px-3.5 py-2 text-sm font-medium text-main transition-all duration-200 hover:border-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
        >
          <ArrowLeft className="h-4 w-4 text-slate-400" aria-hidden="true" />
          <span>Back to All Movies</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => openAddModal(movie)}
            disabled={isUpdating}
          >
            <Pencil className="h-4 w-4 text-slate-300" aria-hidden="true" />
            <span>Edit Movie</span>
          </Button>
          <button
            type="button"
            onClick={() => {
              setDeleteError('');
              setIsDeleteModalOpen(true);
            }}
            disabled={isUpdating}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-500/40 px-4 py-2 text-sm font-semibold text-red-400 transition-all duration-200 hover:bg-red-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Delete Movie</span>
          </button>
        </div>
      </div>

      {error && (
        <ErrorBanner
          title="Refresh warning"
          message={error}
          onRetry={() => fetchDetails()}
        />
      )}

      {/* Two-Column Cinematic Details Layout */}
      <section className="grid grid-cols-1 gap-8 rounded-2xl border border-white/10 bg-surface p-5 sm:p-6 lg:grid-cols-12 lg:p-8">
        {/* Left: Poster */}
        <div className="lg:col-span-4">
          <div className="relative aspect-[2/3] w-full overflow-hidden rounded-xl border border-white/10 bg-canvas shadow-xl">
            {showPoster ? (
              <img
                src={movie.posterUrl}
                alt={`${movieTitle} poster`}
                onError={() => setImageFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#243044] via-[#1b2638] to-[#101827] p-6 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-canvas/60 text-primary">
                  <Film className="h-7 w-7" aria-hidden="true" />
                </div>
                <p className="mt-4 text-lg font-bold text-main">{movieTitle}</p>
                <p className="mt-1 text-sm text-slate-400">{movieGenre}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Metadata & Interactive Controls */}
        <div className="flex flex-col space-y-6 lg:col-span-8">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusBadge status={movie.status} />
                {movie.rating >= 1 && (
                  <span className="rounded-full border border-rating/30 bg-rating/10 px-3 py-0.5">
                    <RatingStars value={movie.rating} />
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={handleToggleFavorite}
                disabled={isUpdating}
                aria-pressed={Boolean(movie.isFavorite)}
                aria-label={
                  movie.isFavorite
                    ? 'Remove from favorites'
                    : 'Add to favorites'
                }
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] disabled:opacity-60 ${
                  movie.isFavorite
                    ? 'border-primary/40 bg-primary/15 text-main'
                    : 'border-white/10 bg-canvas text-slate-300 hover:border-white/25 hover:text-main'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${
                    movie.isFavorite
                      ? 'fill-primary text-primary'
                      : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span>{movie.isFavorite ? 'Favorited' : 'Add to Favorites'}</span>
              </button>
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-main sm:text-3xl">
              {movieTitle}
            </h2>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-400">
              {movie.releaseYear && <span>{movie.releaseYear}</span>}
              {movie.genre && (
                <>
                  <span aria-hidden="true">•</span>
                  <span>{movie.genre}</span>
                </>
              )}
              {formattedDuration && (
                <>
                  <span aria-hidden="true">•</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    <span>{formattedDuration}</span>
                  </span>
                </>
              )}
              {movie.director && (
                <>
                  <span aria-hidden="true">•</span>
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-4 w-4" aria-hidden="true" />
                    <span>Directed by {movie.director}</span>
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
              {movie.addedDate && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Added {formatDate(movie.addedDate)}</span>
                </span>
              )}
              {movie.status === MOVIE_STATUS.WATCHED && movie.watchedDate && (
                <span className="inline-flex items-center gap-1.5 text-emerald-300">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Watched {formatDate(movie.watchedDate)}</span>
                </span>
              )}
            </div>
          </div>

          {(movie.description || hasValidMovieUrl) && (
            <div className="space-y-4 border-t border-white/10 pt-5">
              {movie.description && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Synopsis
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-200">
                    {movie.description}
                  </p>
                </div>
              )}

              {hasValidMovieUrl && (
                <div>
                  <a
                    href={trimmedMovieUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#E50914] px-4 py-2.5 text-sm font-semibold text-main shadow-sm transition-all duration-200 hover:bg-[#E50914]/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  >
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    <span>Open Movie Link</span>
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Quick Status & Rating Controls */}
          <div className="grid grid-cols-1 gap-4 border-t border-white/10 pt-5 md:grid-cols-2">
            <div>
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Watch Status
              </span>
              <div
                role="group"
                aria-label="Update watch status"
                className="flex flex-wrap gap-2"
              >
                {MOVIE_STATUS_OPTIONS.map((option) => {
                  const active = movie.status === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      disabled={isUpdating}
                      onClick={() => handleStatusChange(option.value)}
                      aria-pressed={active}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] disabled:opacity-60 ${
                        active
                          ? 'border-primary bg-primary text-main'
                          : 'border-white/10 bg-canvas text-slate-300 hover:border-white/25 hover:text-main'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Your Rating (1–10)
              </span>
              <div className="rounded-xl border border-white/10 bg-canvas p-2.5">
                <RatingStars
                  interactive
                  value={movie.rating}
                  onChange={handleRatingChange}
                  disabled={isUpdating}
                />
              </div>
            </div>
          </div>

          {/* Inline Personal Review */}
          <div className="border-t border-white/10 pt-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Personal Review
              </h3>
              {!isEditingReview && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setReviewDraft(movie.review || '');
                    setIsEditingReview(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{movie.review ? 'Edit review' : 'Write review'}</span>
                </Button>
              )}
            </div>

            {isEditingReview ? (
              <form onSubmit={handleSaveReview} className="mt-3 space-y-3">
                <textarea
                  rows={4}
                  value={reviewDraft}
                  onChange={(e) => setReviewDraft(e.target.value)}
                  placeholder="Write your thoughts, favorite scenes, or takeaway..."
                  aria-label="Personal review"
                  className="w-full rounded-xl border border-white/10 bg-canvas p-3.5 text-sm text-main placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
                />
                <div className="flex items-center justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setReviewDraft(movie.review || '');
                      setIsEditingReview(false);
                    }}
                    disabled={isSavingReview}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    isLoading={isSavingReview}
                  >
                    {isSavingReview ? 'Saving...' : 'Save review'}
                  </Button>
                </div>
              </form>
            ) : (
              <div className="mt-2 rounded-xl border border-white/10 bg-canvas/70 p-4">
                {movie.review ? (
                  <p className="whitespace-pre-line text-sm leading-relaxed text-slate-200">
                    {movie.review}
                  </p>
                ) : (
                  <p className="text-sm italic text-slate-400">
                    No personal review written yet.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      <ConfirmDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          if (!isDeleting) setIsDeleteModalOpen(false);
        }}
        onConfirm={handleConfirmDelete}
        movie={movie}
        isDeleting={isDeleting}
        error={deleteError}
      />
    </div>
  );
}
