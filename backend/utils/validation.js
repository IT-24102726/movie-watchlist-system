export const VALID_STATUSES = ['PLANNED', 'WATCHING', 'WATCHED'];

export class ValidationError extends Error {
  constructor(message, details = null) {
    super(message);
    this.name = 'ValidationError';
    this.status = 400;
    this.details = details;
  }
}

function isEmpty(value) {
  return value === undefined || value === null || value === '';
}

function normalizeOptionalString(value) {
  if (value === undefined || value === null) {
    return '';
  }
  return String(value).trim();
}

function parseOptionalDate(value, fieldName) {
  if (isEmpty(value)) {
    return null;
  }
  const str = String(value).trim();
  const timestamp = Date.parse(str);
  if (Number.isNaN(timestamp)) {
    throw new ValidationError(`${fieldName} must be a valid date string.`);
  }
  return new Date(timestamp).toISOString();
}

function parseOptionalHttpUrl(value, fieldName) {
  if (isEmpty(value)) {
    return '';
  }
  if (typeof value !== 'string') {
    throw new ValidationError(`${fieldName} must be a URL string.`);
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return '';
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ValidationError(
      `${fieldName} must be a valid URL starting with http:// or https://.`
    );
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ValidationError(
      `${fieldName} must start with http:// or https://.`
    );
  }

  return trimmed;
}

/**
 * Validates and normalizes incoming camelCase movie payloads for create and update.
 * Enforces strict types, bounds, and automatic watchedDate transitions.
 *
 * @param {Record<string, any>} body
 * @param {{ isUpdate?: boolean, existingMovie?: Record<string, any> | null }} [options]
 * @returns {Record<string, any>}
 */
export function validateMoviePayload(
  body,
  { isUpdate = false, existingMovie = null } = {}
) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ValidationError('Request body must be a JSON object.');
  }

  const maxYear = new Date().getFullYear() + 5;

  // Title validation
  let title;
  if ('title' in body) {
    if (typeof body.title !== 'string' || !body.title.trim()) {
      throw new ValidationError('Title is required and must be a non-empty string.');
    }
    title = body.title.trim();
  } else if (isUpdate && existingMovie?.title) {
    title = existingMovie.title;
  } else {
    throw new ValidationError('Title is required.');
  }

  // Release year validation
  let releaseYear = isUpdate ? existingMovie?.releaseYear ?? null : null;
  if ('releaseYear' in body) {
    if (isEmpty(body.releaseYear)) {
      releaseYear = null;
    } else {
      const parsedYear = Number(body.releaseYear);
      if (!Number.isInteger(parsedYear) || parsedYear < 1888 || parsedYear > maxYear) {
        throw new ValidationError(
          `releaseYear must be an integer between 1888 and ${maxYear}.`
        );
      }
      releaseYear = parsedYear;
    }
  }

  // Duration validation (optional positive integer in minutes)
  let duration = isUpdate ? existingMovie?.duration ?? null : null;
  if ('duration' in body) {
    if (isEmpty(body.duration)) {
      duration = null;
    } else {
      const parsedDuration = Number(body.duration);
      if (!Number.isInteger(parsedDuration) || parsedDuration <= 0) {
        throw new ValidationError(
          'duration must be a positive whole number in minutes.'
        );
      }
      duration = parsedDuration;
    }
  }

  // Status validation
  let status = isUpdate ? existingMovie?.status || 'PLANNED' : 'PLANNED';
  if ('status' in body && body.status !== undefined) {
    const normalizedStatus = String(body.status).trim().toUpperCase();
    if (!VALID_STATUSES.includes(normalizedStatus)) {
      throw new ValidationError(
        `status must be one of: ${VALID_STATUSES.join(', ')}.`
      );
    }
    status = normalizedStatus;
  }

  // Rating validation (optional number 1-10)
  let rating = isUpdate ? existingMovie?.rating ?? null : null;
  if ('rating' in body) {
    if (isEmpty(body.rating)) {
      rating = null;
    } else {
      const parsedRating = Number(body.rating);
      if (!Number.isFinite(parsedRating) || parsedRating < 1 || parsedRating > 10) {
        throw new ValidationError('rating must be a number between 1 and 10.');
      }
      rating = parsedRating;
    }
  }

  // Favorite boolean
  let isFavorite = isUpdate ? Boolean(existingMovie?.isFavorite) : false;
  if ('isFavorite' in body) {
    if (typeof body.isFavorite === 'boolean') {
      isFavorite = body.isFavorite;
    } else if (body.isFavorite === 'true' || body.isFavorite === 'false') {
      isFavorite = body.isFavorite === 'true';
    } else {
      throw new ValidationError('isFavorite must be a boolean.');
    }
  }

  // Optional strings
  const genre =
    'genre' in body
      ? normalizeOptionalString(body.genre)
      : existingMovie?.genre ?? '';
  const director =
    'director' in body
      ? normalizeOptionalString(body.director)
      : existingMovie?.director ?? '';
  const posterUrl =
    'posterUrl' in body
      ? normalizeOptionalString(body.posterUrl)
      : existingMovie?.posterUrl ?? '';
  let movieUrl = isUpdate ? existingMovie?.movieUrl ?? '' : '';
  if ('movieUrl' in body) {
    movieUrl = parseOptionalHttpUrl(body.movieUrl, 'movieUrl');
  }
  const description =
    'description' in body
      ? normalizeOptionalString(body.description)
      : existingMovie?.description ?? '';
  const review =
    'review' in body
      ? normalizeOptionalString(body.review)
      : existingMovie?.review ?? '';

  // watchedDate automatic transitions
  let watchedDate = isUpdate ? existingMovie?.watchedDate ?? null : null;
  if ('watchedDate' in body) {
    watchedDate = parseOptionalDate(body.watchedDate, 'watchedDate');
  }

  if (status === 'WATCHED' && !watchedDate) {
    watchedDate = new Date().toISOString();
  } else if (status === 'PLANNED') {
    watchedDate = null;
  }

  return {
    title,
    releaseYear,
    genre,
    duration,
    director,
    posterUrl,
    movieUrl,
    description,
    status,
    rating,
    review,
    isFavorite,
    watchedDate,
  };
}
