# NextReel — Personal Movie Watchlist & Review Management

**NextReel** is a single-user personal movie collection, watchlist, rating, and review manager built with a cinematic dark-mode React frontend and a lightweight Node.js + Express REST API backed by atomic local JSON storage.

> **Scope:** Personal single-user application — no authentication, no login page, no external database, no external movie metadata APIs (e.g., TMDB), and no streaming or payment integrations.

---

## Features

- **NextReel Branded Dark Shell**: Fixed `240px` desktop sidebar / collapsible mobile drawer featuring the **Next**`#F9FAFB` **Reel**`#E50914` brand mark, sticky translucent header with **Ask AI** and **+ Add movie** triggers, React `ErrorBoundary`, and global `Toast` notifications.
- **Dashboard (`/`)**: Summary KPI cards (Total Movies, Watched, Watchlist, `#FACC15` Average Rating), conditional *Currently Watching* row, and *Recently Added* poster grid.
- **All Movies (`/movies`)**: Debounced title search, filters for `genre`, `releaseYear`, `status` (`PLANNED` | `WATCHING` | `WATCHED`), and minimum `rating` (`1–10`), reusable `SortDropdown` (`Newest Added`, `Highest Rated`, `Release Year (Newest)`, `Title (A–Z)`), and instant optimistic favorite toggles.
- **Watchlist (`/watchlist`)**: Dedicated queue for `PLANNED` and `WATCHING` titles with a segmented `All` / `Planned` / `Watching` filter toggle.
- **Watched (`/watched`)**: Completed films sorted newest first by `watchedDate` with completion dates and ratings.
- **Favorites (`/favorites`)**: Curated list of titles marked `isFavorite: true` with instant unfavorite removal.
- **Movie Details (`/movies/:id`)**: Two-column layout with `aspect-[2/3]` poster (plus gradient fallback on missing/broken URLs), prominent `#E50914` **Open Movie Link** button below the synopsis when `movieUrl` is set, quick status switcher, favorite toggle, interactive `1–10` star rating picker, inline personal review editor, edit modal, and muted-red delete confirmation dialog.
- **Local Poster Image Uploads & Optional `movieUrl`**: Drag-and-drop / click-to-browse image uploader in `AddEditMovieModal` supporting `JPEG`, `JPG`, `PNG`, and `WEBP` up to `5MB` (served statically from `/uploads`), an optional **"Or paste an image URL"** toggle, and an optional validated `movieUrl` (`http://` / `https://`) field for trailers or official movie pages.
- **Statistics (`/statistics`)**: KPI metrics (including formatted total watch time), status breakdown bar, Recharts Genre Distribution donut chart, and Monthly Viewing Activity bar chart.
- **NextReel Concierge AI Assistant (`Ctrl + K` / `Cmd + K` or Header `Ask AI`)**: Right-docked slide-over chat drawer powered by Google Gemini function calling (`@google/genai`), Markdown-formatted responses (`react-markdown`), clickable starter chips, multi-movie (`3–5`) recommendation formatting, and strict human-in-the-loop approval before calling `addMovie` or `updateMovie`.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, React Router 7, Recharts, Lucide React, `react-markdown` (`Inter` font) |
| **Backend** | Node.js (ESM), Express.js, CORS, dotenv, Multer, `@google/genai` |
| **Storage** | Atomic local JSON file storage (`backend/data/movies.json`) via serialized write queue + temp-file rename; uploaded poster images in `backend/uploads/` |

---

## Folder Structure

```text
movieproject/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── postman_collection.json
│   ├── server.js
│   ├── data/
│   │   └── movies.json
│   ├── routes/
│   │   ├── agent.js
│   │   ├── movies.js
│   │   ├── statistics.js
│   │   └── upload.js
│   ├── services/
│   │   └── movieService.js
│   ├── uploads/
│   └── utils/
│       ├── fileStore.js
│       └── validation.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── api/
        │   └── movies.js
        ├── components/
        │   ├── layout/
        │   │   ├── AppLayout.jsx
        │   │   ├── Header.jsx
        │   │   └── Sidebar.jsx
        │   ├── movies/
        │   │   ├── AddEditMovieModal.jsx
        │   │   ├── ConfirmDeleteModal.jsx
        │   │   ├── MovieCard.jsx
        │   │   ├── RatingStars.jsx
        │   │   ├── SortDropdown.jsx
        │   │   └── StatusBadge.jsx
        │   └── ui/
        │       ├── AiAssistantDrawer.jsx
        │       ├── Badge.jsx
        │       ├── Button.jsx
        │       ├── EmptyState.jsx
        │       ├── ErrorBanner.jsx
        │       ├── ErrorBoundary.jsx
        │       ├── Modal.jsx
        │       ├── Skeleton.jsx
        │       └── Toast.jsx
        ├── constants/
        │   ├── movieFields.js
        │   └── navigation.js
        ├── hooks/
        │   └── useMovies.js
        ├── pages/
        │   ├── AllMoviesPage.jsx
        │   ├── DashboardPage.jsx
        │   ├── FavoritesPage.jsx
        │   ├── MovieDetailsPage.jsx
        │   ├── NotFound.jsx
        │   ├── StatisticsPage.jsx
        │   ├── WatchedPage.jsx
        │   └── WatchlistPage.jsx
        └── utils/
            ├── formatters.js
            └── movieHelpers.js
```

