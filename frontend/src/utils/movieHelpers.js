/**
 * Normalizes API list responses across array or wrapped payload formats.
 * @param {unknown} payload
 * @returns {Array<Record<string, any>>}
 */
export function normalizeMoviesResponse(payload) {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (payload && typeof payload === 'object') {
    if (Array.isArray(payload.movies)) return payload.movies;
    if (Array.isArray(payload.data)) return payload.data;
    if (Array.isArray(payload.items)) return payload.items;
  }
  return [];
}

/**
 * Parses a timestamp safely for sorting; returns 0 when missing or invalid.
 * @param {string | number | Date | null | undefined} value
 * @returns {number}
 */
export function toTimestamp(value) {
  if (!value) return 0;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Sorts movies newest-first by a primary date field with secondary fallback.
 * @param {Array<Record<string, any>>} movies
 * @param {string} primaryField
 * @param {string} [fallbackField]
 * @returns {Array<Record<string, any>>}
 */
export function sortMoviesByDateDesc(
  movies,
  primaryField = 'addedDate',
  fallbackField = 'addedDate'
) {
  return [...movies].sort((a, b) => {
    const timeA = toTimestamp(a?.[primaryField]) || toTimestamp(a?.[fallbackField]);
    const timeB = toTimestamp(b?.[primaryField]) || toTimestamp(b?.[fallbackField]);
    return timeB - timeA;
  });
}

/**
 * Splits a movie's genre string into trimmed unique genre tokens.
 * @param {string | null | undefined} genreValue
 * @returns {string[]}
 */
export function extractGenreTokens(genreValue) {
  if (!genreValue || typeof genreValue !== 'string') {
    return [];
  }
  return genreValue
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

/**
 * Computes dashboard fallback metrics when /api/statistics is unavailable or partial.
 * @param {Array<Record<string, any>>} movies
 * @param {Record<string, any> | null} stats
 */
export function deriveDashboardMetrics(movies, stats) {
  const totalMovies =
    typeof stats?.totalMovies === 'number' ? stats.totalMovies : movies.length;

  const watchedMovies = movies.filter((m) => m.status === 'WATCHED');
  const watchlistMovies = movies.filter(
    (m) => m.status === 'PLANNED' || m.status === 'WATCHING'
  );

  const watchedCount =
    typeof stats?.watchedCount === 'number'
      ? stats.watchedCount
      : watchedMovies.length;

  const watchlistCount =
    typeof stats?.watchlistCount === 'number'
      ? stats.watchlistCount
      : watchlistMovies.length;

  let averageRating =
    typeof stats?.averageRating === 'number' ? stats.averageRating : null;

  if (averageRating === null) {
    const rated = movies.filter(
      (m) =>
        m.rating !== null &&
        m.rating !== undefined &&
        m.rating !== '' &&
        Number.isFinite(Number(m.rating)) &&
        Number(m.rating) >= 1
    );
    if (rated.length > 0) {
      const sum = rated.reduce((acc, m) => acc + Number(m.rating), 0);
      averageRating = sum / rated.length;
    }
  }

  return {
    totalMovies,
    watchedCount,
    watchlistCount,
    averageRating,
  };
}
