import crypto from 'node:crypto';
import { mutateMovies, readMovies } from '../utils/fileStore.js';
import { validateMoviePayload, ValidationError } from '../utils/validation.js';

const MONTH_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function parseGenreTokens(genreStr) {
  if (!genreStr || typeof genreStr !== 'string') return [];
  return genreStr
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function withMovieDefaults(movie) {
  if (!movie || typeof movie !== 'object') return movie;
  return {
    ...movie,
    movieUrl: movie.movieUrl ?? '',
  };
}

/**
 * Filters movies from local JSON storage using optional criteria.
 */
export async function queryMovies(filters = {}) {
  const movies = (await readMovies()).map(withMovieDefaults);
  const {
    search,
    genre,
    year,
    releaseYear,
    status,
    minRating,
    favorite,
    isFavorite,
  } = filters;

  const yearFilter = year ?? releaseYear;
  const favoriteFilter = favorite ?? isFavorite;

  return movies.filter((movie) => {
    if (search && String(search).trim()) {
      const needle = String(search).trim().toLowerCase();
      const title = String(movie.title || '').toLowerCase();
      if (!title.includes(needle)) {
        return false;
      }
    }

    if (genre && String(genre).trim()) {
      const needle = String(genre).trim().toLowerCase();
      const tokens = parseGenreTokens(movie.genre);
      const raw = String(movie.genre || '').toLowerCase();
      if (!tokens.includes(needle) && !raw.includes(needle)) {
        return false;
      }
    }

    if (yearFilter !== undefined && yearFilter !== '') {
      if (String(movie.releaseYear ?? '') !== String(yearFilter).trim()) {
        return false;
      }
    }

    if (
      status &&
      String(status).trim() &&
      String(status).toUpperCase() !== 'ALL'
    ) {
      if (
        String(movie.status || '').toUpperCase() !==
        String(status).trim().toUpperCase()
      ) {
        return false;
      }
    }

    if (minRating !== undefined && minRating !== '') {
      const min = Number(minRating);
      const rating = Number(movie.rating);
      if (!Number.isFinite(rating) || rating < min) {
        return false;
      }
    }

    if (favoriteFilter !== undefined && favoriteFilter !== '') {
      const expected =
        typeof favoriteFilter === 'boolean'
          ? favoriteFilter
          : String(favoriteFilter).toLowerCase() === 'true';
      if (Boolean(movie.isFavorite) !== expected) {
        return false;
      }
    }

    return true;
  });
}

export async function getMovieById(id) {
  const movies = await readMovies();
  const movie = movies.find((item) => String(item.id) === String(id));
  return movie ? withMovieDefaults(movie) : null;
}

export async function createNewMovie(payload) {
  const validated = validateMoviePayload(payload, { isUpdate: false });
  const newMovie = {
    id: crypto.randomUUID(),
    ...validated,
    addedDate: new Date().toISOString(),
  };

  return mutateMovies((movies) => ({
    movies: [newMovie, ...movies],
    result: newMovie,
  }));
}

export async function updateExistingMovie(targetId, payload) {
  return mutateMovies((movies) => {
    const index = movies.findIndex(
      (item) => String(item.id) === String(targetId)
    );
    if (index === -1) {
      return { result: null };
    }

    const existing = movies[index];
    const validated = validateMoviePayload(payload, {
      isUpdate: true,
      existingMovie: existing,
    });

    const updatedMovie = withMovieDefaults({
      ...existing,
      ...validated,
      id: existing.id,
      addedDate: existing.addedDate,
    });

    const nextMovies = [...movies];
    nextMovies[index] = updatedMovie;

    return {
      movies: nextMovies,
      result: updatedMovie,
    };
  });
}

/**
 * Updates a movie matched by ID or title (used by AI agent function calling).
 */
export async function updateMovieByIdOrTitle({ id, title, ...updates }) {
  const movies = await readMovies();
  let matched = null;

  if (id) {
    matched = movies.find((item) => String(item.id) === String(id));
  }

  if (!matched && title && String(title).trim()) {
    const needle = String(title).trim().toLowerCase();
    matched =
      movies.find((item) => String(item.title || '').toLowerCase() === needle) ||
      movies.find((item) =>
        String(item.title || '').toLowerCase().includes(needle)
      );
  }

  if (!matched) {
    return null;
  }

  const updatePayload = { ...updates };
  if (
    title &&
    String(title).trim() &&
    id &&
    String(matched.title || '').toLowerCase() !== String(title).trim().toLowerCase()
  ) {
    updatePayload.title = title;
  }

  if (Object.keys(updatePayload).length === 0) {
    throw new ValidationError('No update fields were provided.');
  }

  return updateExistingMovie(matched.id, updatePayload);
}

export async function deleteExistingMovie(targetId) {
  return mutateMovies((movies) => {
    const index = movies.findIndex(
      (item) => String(item.id) === String(targetId)
    );
    if (index === -1) {
      return { result: null };
    }

    const removed = movies[index];
    const nextMovies = movies.filter(
      (item) => String(item.id) !== String(targetId)
    );

    return {
      movies: nextMovies,
      result: removed,
    };
  });
}

export async function computeStatistics() {
  const movies = await readMovies();

  let plannedCount = 0;
  let watchingCount = 0;
  let watchedCount = 0;
  let totalWatchTimeMinutes = 0;
  let ratingSum = 0;
  let ratedCount = 0;

  const genreCounts = new Map();
  const monthlyCounts = new Map();

  for (const movie of movies) {
    if (movie.status === 'PLANNED') plannedCount += 1;
    else if (movie.status === 'WATCHING') watchingCount += 1;
    else if (movie.status === 'WATCHED') watchedCount += 1;

    if (movie.status === 'WATCHED') {
      const mins = Number(movie.duration);
      if (Number.isFinite(mins) && mins > 0) {
        totalWatchTimeMinutes += mins;
      }

      if (movie.watchedDate) {
        const parsedDate = new Date(movie.watchedDate);
        if (!Number.isNaN(parsedDate.getTime())) {
          const year = parsedDate.getUTCFullYear();
          const month = String(parsedDate.getUTCMonth() + 1).padStart(2, '0');
          const sortKey = `${year}-${month}`;
          const label = MONTH_FORMATTER.format(
            new Date(Date.UTC(year, parsedDate.getUTCMonth(), 1))
          );
          const current = monthlyCounts.get(sortKey) || {
            sortKey,
            month: label,
            count: 0,
          };
          current.count += 1;
          monthlyCounts.set(sortKey, current);
        }
      }
    }

    if (
      movie.rating !== null &&
      movie.rating !== undefined &&
      movie.rating !== '' &&
      Number.isFinite(Number(movie.rating))
    ) {
      ratingSum += Number(movie.rating);
      ratedCount += 1;
    }

    if (typeof movie.genre === 'string' && movie.genre.trim()) {
      const genres = movie.genre
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean);

      for (const genre of genres) {
        genreCounts.set(genre, (genreCounts.get(genre) || 0) + 1);
      }
    }
  }

  const totalMovies = movies.length;
  const watchlistCount = plannedCount + watchingCount;
  const averageRating =
    ratedCount > 0 ? Math.round((ratingSum / ratedCount) * 10) / 10 : null;

  const genreDistribution = Array.from(genreCounts.entries())
    .map(([genre, count]) => ({ genre, count }))
    .sort((a, b) => b.count - a.count || a.genre.localeCompare(b.genre));

  const monthlyActivity = Array.from(monthlyCounts.values())
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .map(({ month, count }) => ({ month, count }));

  return {
    totalMovies,
    watchedCount,
    watchlistCount,
    plannedCount,
    watchingCount,
    averageRating,
    totalWatchTimeMinutes,
    genreDistribution,
    monthlyActivity,
  };
}
