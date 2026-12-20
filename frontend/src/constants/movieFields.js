export const MOVIE_STATUS = {
  PLANNED: 'PLANNED',
  WATCHING: 'WATCHING',
  WATCHED: 'WATCHED',
};

export const MOVIE_STATUS_OPTIONS = [
  { value: MOVIE_STATUS.PLANNED, label: 'Planned' },
  { value: MOVIE_STATUS.WATCHING, label: 'Watching' },
  { value: MOVIE_STATUS.WATCHED, label: 'Watched' },
];

export const RATING_MIN = 1;
export const RATING_MAX = 10;

export const MOVIE_FIELDS = [
  'id',
  'title',
  'releaseYear',
  'genre',
  'duration',
  'director',
  'posterUrl',
  'movieUrl',
  'description',
  'status',
  'rating',
  'review',
  'isFavorite',
  'addedDate',
  'watchedDate',
];

/**
 * Returns a strict camelCase movie payload template for forms and API requests.
 * @param {Partial<Record<string, unknown>>} [overrides]
 * @returns {Record<string, unknown>}
 */
export function createEmptyMoviePayload(overrides = {}) {
  return {
    id: null,
    title: '',
    releaseYear: '',
    genre: '',
    duration: '',
    director: '',
    posterUrl: '',
    movieUrl: '',
    description: '',
    status: MOVIE_STATUS.PLANNED,
    rating: null,
    review: '',
    isFavorite: false,
    addedDate: null,
    watchedDate: null,
    ...overrides,
  };
}
