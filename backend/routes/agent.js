import { Router } from 'express';
import {
  GoogleGenAI,
  Type,
  createPartFromFunctionResponse,
} from '@google/genai';
import {
  computeStatistics,
  createNewMovie,
  queryMovies,
  updateMovieByIdOrTitle,
} from '../services/movieService.js';

const router = Router();

const SYSTEM_INSTRUCTION = `You are NextReel Concierge, a concise, friendly personal movie assistant for the NextReel watchlist app.

Greeting & Read Rules:
- For simple greetings like "hi" or "hello", reply with a short, warm 1-2 sentence greeting and ask how you can help. Do NOT dump movie recommendations or collection stats unless the user asks for them.
- Whenever the user asks about their movies, stats, or recommendations, always call getMovies and/or getStatistics first so your answer is grounded in their actual collection. Never claim a movie is in their collection unless it was returned by the tools.

Strict Human-in-the-Loop Write Approval:
- NEVER call addMovie or updateMovie when the user asks for recommendations, says "yes can you recommend", or replies casually to a suggestion.
- ONLY call addMovie or updateMovie when the user explicitly requests saving or modifying a specific movie (e.g., "add Jurassic Park", "yes, add that one", "mark Dune as watched").
- If you are unsure whether the user wants a movie saved or updated, ask clearly first before calling any write tool.
- Confirm clearly whenever you add or update a movie.

Multi-Movie Recommendation Format:
- Whenever the user asks for movie recommendations (whether from their collection or outside it), suggest 3 to 5 distinct movies—never just one movie.
- Format each pick cleanly using Markdown with the **Title** (Release Year) and a concise 1-line reason.
- At the end of every recommendation list, ask which specific title(s) they would like to add to their watchlist.`;

const TOOL_DECLARATIONS = [
  {
    name: 'getMovies',
    description:
      'Search and filter movies in the user collection stored in movies.json.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        search: {
          type: Type.STRING,
          description: 'Case-insensitive substring match against movie title.',
        },
        genre: {
          type: Type.STRING,
          description: 'Filter by genre name (e.g., Sci-Fi, Drama, Thriller).',
        },
        status: {
          type: Type.STRING,
          description: 'Filter by watch status: PLANNED, WATCHING, or WATCHED.',
        },
        minRating: {
          type: Type.NUMBER,
          description: 'Minimum rating on a 1 to 10 scale.',
        },
        favorite: {
          type: Type.BOOLEAN,
          description: 'Filter by favorite flag (true or false).',
        },
      },
    },
  },
  {
    name: 'getStatistics',
    description:
      'Get aggregate statistics about the movie collection including total movies, watched count, average rating, top genres, and total watch time.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'addMovie',
    description:
      'Validate and save a new movie to the user collection. Defaults status to PLANNED if omitted.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: 'Movie title (required).',
        },
        releaseYear: {
          type: Type.INTEGER,
          description: 'Release year (integer, e.g. 2010).',
        },
        genre: {
          type: Type.STRING,
          description: 'Comma-separated genres (e.g. "Sci-Fi, Thriller").',
        },
        director: {
          type: Type.STRING,
          description: 'Director name.',
        },
        duration: {
          type: Type.INTEGER,
          description: 'Runtime in minutes (positive integer).',
        },
        status: {
          type: Type.STRING,
          description: 'Watch status: PLANNED, WATCHING, or WATCHED. Defaults to PLANNED.',
        },
        rating: {
          type: Type.NUMBER,
          description: 'Optional rating from 1 to 10.',
        },
        description: {
          type: Type.STRING,
          description: 'Short synopsis of the movie.',
        },
        movieUrl: {
          type: Type.STRING,
          description: 'Optional external http:// or https:// link.',
        },
      },
      required: ['title'],
    },
  },
  {
    name: 'updateMovie',
    description:
      'Find an existing movie by id or title and update its status, rating, review, or favorite flag.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        id: {
          type: Type.STRING,
          description: 'Unique ID of the movie to update.',
        },
        title: {
          type: Type.STRING,
          description: 'Movie title used to locate the movie if id is unknown.',
        },
        status: {
          type: Type.STRING,
          description: 'New status: PLANNED, WATCHING, or WATCHED.',
        },
        rating: {
          type: Type.NUMBER,
          description: 'Updated rating from 1 to 10.',
        },
        review: {
          type: Type.STRING,
          description: 'Updated personal review text.',
        },
        isFavorite: {
          type: Type.BOOLEAN,
          description: 'Mark or unmark movie as favorite.',
        },
      },
    },
  },
];

function sanitizeHistory(history) {
  if (!Array.isArray(history)) return [];
  return history
    .filter(
      (item) =>
        item &&
        (item.role === 'user' || item.role === 'model') &&
        typeof item.text === 'string' &&
        item.text.trim().length > 0
    )
    .slice(-12)
    .map((item) => ({
      role: item.role,
      parts: [{ text: item.text.trim() }],
    }));
}

