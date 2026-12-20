import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import moviesRouter from './routes/movies.js';
import statisticsRouter from './routes/statistics.js';
import uploadRouter, { UPLOADS_DIR } from './routes/upload.js';
import agentRouter from './routes/agent.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = (
  process.env.CORS_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173'
)
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  })
);

app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads') || UPLOADS_DIR));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'movie-watchlist-backend' });
});

app.use('/api/movies', moviesRouter);
app.use('/api/statistics', statisticsRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/agent', agentRouter);

// Unknown API route fallback
app.use('/api', (_req, res) => {
  res.status(404).json({
    error: 'Not found',
    message: 'The requested API endpoint does not exist.',
  });
});

// Centralized error handler
app.use((err, _req, res, _next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Invalid JSON',
      message: 'Request body contains malformed JSON.',
    });
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Poster image must be 5MB or smaller.'
        : err.message || 'Invalid file upload.';
    return res.status(400).json({
      error: 'UploadError',
      message,
    });
  }

  const status = err.status || 500;
  const message =
    status >= 500
      ? 'An unexpected server error occurred.'
      : err.message || 'Request failed.';

  if (status >= 500) {
    console.error('[Server Error]', err);
  }

  return res.status(status).json({
    error: err.name || 'ServerError',
    message,
  });
});

app.listen(PORT, () => {
  console.log(`Movie Watchlist API running on http://localhost:${PORT}`);
});
