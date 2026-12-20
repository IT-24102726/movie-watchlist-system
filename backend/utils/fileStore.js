import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_MOVIES_FILE = path.resolve(
  __dirname,
  '../data/movies.json'
);

let writeQueue = Promise.resolve();

/**
 * Ensures the JSON data file exists and contains a valid array.
 * @param {string} filePath
 * @returns {Promise<Array<Record<string, any>>>}
 */
async function readMoviesDirect(filePath = DEFAULT_MOVIES_FILE) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    if (!raw.trim()) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error('Movies storage file must contain a JSON array.');
    }
    return parsed;
  } catch (error) {
    if (error.code === 'ENOENT') {
      await writeMoviesAtomic([], filePath);
      return [];
    }
    throw error;
  }
}

/**
 * Atomically writes the movies array to disk via a temporary file + rename.
 * @param {Array<Record<string, any>>} movies
 * @param {string} filePath
 */
async function writeMoviesAtomic(movies, filePath = DEFAULT_MOVIES_FILE) {
  const dir = path.dirname(filePath);
  await fs.mkdir(dir, { recursive: true });

  const tempPath = `${filePath}.${process.pid}.${Date.now()}.${Math.random()
    .toString(36)
    .slice(2, 8)}.tmp`;

  const serialized = `${JSON.stringify(movies, null, 2)}\n`;

  try {
    await fs.writeFile(tempPath, serialized, 'utf8');
    await fs.rename(tempPath, filePath);
  } catch (error) {
    await fs.rm(tempPath, { force: true }).catch(() => {});
    throw error;
  }
}

/**
 * Reads all movies safely, waiting for any in-flight serialized write to settle.
 * @param {string} [filePath]
 * @returns {Promise<Array<Record<string, any>>>}
 */
export function readMovies(filePath = DEFAULT_MOVIES_FILE) {
  const task = writeQueue.then(() => readMoviesDirect(filePath));
  return task;
}

/**
 * Serializes a read-modify-write cycle using a promise queue and atomic file rename.
 * @template T
 * @param {(movies: Array<Record<string, any>>) => { movies?: Array<Record<string, any>>, result: T } | Promise<{ movies?: Array<Record<string, any>>, result: T }>} mutator
 * @param {string} [filePath]
 * @returns {Promise<T>}
 */
export function mutateMovies(mutator, filePath = DEFAULT_MOVIES_FILE) {
  const run = writeQueue.then(async () => {
    const currentMovies = await readMoviesDirect(filePath);
    const outcome = await mutator(currentMovies);

    if (outcome && Array.isArray(outcome.movies)) {
      await writeMoviesAtomic(outcome.movies, filePath);
    }

    return outcome?.result;
  });

  writeQueue = run.catch(() => {});
  return run;
}
