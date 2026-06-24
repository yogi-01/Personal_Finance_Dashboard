# Personal Finance Dashboard

A full-stack personal finance application with AI-powered transaction categorization and spending insights. Built with Django REST Framework, PostgreSQL, Redis caching, and a React/TypeScript frontend.

## Features

- **Authentication** — Email/password registration and login with JWT via SimpleJWT
- **Accounts** — Create and manage multiple bank accounts (checking, savings, credit card) with automatic balance tracking
- **Transactions** — Log income and expenses; balance updates automatically on every transaction
- **AI Categorization** — Transaction descriptions are sent to LLaMA 3.1 via Groq API on creation; the model assigns the best matching category automatically — handles merchant codes like "WHOLEFDS MKT" and "AMZN MKTP" that keyword matching fails on
- **Redis Caching** — Summary and monthly aggregation endpoints are cached for 5 minutes; cache is invalidated automatically when new transactions are added
- **Spending Insights** — On-demand AI analysis of your last 50 transactions, returning a 3-4 sentence natural language summary of spending patterns and suggestions
- **Charts** — Monthly expense line chart and category breakdown with progress bars powered by Recharts
- **Automated Tests** — 16 pytest tests covering auth, account scoping, transaction CRUD, balance updates, filtering, and AI categorization

## Tech Stack

| Layer | Technology |
|---|---|
| Backend framework | Django 5 + Django REST Framework |
| Auth | djangorestframework-simplejwt (JWT) |
| Database | PostgreSQL |
| Caching | Redis + django-redis |
| AI | Groq API (LLaMA 3.1 8B) |
| Frontend | React, TypeScript, Vite |
| Charts | Recharts |
| HTTP client | Axios |
| Testing | pytest, pytest-django |
| Local environment | Docker / Docker Compose |
| Dependency management | uv (backend), npm (frontend) |

## Architecture
React Frontend (Vite, port 5173)

↓ HTTP / Axios

Django REST Framework (port 8000)

↓

PostgreSQL (port 5434) ← primary data store

Redis (port 6380)      ← aggregation cache

Groq API               ← AI categorization + insights

**Cache invalidation flow:** When a new transaction is created, `cache.delete(f"summary_{user.id}")` and `cache.delete(f"monthly_{user.id}")` run immediately, ensuring the dashboard shows fresh data on the next load. Subsequent loads within 5 minutes are served from Redis, avoiding repeated aggregation queries.

## Data Model

- **User** — extends Django's AbstractUser, uses email as the login field
- **Account** — belongs to a User; type is one of checking/savings/credit; balance auto-updated on each transaction
- **Category** — user-owned, with a hex color for chart rendering; unique per user by name
- **Transaction** — belongs to Account and optionally a Category; stores `ai_categorized` flag to track whether the category was AI-assigned or manually selected

## Getting Started

### Prerequisites
- Python 3.11+, [uv](https://docs.astral.sh/uv/)
- Node.js + npm
- Docker Desktop
- Groq API key (free at [console.groq.com](https://console.groq.com))

### Backend Setup

1. Install dependencies:
```bash
   uv sync
```

2. Start PostgreSQL and Redis:
```bash
   docker compose up -d
```

3. Create a `.env` file in the project root:
SECRET_KEY=<generate with: python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())">

DEBUG=True

DATABASE_URL=postgresql://finance_user:finance_pass@localhost:5434/finance_dashboard

REDIS_URL=redis://localhost:6380/0

GROQ_API_KEY=<your key from console.groq.com>

4. Run migrations and start the server:
```bash
   uv run python manage.py migrate
   uv run python manage.py runserver
```

   API available at `http://127.0.0.1:8000/api/`

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Register, create an account, add categories, and start logging transactions — the AI badge appears on any transaction that was auto-categorized.

### Running Tests

Create a test database (one-time setup):
```bash
docker exec -it finance_db psql -U finance_user -d finance_dashboard -c "CREATE DATABASE finance_test;"
```

```bash
uv run pytest -v
```

## API Overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register/` | Register a new user |
| POST | `/auth/login/` | Authenticate, receive JWT access + refresh tokens |
| GET | `/auth/me/` | Get the current authenticated user |
| GET / POST | `/api/accounts/` | List or create bank accounts |
| GET / POST | `/api/categories/` | List or create spending categories |
| GET / POST | `/api/transactions/` | List (with filters) or create transactions |
| GET | `/api/transactions/summary/` | Total income, expenses, balance, top categories (cached) |
| GET | `/api/transactions/monthly/` | Monthly expense breakdown (cached) |
| POST | `/api/transactions/insights/` | AI-generated spending analysis |

## Design Notes

- **AI categorization uses the description, not the amount** — the LLM receives the transaction description and a list of the user's category names, then returns the best-matching category ID. Falls back gracefully to uncategorized if the API call fails or returns 0.
- **`ai_categorized` flag** — every transaction records whether its category was AI-assigned, allowing the frontend to show an "AI" badge and enabling future analytics on categorization accuracy.
- **Redis caching with per-user keys** — cache keys include the user ID (`summary_{user.id}`) so one user's cache never interferes with another's. Invalidated on write, not on a TTL expiry alone.
- **`select_related` on transaction queries** — all transaction list views use `.select_related("account", "category")` to avoid the N+1 query problem when serializing related fields.