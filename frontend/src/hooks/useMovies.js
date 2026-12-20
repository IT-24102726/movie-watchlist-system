import { useCallback, useEffect, useRef, useState } from 'react';
import { getMovies, updateMovie } from '../api/movies';
import { useToast } from '../components/ui/Toast';
import { normalizeMoviesResponse } from '../utils/movieHelpers';
import { safeText } from '../utils/formatters';

/**
 * Shared movie collection hook handling fetching, AbortController cleanup,
 * refreshToken/event syncing, and optimistic favorite toggling.
 */
export function useMovies({
  params = {},
  refreshToken = 0,
  autoFetch = true,
  removeWhenUnfavorited = false,
} = {}) {
  const toast = useToast();
  const [movies, setMovies] = useState([]);
  const [isLoading, setIsLoading] = useState(autoFetch);
  const [error, setError] = useState('');
  const paramsKey = JSON.stringify(params);
  const latestParamsRef = useRef(params);
  latestParamsRef.current = params;

  const fetchMovies = useCallback(
    async (overrideParams = null, signal) => {
      setIsLoading(true);
      setError('');

      try {
        const query = overrideParams ?? latestParamsRef.current;
        const result = await getMovies(query, { signal });
        const list = normalizeMoviesResponse(result);
        setMovies(list);
        return list;
      } catch (err) {
        if (err?.code === 'ABORTED') {
          return [];
        }
        setError(err?.message || 'Failed to load movies.');
        return [];
      } finally {
        if (!signal?.aborted) {
          setIsLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!autoFetch) return undefined;

    const controller = new AbortController();
    fetchMovies(latestParamsRef.current, controller.signal);

    return () => controller.abort();
  }, [autoFetch, paramsKey, refreshToken, fetchMovies]);

  const toggleFavorite = useCallback(
    async (movie) => {
      if (!movie?.id) return;

      const nextFavorite = !movie.isFavorite;
      const movieTitle = safeText(movie.title, 'Movie');
      const previousMovies = movies;

      setMovies((prev) => {
        if (removeWhenUnfavorited && !nextFavorite) {
          return prev.filter((item) => item.id !== movie.id);
        }
        return prev.map((item) =>
          item.id === movie.id ? { ...item, isFavorite: nextFavorite } : item
        );
      });

      try {
        const updated = await updateMovie(movie.id, {
          ...movie,
          isFavorite: nextFavorite,
        });

        if (updated && typeof updated === 'object' && updated.id) {
          setMovies((prev) => {
            if (removeWhenUnfavorited && !updated.isFavorite) {
              return prev.filter((item) => item.id !== movie.id);
            }
            return prev.map((item) =>
              item.id === movie.id ? updated : item
            );
          });
        }

        toast.success(
          nextFavorite
            ? `Added "${movieTitle}" to favorites.`
            : `Removed "${movieTitle}" from favorites.`,
          nextFavorite ? 'Added to favorites' : 'Removed from favorites'
        );
      } catch (err) {
        setMovies(previousMovies);
        toast.error(
          err?.message || `Could not update favorite status for "${movieTitle}".`,
          'Update failed'
        );
      }
    },
    [movies, removeWhenUnfavorited, toast]
  );

  return {
    movies,
    setMovies,
    isLoading,
    error,
    refetch: () => fetchMovies(latestParamsRef.current),
    toggleFavorite,
  };
}
