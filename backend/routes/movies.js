import { Router } from 'express';
import {
  createNewMovie,
  deleteExistingMovie,
  getMovieById,
  queryMovies,
  updateExistingMovie,
} from '../services/movieService.js';

const router = Router();

/**
 * GET /api/movies
 */
router.get('/', async (req, res, next) => {
  try {
    const filtered = await queryMovies(req.query);
    res.json(filtered);
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/movies/:id
 */
router.get('/:id', async (req, res, next) => {
  try {
    const movie = await getMovieById(req.params.id);

    if (!movie) {
      return res.status(404).json({
        error: 'Movie not found',
        message: `Movie with id "${req.params.id}" was not found.`,
      });
    }

    return res.json(movie);
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/movies
 */
router.post('/', async (req, res, next) => {
  try {
    const created = await createNewMovie(req.body);
    return res.status(201).json(created);
  } catch (error) {
    return next(error);
  }
});

/**
 * PUT /api/movies/:id
 */
router.put('/:id', async (req, res, next) => {
  try {
    const updated = await updateExistingMovie(req.params.id, req.body);

    if (!updated) {
      return res.status(404).json({
        error: 'Movie not found',
        message: `Movie with id "${req.params.id}" was not found.`,
      });
    }

    return res.json(updated);
  } catch (error) {
    return next(error);
  }
});

/**
 * DELETE /api/movies/:id
 */
router.delete('/:id', async (req, res, next) => {
  try {
    const deletedMovie = await deleteExistingMovie(req.params.id);

    if (!deletedMovie) {
      return res.status(404).json({
        error: 'Movie not found',
        message: `Movie with id "${req.params.id}" was not found.`,
      });
    }

    return res.json({
      message: 'Movie deleted successfully.',
      id: deletedMovie.id,
    });
  } catch (error) {
    return next(error);
  }
});

export default router;
