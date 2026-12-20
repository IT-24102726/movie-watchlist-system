const DEFAULT_API_BASE_URL = 'http://localhost:5000/api';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || DEFAULT_API_BASE_URL
).replace(/\/+$/, '');

/**
 * Normalized API error with HTTP status, code, and server payload details.
 */
export class ApiError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Builds an absolute endpoint URL with optional query string parameters.
 * @param {string} path
 * @param {Record<string, string | number | boolean | undefined | null>} [params]
 * @returns {string}
 */
function buildUrl(path, params) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);

  if (params && typeof params === 'object') {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

/**
 * Extracts a structured error message from non-2xx API responses.
 * @param {Response} response
 * @param {unknown} payload
 * @returns {ApiError}
 */
function parseErrorResponse(response, payload) {
  let message = `Request failed with status ${response.status}`;
  let code = `HTTP_${response.status}`;

  if (payload && typeof payload === 'object') {
    if (typeof payload.message === 'string' && payload.message.trim()) {
      message = payload.message;
    } else if (typeof payload.error === 'string' && payload.error.trim()) {
      message = payload.error;
    }
    if (typeof payload.code === 'string' && payload.code.trim()) {
      code = payload.code;
    }
  } else if (typeof payload === 'string' && payload.trim()) {
    message = payload;
  }

  return new ApiError(message, {
    status: response.status,
    code,
    details: payload ?? null,
  });
}

/**
 * Centralized fetch wrapper with JSON parsing and structured error handling.
 * @param {string} url
 * @param {RequestInit} [options]
 * @returns {Promise<any>}
 */
async function request(url, options = {}) {
  const { headers, body, ...restOptions } = options;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  let response;
  try {
    response = await fetch(url, {
      headers: {
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
        ...headers,
      },
      body,
      ...restOptions,
    });
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new ApiError('Request was cancelled.', {
        status: 0,
        code: 'ABORTED',
      });
    }
    throw new ApiError(
      'Unable to reach the local API server. Please ensure the backend is running.',
      {
        status: 0,
        code: 'NETWORK_ERROR',
        details: error?.message || null,
      }
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  let payload = null;
  if (response.status !== 204) {
    try {
      payload = isJson ? await response.json() : await response.text();
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    throw parseErrorResponse(response, payload);
  }

  return payload;
}

/**
 * GET /api/movies
 * @param {Record<string, string | number | boolean | undefined | null>} [params]
 * @param {{ signal?: AbortSignal }} [config]
 */
export function getMovies(params, config = {}) {
  return request(buildUrl('/movies', params), {
    method: 'GET',
    signal: config.signal,
  });
}

/**
 * GET /api/movies/:id
 * @param {string | number} id
 * @param {{ signal?: AbortSignal }} [config]
 */
export function getMovieById(id, config = {}) {
  if (id === undefined || id === null || id === '') {
    return Promise.reject(
      new ApiError('Movie ID is required.', {
        status: 400,
        code: 'INVALID_ID',
      })
    );
  }

  return request(buildUrl(`/movies/${encodeURIComponent(String(id))}`), {
    method: 'GET',
    signal: config.signal,
  });
}

/**
 * POST /api/movies
 * @param {Record<string, unknown>} data
 */
export function createMovie(data) {
  return request(buildUrl('/movies'), {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

/**
 * PUT /api/movies/:id
 * @param {string | number} id
 * @param {Record<string, unknown>} data
 */
export function updateMovie(id, data) {
  if (id === undefined || id === null || id === '') {
    return Promise.reject(
      new ApiError('Movie ID is required.', {
        status: 400,
        code: 'INVALID_ID',
      })
    );
  }

  return request(buildUrl(`/movies/${encodeURIComponent(String(id))}`), {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

/**
 * DELETE /api/movies/:id
 * @param {string | number} id
 */
export function deleteMovie(id) {
  if (id === undefined || id === null || id === '') {
    return Promise.reject(
      new ApiError('Movie ID is required.', {
        status: 400,
        code: 'INVALID_ID',
      })
    );
  }

  return request(buildUrl(`/movies/${encodeURIComponent(String(id))}`), {
    method: 'DELETE',
  });
}

/**
 * GET /api/statistics
 * @param {{ signal?: AbortSignal }} [config]
 */
export function getStatistics(config = {}) {
  return request(buildUrl('/statistics'), {
    method: 'GET',
    signal: config.signal,
  });
}

/**
 * POST /api/upload
 * Uploads a poster image file (JPEG/JPG/PNG/WEBP, max 5MB) and returns { posterUrl, filename }.
 * @param {File} file
 */
export function uploadPoster(file) {
  if (!file) {
    return Promise.reject(
      new ApiError('Please select an image file to upload.', {
        status: 400,
        code: 'NO_FILE',
      })
    );
  }

  const formData = new FormData();
  formData.append('poster', file);

  return request(buildUrl('/upload'), {
    method: 'POST',
    body: formData,
  });
}

/**
 * POST /api/agent/chat
 * Sends a prompt and optional chat history to NextReel Concierge.
 * @param {{ message: string, history?: Array<{ role: 'user' | 'model', text: string }> }} payload
 */
export function sendAgentChat({ message, history = [] }) {
  return request(buildUrl('/agent/chat'), {
    method: 'POST',
    body: JSON.stringify({ message, history }),
  });
}
