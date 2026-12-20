import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Film,
  Heart,
  ImagePlus,
  Link as LinkIcon,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';
import { useToast } from '../ui/Toast';
import RatingStars from './RatingStars';
import { createMovie, updateMovie, uploadPoster } from '../../api/movies';
import {
  MOVIE_STATUS,
  MOVIE_STATUS_OPTIONS,
  RATING_MAX,
  RATING_MIN,
  createEmptyMoviePayload,
} from '../../constants/movieFields';

const MAX_POSTER_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);
const ALLOWED_IMAGE_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

const BASE_INPUT_CLASS =
  'w-full rounded-lg border bg-canvas px-3.5 py-2 text-sm text-main placeholder:text-slate-400 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]';

function getInputClass(hasError) {
  return `${BASE_INPUT_CLASS} ${
    hasError ? 'border-primary' : 'border-white/10'
  }`;
}

function toDateInputValue(value) {
  if (!value) return '';
  const str = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

function formatFileSize(bytes) {
  if (!bytes || !Number.isFinite(bytes)) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validatePosterFile(file) {
  if (!file) return '';
  const mime = String(file.type || '').toLowerCase();
  const hasValidMime = ALLOWED_IMAGE_TYPES.has(mime);
  const hasValidExt = ALLOWED_IMAGE_EXTENSIONS.test(file.name || '');

  if (!hasValidMime || !hasValidExt) {
    return 'Please select a valid JPEG, JPG, PNG, or WEBP image file.';
  }

  if (file.size > MAX_POSTER_SIZE_BYTES) {
    return 'Poster image must be 5MB or smaller.';
  }

  return '';
}

function buildInitialFormState(movie) {
  const base = createEmptyMoviePayload(movie || {});
  return {
    ...base,
    releaseYear:
      base.releaseYear !== null && base.releaseYear !== undefined
        ? String(base.releaseYear)
        : '',
    duration:
      base.duration !== null && base.duration !== undefined
        ? String(base.duration)
        : '',
    rating:
      base.rating !== null && base.rating !== undefined && base.rating !== ''
        ? Number(base.rating)
        : null,
    movieUrl: base.movieUrl ?? '',
    watchedDate: toDateInputValue(base.watchedDate),
  };
}

function isValidHttpUrl(value) {
  if (!value || !String(value).trim()) return true;
  const trimmed = String(value).trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function validateMovieForm(formData) {
  const errors = {};
  const maxYear = new Date().getFullYear() + 5;

  if (!formData.title || !formData.title.trim()) {
    errors.title = 'Title is required.';
  }

  if (formData.releaseYear !== '') {
    const year = Number(formData.releaseYear);
    if (!Number.isInteger(year) || year < 1888 || year > maxYear) {
      errors.releaseYear = `Enter a valid year between 1888 and ${maxYear}.`;
    }
  }

  if (formData.duration !== '') {
    const duration = Number(formData.duration);
    if (!Number.isInteger(duration) || duration <= 0) {
      errors.duration = 'Duration must be a positive whole number of minutes.';
    }
  }

  if (formData.rating !== null && formData.rating !== '') {
    const rating = Number(formData.rating);
    if (
      !Number.isFinite(rating) ||
      rating < RATING_MIN ||
      rating > RATING_MAX
    ) {
      errors.rating = `Rating must be between ${RATING_MIN} and ${RATING_MAX}.`;
    }
  }

  if (!isValidHttpUrl(formData.movieUrl)) {
    errors.movieUrl = 'Enter a valid URL starting with http:// or https://.';
  }

  return errors;
}

/**
 * Reusable modal for adding a new movie or editing an existing movie,
 * featuring local image upload with drag-and-drop preview and optional URL input.
 */
export default function AddEditMovieModal({
  isOpen,
  onClose,
  movie = null,
  initialMovie = null,
  onSuccess,
}) {
  const activeMovie = movie ?? initialMovie;
  const isEditing = Boolean(activeMovie?.id);
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [formData, setFormData] = useState(() =>
    buildInitialFormState(activeMovie)
  );
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewError, setPreviewError] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFormData(buildInitialFormState(activeMovie));
      setSelectedFile(null);
      setPreviewUrl('');
      setPreviewError(false);
      setIsDragging(false);
      setShowUrlInput(false);
      setErrors({});
      setSubmitError('');
      setIsUploading(false);
      setIsSubmitting(false);
    }
  }, [isOpen, activeMovie]);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewUrl('');
      return undefined;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    setPreviewError(false);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedFile]);

  function handleFieldChange(event) {
    const { name, value, type, checked } = event.target;
    const nextValue = type === 'checkbox' ? checked : value;

    setFormData((prev) => ({
      ...prev,
      [name]: nextValue,
    }));

    if (name === 'posterUrl') {
      setPreviewError(false);
    }

    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }

    if (submitError) {
      setSubmitError('');
    }
  }

  function handlePosterFile(file) {
    if (!file) return;

    const fileError = validatePosterFile(file);
    if (fileError) {
      setErrors((prev) => ({ ...prev, poster: fileError }));
      return;
    }

    setErrors((prev) => {
      const next = { ...prev };
      delete next.poster;
      return next;
    });
    setSubmitError('');
    setSelectedFile(file);
    setShowUrlInput(false);
  }

  function handleFileInputChange(event) {
    const file = event.target.files?.[0];
    handlePosterFile(file);
    event.target.value = '';
  }

  function handleDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0];
    handlePosterFile(file);
  }

  function handleRemovePoster() {
    setSelectedFile(null);
    setPreviewUrl('');
    setPreviewError(false);
    setFormData((prev) => ({ ...prev, posterUrl: '' }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.poster;
      return next;
    });
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleRatingChange(nextRating) {
    setFormData((prev) => ({ ...prev, rating: nextRating }));
    if (errors.rating) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.rating;
        return next;
      });
    }
  }

  function handleClose() {
    if (isSubmitting || isUploading) return;
    onClose();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateMovieForm(formData);

    if (Object.keys(validationErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...validationErrors }));
      return;
    }

    setIsSubmitting(true);
    setSubmitError('');

    try {
      let resolvedPosterUrl = formData.posterUrl.trim();

      if (selectedFile) {
        setIsUploading(true);
        const uploadResult = await uploadPoster(selectedFile);
        resolvedPosterUrl = uploadResult?.posterUrl || resolvedPosterUrl;
        setIsUploading(false);
      }

      const payload = {
        title: formData.title.trim(),
        releaseYear:
          formData.releaseYear !== '' ? Number(formData.releaseYear) : null,
        genre: formData.genre.trim(),
        duration: formData.duration !== '' ? Number(formData.duration) : null,
        director: formData.director.trim(),
        posterUrl: resolvedPosterUrl,
        movieUrl: formData.movieUrl.trim(),
        description: formData.description.trim(),
        status: formData.status || MOVIE_STATUS.PLANNED,
        rating:
          formData.rating !== null && formData.rating !== ''
            ? Number(formData.rating)
            : null,
        review: formData.review.trim(),
        isFavorite: Boolean(formData.isFavorite),
        watchedDate: formData.watchedDate ? formData.watchedDate : null,
      };

      const savedMovie = isEditing
        ? await updateMovie(activeMovie.id, payload)
        : await createMovie(payload);

      toast.success(
        isEditing
          ? `"${payload.title}" was updated.`
          : `"${payload.title}" was added to your collection.`,
        isEditing ? 'Movie updated' : 'Movie added'
      );

      onSuccess?.(savedMovie);
      onClose();
    } catch (error) {
      setIsUploading(false);
      setSubmitError(
        error?.message || 'Unable to save the movie. Please try again.'
      );
    } finally {
      setIsUploading(false);
      setIsSubmitting(false);
    }
  }

  const isWatched = formData.status === MOVIE_STATUS.WATCHED;
  const activePreviewSrc = previewUrl || formData.posterUrl.trim();
  const isBusy = isSubmitting || isUploading;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isEditing ? 'Edit movie' : 'Add movie'}
      subtitle={
        isEditing
          ? 'Update movie details, poster image, watch status, and personal review'
          : 'Add a movie to your personal watchlist and review log'
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-primary/50 bg-primary/15 px-3.5 py-3 text-sm text-main"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-primary"
              aria-hidden="true"
            />
            <span>{submitError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="movie-title"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Title <span className="text-primary">*</span>
            </label>
            <input
              id="movie-title"
              name="title"
              type="text"
              required
              aria-required="true"
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'movie-title-error' : undefined}
              value={formData.title}
              onChange={handleFieldChange}
              placeholder="e.g. Blade Runner 2049"
              className={getInputClass(Boolean(errors.title))}
            />
            {errors.title && (
              <p
                id="movie-title-error"
                className="mt-1 text-xs text-primary"
              >
                {errors.title}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="movie-releaseYear"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Release Year
            </label>
            <input
              id="movie-releaseYear"
              name="releaseYear"
              type="number"
              min="1888"
              max={new Date().getFullYear() + 5}
              aria-invalid={Boolean(errors.releaseYear)}
              aria-describedby={
                errors.releaseYear ? 'movie-releaseYear-error' : undefined
              }
              value={formData.releaseYear}
              onChange={handleFieldChange}
              placeholder="2017"
              className={getInputClass(Boolean(errors.releaseYear))}
            />
            {errors.releaseYear && (
              <p
                id="movie-releaseYear-error"
                className="mt-1 text-xs text-primary"
              >
                {errors.releaseYear}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="movie-duration"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Duration (minutes)
            </label>
            <input
              id="movie-duration"
              name="duration"
              type="number"
              min="1"
              aria-invalid={Boolean(errors.duration)}
              aria-describedby={
                errors.duration ? 'movie-duration-error' : undefined
              }
              value={formData.duration}
              onChange={handleFieldChange}
              placeholder="164"
              className={getInputClass(Boolean(errors.duration))}
            />
            {errors.duration && (
              <p
                id="movie-duration-error"
                className="mt-1 text-xs text-primary"
              >
                {errors.duration}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="movie-genre"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Genre
            </label>
            <input
              id="movie-genre"
              name="genre"
              type="text"
              value={formData.genre}
              onChange={handleFieldChange}
              placeholder="Sci-Fi, Drama"
              className={getInputClass(false)}
            />
          </div>

          <div>
            <label
              htmlFor="movie-director"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Director
            </label>
            <input
              id="movie-director"
              name="director"
              type="text"
              value={formData.director}
              onChange={handleFieldChange}
              placeholder="Denis Villeneuve"
              className={getInputClass(false)}
            />
          </div>

          <div>
            <label
              htmlFor="movie-status"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Status
            </label>
            <select
              id="movie-status"
              name="status"
              value={formData.status}
              onChange={handleFieldChange}
              className={getInputClass(false)}
            >
              {MOVIE_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="movie-movieUrl"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Movie URL (optional)
            </label>
            <div className="relative">
              <LinkIcon
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="movie-movieUrl"
                name="movieUrl"
                type="url"
                aria-invalid={Boolean(errors.movieUrl)}
                aria-describedby={
                  errors.movieUrl ? 'movie-movieUrl-error' : undefined
                }
                value={formData.movieUrl}
                onChange={handleFieldChange}
                placeholder="https://example.com/movie-or-trailer"
                className={`${getInputClass(Boolean(errors.movieUrl))} pl-10`}
              />
            </div>
            {errors.movieUrl && (
              <p
                id="movie-movieUrl-error"
                className="mt-1 text-xs text-primary"
              >
                {errors.movieUrl}
              </p>
            )}
          </div>

          {/* Poster Image Uploader + Optional URL Toggle */}
          <div className="sm:col-span-2">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                Movie Poster
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowUrlInput((prev) => !prev);
                  setErrors((prev) => {
                    const next = { ...prev };
                    delete next.poster;
                    return next;
                  });
                }}
                className="inline-flex items-center gap-1 rounded text-xs font-medium text-slate-400 transition-colors hover:text-main focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
              >
                <LinkIcon className="h-3 w-3" aria-hidden="true" />
                <span>
                  {showUrlInput
                    ? 'Upload image file instead'
                    : 'Or paste an image URL'}
                </span>
              </button>
            </div>

            <input
              ref={fileInputRef}
              id="movie-poster-file"
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={handleFileInputChange}
              className="sr-only"
              aria-label="Choose poster image file"
            />

            {showUrlInput ? (
              <div className="space-y-3 rounded-xl border border-white/10 bg-canvas p-3.5">
                <input
                  id="movie-posterUrl"
                  name="posterUrl"
                  type="url"
                  value={formData.posterUrl}
                  onChange={(e) => {
                    setSelectedFile(null);
                    handleFieldChange(e);
                  }}
                  placeholder="https://example.com/poster.jpg"
                  aria-label="Poster image URL"
                  className={getInputClass(false)}
                />
                {formData.posterUrl.trim() && (
                  <div className="flex items-center gap-3">
                    <div className="flex h-16 w-11 shrink-0 items-center justify-center overflow-hidden rounded-md border border-white/10 bg-surface">
                      {!previewError ? (
                        <img
                          src={formData.posterUrl.trim()}
                          alt="Poster URL preview"
                          onError={() => setPreviewError(true)}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Film className="h-4 w-4 text-slate-400" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs text-slate-300">
                        {previewError
                          ? 'Preview unavailable for this URL'
                          : 'External poster URL preview'}
                      </p>
                      <button
                        type="button"
                        onClick={handleRemovePoster}
                        className="mt-1 text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
                      >
                        Clear URL
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : activePreviewSrc ? (
              <div className="flex flex-col gap-3 rounded-xl border border-white/10 bg-surface/80 p-3.5 sm:flex-row sm:items-center">
                <div className="flex aspect-[2/3] w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-canvas">
                  {!previewError ? (
                    <img
                      src={activePreviewSrc}
                      alt="Selected poster preview"
                      onError={() => setPreviewError(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Film className="h-6 w-6 text-slate-400" aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <p className="truncate text-sm font-medium text-main">
                      {selectedFile
                        ? selectedFile.name
                        : 'Current movie poster'}
                    </p>
                    <p className="text-xs text-slate-400">
                      {selectedFile
                        ? `${formatFileSize(selectedFile.size)} • Ready to upload on save`
                        : activePreviewSrc}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isBusy}
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Change Image</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleRemovePoster}
                      disabled={isBusy}
                      className="text-primary hover:bg-primary/10 hover:text-primary"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                }}
                onDrop={handleDrop}
                aria-label="Upload poster image from your computer"
                className={`flex w-full cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] ${
                  isDragging
                    ? 'border-[#E50914] bg-[#E50914]/10'
                    : errors.poster
                      ? 'border-primary bg-surface/70'
                      : 'border-white/10 bg-surface/60 hover:border-[#E50914]/70 hover:bg-surface'
                }`}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-canvas text-primary">
                  <ImagePlus className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="mt-2.5 text-sm font-medium text-main">
                  Drag &amp; drop poster image, or{' '}
                  <span className="text-primary">click to browse</span>
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  JPEG, JPG, PNG, or WEBP up to 5MB
                </p>
              </button>
            )}

            {errors.poster && (
              <p role="alert" className="mt-1.5 text-xs text-primary">
                {errors.poster}
              </p>
            )}
          </div>

          {/* Watched Date shown prominently when status is WATCHED */}
          {isWatched && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 sm:col-span-2">
              <label
                htmlFor="movie-watchedDate"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-300"
              >
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Watched Date</span>
              </label>
              <input
                id="movie-watchedDate"
                name="watchedDate"
                type="date"
                value={formData.watchedDate}
                onChange={handleFieldChange}
                className={getInputClass(false)}
              />
            </div>
          )}

          <div className="sm:col-span-2">
            <span className="mb-1.5 block text-xs font-medium text-slate-400">
              Rating (1–10)
            </span>
            <div
              className={`rounded-lg border bg-canvas p-2.5 ${
                errors.rating ? 'border-primary' : 'border-white/10'
              }`}
            >
              <RatingStars
                interactive
                value={formData.rating}
                onChange={handleRatingChange}
              />
            </div>
            {errors.rating && (
              <p className="mt-1 text-xs text-primary">{errors.rating}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="movie-description"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Description
            </label>
            <textarea
              id="movie-description"
              name="description"
              rows={2}
              value={formData.description}
              onChange={handleFieldChange}
              placeholder="Brief synopsis..."
              className={getInputClass(false)}
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="movie-review"
              className="mb-1.5 block text-xs font-medium text-slate-400"
            >
              Personal Review
            </label>
            <textarea
              id="movie-review"
              name="review"
              rows={3}
              value={formData.review}
              onChange={handleFieldChange}
              placeholder="Your thoughts and review notes..."
              className={getInputClass(false)}
            />
          </div>

          {!isWatched && (
            <div className="sm:col-span-2">
              <label
                htmlFor="movie-watchedDate"
                className="mb-1.5 block text-xs font-medium text-slate-400"
              >
                Watched Date (optional)
              </label>
              <input
                id="movie-watchedDate"
                name="watchedDate"
                type="date"
                value={formData.watchedDate}
                onChange={handleFieldChange}
                className={getInputClass(false)}
              />
            </div>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-sm text-main">
          <input
            type="checkbox"
            name="isFavorite"
            checked={Boolean(formData.isFavorite)}
            onChange={handleFieldChange}
            className="h-4 w-4 rounded border-white/10 bg-canvas text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
          />
          <Heart
            className={`h-4 w-4 transition-colors duration-200 ${
              formData.isFavorite
                ? 'fill-primary text-primary'
                : 'text-slate-400'
            }`}
            aria-hidden="true"
          />
          <span>Mark as favorite</span>
        </label>

        <div className="flex items-center justify-end gap-3 border-t border-white/10 pt-4">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={isBusy}
          >
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isBusy}>
            {isUploading
              ? 'Uploading poster...'
              : isSubmitting
                ? 'Saving...'
                : isEditing
                  ? 'Save changes'
                  : 'Add movie'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
