import { Router } from 'express';
import { computeStatistics } from '../services/movieService.js';

const router = Router();

/**
 * GET /api/statistics
 */
router.get('/', async (_req, res, next) => {
  try {
    const stats = await computeStatistics();
    res.json(stats);
  } catch (error) {
    next(error);
  }
});

export default router;
