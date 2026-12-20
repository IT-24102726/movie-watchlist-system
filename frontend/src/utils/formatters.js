/**
 * Formats a duration in minutes into a concise human-readable string (e.g., "2h 15m").
 * @param {number | string | null | undefined} minutes
 * @returns {string}
 */
export function formatDuration(minutes, fallback = '—') {
  const totalMinutes = Number(minutes);
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) {
    return fallback;
  }

  const hours = Math.floor(totalMinutes / 60);
  const mins = Math.round(totalMinutes % 60);

  if (hours === 0) {
    return `${mins}m`;
  }
  if (mins === 0) {
    return `${hours}h`;
  }
  return `${hours}h ${mins}m`;
}

/**
 * Formats total accumulated watch time into "Xh Ym" (always including hours and minutes, e.g. "0h 0m").
 * @param {number | string | null | undefined} minutes
 * @returns {string}
 */
export function formatWatchTime(minutes) {
  const totalMinutes = Number(minutes);
  if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) {
    return '0h 0m';
  }

  const hours = Math.floor(totalMinutes / 60);
  const mins = Math.round(totalMinutes % 60);
  return `${hours}h ${mins}m`;
}

/**
 * Formats an ISO or timestamp date value into a readable date string.
 * @param {string | number | Date | null | undefined} value
 * @param {string} [fallback]
 * @returns {string}
 */
export function formatDate(value, fallback = '—') {
  if (!value) {
    return fallback;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return fallback;
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

/**
 * Formats a 1-10 rating score with a safe fallback when unrated.
 * @param {number | string | null | undefined} rating
 * @returns {string}
 */
export function formatRating(rating) {
  const numeric = Number(rating);
  if (!Number.isFinite(numeric) || numeric < 1 || numeric > 10) {
    return 'Unrated';
  }
  return `${Number.isInteger(numeric) ? numeric : numeric.toFixed(1)}/10`;
}

/**
 * Safely returns trimmed text or a fallback string when empty/nullish.
 * @param {unknown} value
 * @param {string} [fallback]
 * @returns {string}
 */
export function safeText(value, fallback = '—') {
  if (value === null || value === undefined) {
    return fallback;
  }
  const text = String(value).trim();
  return text.length > 0 ? text : fallback;
}