async function executeToolCall(call, actionsTaken) {
  const name = call.name;
  const args = call.args || {};

  if (name === 'getMovies') {
    const movies = await queryMovies(args);
    return {
      result: { count: movies.length, movies },
      mutated: false,
    };
  }

  if (name === 'getStatistics') {
    const stats = await computeStatistics();
    return {
      result: stats,
      mutated: false,
    };
  }

  if (name === 'addMovie') {
    const created = await createNewMovie({
      ...args,
      status: args.status || 'PLANNED',
    });
    const label =
      created.status === 'WATCHED'
        ? 'Added to Watched'
        : created.status === 'WATCHING'
          ? 'Added to Watching'
          : 'Added to Watchlist';

    actionsTaken.push({
      tool: 'addMovie',
      label,
      movieId: created.id,
      title: created.title,
    });

    return {
      result: { created },
      mutated: true,
    };
  }

  if (name === 'updateMovie') {
    const updated = await updateMovieByIdOrTitle(args);
    if (!updated) {
      return {
        result: {
          error: 'No matching movie found by that id or title.',
        },
        mutated: false,
      };
    }

    actionsTaken.push({
      tool: 'updateMovie',
      label: 'Updated movie',
      movieId: updated.id,
      title: updated.title,
    });

    return {
      result: { updated },
      mutated: true,
    };
  }

  return {
    result: { error: `Unknown tool: ${name}` },
    mutated: false,
  };
}

/**
 * POST /api/agent/chat
 * Body: { message: string, history?: Array<{ role: 'user' | 'model', text: string }> }
 */
router.post('/chat', async (req, res, next) => {
  try {
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey === 'your_key_here') {
      return res.status(503).json({
        error: 'GeminiNotConfigured',
        message:
          'NextReel Concierge is not configured yet. Add GEMINI_API_KEY to backend/.env and restart the backend server.',
      });
    }

    const userMessage =
      typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!userMessage) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'Please enter a message for NextReel Concierge.',
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const primaryModel = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const candidateModels = Array.from(
      new Set([primaryModel, 'gemini-3.5-flash-lite', 'gemini-4-hydrogen'])
    );

    const contents = [
      ...sanitizeHistory(req.body?.history),
      { role: 'user', parts: [{ text: userMessage }] },
    ];

    const actionsTaken = [];
    let updatedData = false;
    let replyText = '';

    async function generateWithFallback(requestContents) {
      let lastError;
      for (const candidate of candidateModels) {
        try {
          return await ai.models.generateContent({
            model: candidate,
            contents: requestContents,
            config: {
              systemInstruction: SYSTEM_INSTRUCTION,
              tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
            },
          });
        } catch (err) {
          lastError = err;
          const code = Number(err?.status || err?.statusCode || 0);
          if (code === 503 || code === 429 || code === 404) {
            continue;
          }
          throw err;
        }
      }
      throw lastError;
    }

    for (let step = 0; step < 6; step += 1) {
      const response = await generateWithFallback(contents);

      const functionCalls = response.functionCalls;
      if (functionCalls && functionCalls.length > 0) {
        const modelContent = response.candidates?.[0]?.content;
        if (modelContent) {
          contents.push(modelContent);
        }

        const functionResponseParts = [];
        for (const call of functionCalls) {
          try {
            const { result, mutated } = await executeToolCall(
              call,
              actionsTaken
            );
            if (mutated) {
              updatedData = true;
            }
            functionResponseParts.push(
              createPartFromFunctionResponse(
                call.id || '',
                call.name,
                result
              )
            );
          } catch (toolError) {
            functionResponseParts.push(
              createPartFromFunctionResponse(call.id || '', call.name, {
                error: toolError?.message || 'Tool execution failed.',
              })
            );
          }
        }

        contents.push({
          role: 'user',
          parts: functionResponseParts,
        });
        continue;
      }

      replyText = (response.text || '').trim();
      break;
    }

    if (!replyText) {
      replyText = updatedData
        ? 'Done! I updated your NextReel collection.'
        : 'I checked your collection, but could not generate a response. Please try rephrasing your question.';
    }

    return res.json({
      reply: replyText,
      actionsTaken,
      updatedData,
    });
  } catch (error) {
    const rawMessage = String(error?.message || '');
    const statusCode = Number(error?.status || error?.statusCode || 0);

    if (
      statusCode === 400 ||
      statusCode === 401 ||
      statusCode === 403 ||
      /api[_\s]?key/i.test(rawMessage)
    ) {
      return res.status(503).json({
        error: 'GeminiAuthError',
        message:
          'Unable to authenticate with Gemini. Please verify your GEMINI_API_KEY in backend/.env.',
      });
    }

    if (statusCode === 503 || statusCode === 429) {
      return res.status(503).json({
        error: 'GeminiBusy',
        message:
          'NextReel Concierge is experiencing high demand right now. Please try again in a few seconds.',
      });
    }

    return next(error);
  }
});

export default router;