---

## Local Setup & Run Instructions

### Prerequisites
- Node.js `v20+` and `npm`

### 1. Start the Backend API (`http://localhost:5000`)

```bash
cd backend
npm install
# Copy .env.example to .env and add your GEMINI_API_KEY to enable NextReel Concierge
npm run dev
```

Default `backend/.env.example`:
```env
PORT=5000
CORS_ORIGIN=http://localhost:5173
GEMINI_API_KEY=your_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

> **Note:** The backend runs cleanly even without `GEMINI_API_KEY` set—`POST /api/agent/chat` returns a friendly `503` setup message while all movie CRUD, poster upload, and statistics endpoints operate normally. Never expose `GEMINI_API_KEY` to `frontend/`.

### 2. Start the Frontend App (`http://localhost:5173`)

In a second terminal:

```bash
cd frontend
npm install
# Optional: copy .env.example to .env to customize VITE_API_URL
npm run dev
```

Default `frontend/.env.example`:
```env
VITE_API_URL=http://localhost:5000/api
```

Open **`http://localhost:5173`** in your browser.

---

## REST API Reference

Base URL: `http://localhost:5000/api` (uploaded posters served statically at `http://localhost:5000/uploads/<filename>`)

| Method | Endpoint | Query / Body Parameters | Request / Behavior | Status Codes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | — | Service health check | `200 OK` |
| `GET` | `/api/movies` | `search`, `genre`, `year` (or `releaseYear`), `status` (`PLANNED` \| `WATCHING` \| `WATCHED`), `minRating`, `favorite` (`true`/`false`) | Returns filtered array of camelCase movie objects | `200 OK` |
| `GET` | `/api/movies/:id` | — | Returns a single movie by `id` | `200 OK`, `404 Not Found` |
| `POST` | `/api/movies` | JSON body (`title` required, optional `movieUrl` validated as `http(s)://`) | Validates camelCase payload, generates `id` and `addedDate`, auto-sets `watchedDate` if `WATCHED`, saves atomically | `201 Created`, `400 Bad Request` |
| `PUT` | `/api/movies/:id` | JSON body | Validates updates, auto-sets `watchedDate` when changed to `WATCHED` (if empty) and clears it when reverted to `PLANNED`, saves atomically | `200 OK`, `400 Bad Request`, `404 Not Found` |
| `DELETE` | `/api/movies/:id` | — | Deletes movie atomically from `movies.json` | `200 OK`, `404 Not Found` |
| `GET` | `/api/statistics` | — | Returns `totalMovies`, `watchedCount`, `watchlistCount`, `plannedCount`, `watchingCount`, `averageRating`, `totalWatchTimeMinutes`, `genreDistribution`, and `monthlyActivity` | `200 OK` |
| `POST` | `/api/upload` | `multipart/form-data` field `poster` (`.jpg`, `.jpeg`, `.png`, `.webp`, max `5MB`) | Saves poster to `backend/uploads/` with unique sanitized filename and returns `{ posterUrl, filename }` | `201 Created`, `400 Bad Request` |
| `POST` | `/api/agent/chat` | JSON body `{ message, history }` | Runs NextReel Concierge (`@google/genai`) with tools (`getMovies`, `getStatistics`, `addMovie`, `updateMovie`), returning `{ reply, actionsTaken, updatedData }` | `200 OK`, `400 Bad Request`, `503 Service Unavailable` |

### Movie Data Model (`camelCase`)

```json
{
  "id": "b7f1e1a2-9c44-4d3a-9e77-101000000001",
  "title": "Blade Runner 2049",
  "releaseYear": 2017,
  "genre": "Sci-Fi, Drama",
  "duration": 164,
  "director": "Denis Villeneuve",
  "posterUrl": "http://localhost:5000/uploads/1797575781851-blade-runner.jpg",
  "movieUrl": "https://www.imdb.com/title/tt1856101/",
  "description": "Young Blade Runner K's discovery of a long-buried secret...",
  "status": "WATCHED",
  "rating": 9,
  "review": "Breathtaking cinematography...",
  "isFavorite": true,
  "addedDate": "2026-08-12T18:30:00.000Z",
  "watchedDate": "2026-08-15T20:00:00.000Z"
}
```

### Quick `curl` Examples (or import `backend/postman_collection.json`)

