# StreamShelf 🎬

A full-stack movie and TV show tracking app. Search millions of titles, build a personal watchlist, and get personalized recommendations based on what you've watched.

**Built as a take-home project for Tubi's Associate SWE role.**

> All code in this repository was written solely by me.

---

## Live Demo

- **Frontend:** [coming soon]
- **Backend API:** [coming soon]

## Walkthrough Video

[Link to product walkthrough video]

---

## Features

- 🔍 **Search** — Real-time search across movies and TV shows via TMDB API with Redis caching
- 📋 **Watchlist** — Add content, track status (Want to Watch / Watching / Watched), and rate titles
- 🤖 **Recommendations** — Genre-based engine surfaces highly-rated unwatched content based on your history
- 🔐 **Auth** — JWT-based registration and login with bcrypt password hashing
- ⚡ **Caching** — Redis caches TMDB responses (5-min for searches, 24h for details) to reduce API calls and latency
- 🐳 **Containerized** — Full Docker Compose setup for one-command local development

---

## Architecture Overview

```
┌─────────────────┐     ┌──────────────────────────────────────┐
│                 │     │           Backend (Node/Express)       │
│  React Frontend │────▶│                                        │
│  (TypeScript)   │     │  /auth    /content   /watchlist        │
│                 │     │  /recommendations                      │
└─────────────────┘     └────────────┬─────────────┬────────────┘
                                     │             │
                              ┌──────▼──┐   ┌──────▼──────┐
                              │ Postgres │   │    Redis     │
                              │  (data)  │   │   (cache)    │
                              └─────────┘   └─────────────┘
                                                 │
                                          ┌──────▼──────┐
                                          │  TMDB API   │
                                          │  (external) │
                                          └─────────────┘
```

### Database Schema

Three core tables:

- **`users`** — Stores account credentials (email, username, bcrypt-hashed password)
- **`content`** — Local cache of TMDB data. Populated on-demand when users add content; uses `ON CONFLICT DO UPDATE` to keep data fresh. Genres stored as JSONB for flexible genre-based querying.
- **`watchlist`** — Join table between users and content, with status, rating, and notes. Unique constraint on `(user_id, content_id)` — one entry per user per title.

### Caching Strategy

Redis sits in front of all TMDB API calls:

| Cache Key | TTL | Reason |
|---|---|---|
| `tmdb:search:{query}:{page}` | 5 min | Search results are fairly stable short-term |
| `tmdb:details:{type}:{id}` | 24 hours | Content metadata rarely changes |
| `tmdb:trending:week` | 5 min | Weekly trending changes slowly |
| `recommendations:{userId}` | 10 min | Invalidated on watchlist mutations |

Cache invalidation on the recommendation key happens immediately when a user adds, updates, or removes a watchlist item — ensuring fresh results without serving stale data.

### Recommendation Engine

A SQL-based genre-matching approach:

