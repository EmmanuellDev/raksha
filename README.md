# Raksha

Voice-first financial safety net for Odisha families — built for HackOdisha 6.0.

- **Scam Shield**: analyse a suspicious call recording, get a spoken warning.
- **Weather Cover**: voice micro-insurance with automatic payouts on weather triggers.
- **Scam-Loss Cover**: fraud-loss cover discounted by the family's safety score.

Tracks: Open, Gnani, Adaption, Prune, ArgosX, Graphify. Full plan: [plan.md](plan.md).

## Architecture
```
Next.js (frontend/) ──REST──▶ FastAPI (backend/)
  routes → controllers → services → repositories → Postgres
                           └── clients/ (Gnani, Prune, Adaption, Open-Meteo)
```

## Run locally
Backend (Python 3.12, uv, Postgres 16):
```bash
cd backend
cp .env.example .env          # fill in every key; .env.test for tests
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:create_app --factory --port 8010
uv run pytest
```
Frontend (Node 24, pnpm):
```bash
cd frontend
cp .env.example .env.local
pnpm install
pnpm dev                      # http://localhost:3000
pnpm test && pnpm typecheck && pnpm lint && pnpm build
```
Repo check: `python3 scripts/check_file_length.py` (no source file over 400 lines).

## API
`GET /api/v1/health` — liveness + database check. Errors always use
`{"error": {"code", "message", "request_id"}}`; unknown errors return `RAKSHA_INTERNAL_ERROR` (500).