```bash
# List & filter movies
curl "http://localhost:5000/api/movies?status=WATCHED&minRating=9"

# Upload a local poster image
curl -X POST http://localhost:5000/api/upload \
  -F "poster=@/path/to/poster.jpg"

# Create a movie
curl -X POST http://localhost:5000/api/movies \
  -H "Content-Type: application/json" \
  -d '{"title":"Interstellar","releaseYear":2014,"genre":"Sci-Fi, Adventure","duration":169,"director":"Christopher Nolan","movieUrl":"https://www.imdb.com/title/tt0816692/","status":"PLANNED"}'

# Update a movie (replace <ID>)
curl -X PUT http://localhost:5000/api/movies/<ID> \
  -H "Content-Type: application/json" \
  -d '{"status":"WATCHED","rating":10,"review":"Monumental sci-fi epic.","isFavorite":true}'

# Get statistics
curl http://localhost:5000/api/statistics

# Chat with NextReel Concierge
curl -X POST http://localhost:5000/api/agent/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"What should I watch tonight?","history":[]}'

# Delete a movie
curl -X DELETE http://localhost:5000/api/movies/<ID>
```

---

## API & Functional Test Results

| Test Case | Endpoint / Check | Expected Outcome | Observed Result |
| --- | --- | --- | --- |
| Frontend dev server & CORS | `GET http://localhost:5173/` & `OPTIONS/GET /api/movies` (`Origin: http://localhost:5173`) | `200`/`204` with `Access-Control-Allow-Origin: http://localhost:5173` | Passed |
| List & filter movies | `GET /api/movies` (`search`, `genre`, `year`, `status`, `minRating`, `favorite`) | Returns seeded movies and exact filtered subsets | Passed |
| Single movie & 404 | `GET /api/movies/:id` (valid & missing ID) | `200 OK` on valid ID, `404 Not Found` on missing ID | Passed |
| Validation errors | `POST /api/movies` / `PUT` (blank `title`, `rating: 0/11`, invalid `status`, `releaseYear: 1800/9999`, invalid `movieUrl`) | `400 Bad Request` with JSON error message | Passed |
| Create & `movieUrl` | `POST /api/movies` (valid `movieUrl` and blank `movieUrl`) | `201 Created` with generated `id`, `addedDate`, `watchedDate: null`, and persisted `movieUrl` | Passed |
| Update & `watchedDate` rule | `PUT /api/movies/:id` (`PLANNED` → `WATCHED` → `PLANNED`) | Auto-populates `watchedDate` on `WATCHED`, clears to `null` on `PLANNED`, saves rating/review/favorite | Passed |
| Poster upload & static serving | `POST /api/upload` (`.png`/`.jpg` vs `.txt` & `>5MB`) + `GET /uploads/<filename>` | `201 Created` for valid images, `400` for invalid types/oversize, `200 OK` static file serving after restart | Passed |
| Restart persistence | Stop and restart `node server.js`, then `GET /api/movies/:id` | Created/updated records and uploaded posters persist across restarts | Passed |
| Delete movie | `DELETE /api/movies/:id` (1st and 2nd call) | `200 OK` on delete, `404 Not Found` on repeat delete | Passed |
| Statistics aggregation | `GET /api/statistics` | Accurate `totalMovies`, `watchedCount`, `watchlistCount`, `averageRating`, `totalWatchTimeMinutes`, `genreDistribution`, and `monthlyActivity` | Passed |
| NextReel Concierge AI | `POST /api/agent/chat` (missing key `503`, greeting, multi-movie recommendation HITL check, live `addMovie`/`updateMovie` tool calls) | Graceful `503` without key; 3–5 picks with `updatedData: false` on recommendation prompts; atomic writes on explicit approval | Passed |
| Production bundle | `npm run build` inside `frontend/` | Clean Vite build (`2392` modules transformed) with zero errors or warnings | Passed |

---

## Testing & Screenshot Evidence

Full UI, API, responsiveness, and AI assistant verification screenshots are documented in [Dulaksha Nirwan-Screenshot Evidence-A2.pdf](./Dulaksha%20Nirwan-Screenshot%20Evidence-A2.pdf):

1. **Dashboard**: Main NextReel dashboard showing summary KPI cards (`Total Movies`, `Watched`, `Watchlist`, `Average Rating`), Currently Watching, and Recently Added movie grids.
2. **Add Movie & Local Poster Upload (`HTTP 201 Created`)**: Modal populated with movie metadata, optional external `movieUrl`, and a locally uploaded poster image.
3. **Validation Error Handling (`HTTP 400 Bad Request`)**: Inline validation feedback preventing invalid or missing movie entries.
4. **Search, Filter, Sort & Movie Grid**: All Movies view demonstrating real-time title search, multi-criteria filtering (`genre`, `releaseYear`, `rating`, `status`), and custom sorting (`SortDropdown`).
5. **Statistics & Viewing Analytics**: Genre distribution donut chart, status breakdown, monthly viewing activity chart, and total watch time calculated from watched movies.
6. **Mobile Responsive View (`375px`)**: Responsive single-column summary cards, collapsed hamburger menu, and two-column movie grid with zero horizontal overflow.
7. **NextReel Concierge AI Assistant (Self-Study / Value-Added Feature)**: Gemini-powered chat drawer answering natural-language watchlist queries, giving multi-movie recommendations, and enforcing human-in-the-loop confirmation before adding or updating watchlist items.