1. Query the user's watched content and aggregate genre counts with `COUNT(*)` grouped by genre name
2. Take the top 3 genres
3. Surface unwatched content (not in user's watchlist) with `vote_average >= 7.0` matching those genres
4. De-duplicate by `tmdb_id` and return with a `reason` string

**Tradeoffs:** This approach is intentionally simple — it works well for smaller watchlists and is fully explainable. A collaborative filtering model would be more accurate at scale but requires significant infrastructure. The PostgreSQL `JSONB` genre column with a GIN index makes genre queries fast without needing a separate genres table.

### Auth Flow

1. Passwords are hashed with bcrypt (12 rounds) before storage — never stored in plaintext
2. On login, a signed JWT is issued with a 7-day expiry
3. Protected routes require a `Bearer` token in the `Authorization` header
4. The middleware verifies and decodes the token, attaching `userId` to the request object

---

## Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | React 18 + TypeScript | Component model, type safety, industry standard |
| Frontend bundler | Vite | Fast HMR, excellent DX |
| Backend | Node.js + Express + TypeScript | Familiar ecosystem, great for REST APIs |
| Database | PostgreSQL 15 | ACID compliance, JSONB for flexible genre data, strong ORM-free query capabilities |
| Cache | Redis 7 | Sub-millisecond reads, built-in TTL support |
| Auth | JWT + bcrypt | Stateless, scalable; bcrypt for secure password storage |
| Containerization | Docker + Docker Compose | Reproducible local dev environment |
| Logging | Winston | Structured JSON logs in production, pretty-printed in dev |
| Security | Helmet + express-rate-limit + CORS | Defense-in-depth: headers, rate limiting, origin restriction |
| External API | TMDB API | Free, comprehensive movie/TV metadata |

---

## Design Decisions & Tradeoffs

**Why PostgreSQL over a NoSQL DB?**
The data has clear relational structure (users → watchlist ← content). SQL gives us joins, constraints, and the JSONB type for the genres array — best of both worlds.

**Why not use an ORM?**
For a project this size, raw `pg` queries are more transparent, easier to reason about, and avoid the overhead of learning an ORM's query builder. The SQL is readable and co-located with the logic.

**Why Redis for caching and not in-memory?**
In-memory caching wouldn't survive server restarts and doesn't scale horizontally. Redis is the industry standard, and the Docker setup makes it trivial to add.

**Why store content locally instead of always calling TMDB?**
Reduces external API dependency, enables the recommendation engine to do efficient SQL queries against local data, and respects TMDB rate limits.

**Future Improvements**
- Paginated watchlist with infinite scroll
- User ratings feed / social features
- More sophisticated ML-based recommendations using watch history vectors
- OAuth login (Google, GitHub)
- Unit + integration tests with Jest and Supertest
- CI/CD pipeline with GitHub Actions

---

## Setup Instructions

### Prerequisites

- Node.js 20+
- Docker & Docker Compose
- A free [TMDB API key](https://www.themoviedb.org/settings/api)

### Option A: Docker Compose (recommended)

```bash
# 1. Clone the repo
git clone https://github.com/yourusername/streamshelf.git
cd streamshelf

# 2. Set your TMDB API key
cp .env.example .env
# Edit .env and add your TMDB_API_KEY

# 3. Start everything
docker-compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:4000
- Health check: http://localhost:4000/health

### Option B: Local Development

```bash
# Install all dependencies
npm run install:all

# Backend setup
cd backend
cp .env.example .env
# Edit .env with your database URL, Redis URL, TMDB key, and JWT secret

# Frontend setup
cd ../frontend
# Vite will proxy /api to localhost:4000 automatically

# Start both (from root)
npm run dev
```

Make sure PostgreSQL and Redis are running locally, then the DB will be initialized via `init.sql` on first connection.

---

## API Reference

### Auth
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | No | Register a new user |
| POST | `/api/auth/login` | No | Log in, receive JWT |
| GET | `/api/auth/me` | Yes | Get current user |

### Content
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/content/search?q=...` | No | Search TMDB (cached) |
| GET | `/api/content/trending` | No | Trending this week (cached) |
| GET | `/api/content/:mediaType/:tmdbId` | No | Content details |

### Watchlist
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/watchlist` | Yes | Get user's watchlist |
| POST | `/api/watchlist` | Yes | Add item |
| PATCH | `/api/watchlist/:id` | Yes | Update status/rating/notes |
| DELETE | `/api/watchlist/:id` | Yes | Remove item |

### Recommendations
| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/api/recommendations` | Yes | Genre-based recommendations |

---

## Project Structure

```
streamshelf/
├── docker-compose.yml
├── frontend/
│   ├── src/
│   │   ├── api/          # API client (fetch wrapper)
│   │   ├── components/   # Navbar, ContentCard
│   │   ├── context/      # AuthContext
│   │   ├── pages/        # Home, Search, Watchlist, Auth
│   │   └── types/        # Shared TypeScript types
│   └── Dockerfile
└── backend/
    ├── src/
    │   ├── controllers/  # Route handlers
    │   ├── db/           # pg pool + init.sql schema
    │   ├── middleware/    # auth, errorHandler
    │   ├── routes/       # Express routers
    │   └── services/     # tmdb, redis, logger, recommendations
    └── Dockerfile
```
