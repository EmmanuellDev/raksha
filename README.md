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
                           └── clients/ (Gnani, Prune, Adaption, WeatherAPI.com)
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

## Known limits (Scam Shield)
Measured on 40 hand-written transcripts in Gnani's output style (`ml/eval/realworld.jsonl`), at the thresholds in `.env` (SCAM ≥ 0.85, SUSPICIOUS ≥ 0.6):

| | Risk model alone | Raksha (model + Prune demand check) |
|---|---|---|
| Scams alerted | 100% | **100%** |
| Scams called SCAM | 90% | **95%** |
| Suspicious calls alerted | 83% | **67%** |
| Genuine calls flagged | 29% | **7%** (1 of 14) |

- **Why the model over-flags:** it was fine-tuned on synthetic dialogues with `Caller:` / `Receiver:` turns, while real speech-to-text gives one unlabelled stream of mixed Hindi, Hinglish and English. Delivery riders asking for the house number, or a school calling a parent, can read as pushy.
- **How Raksha compensates:** for every non-safe verdict, Prune lists what the caller actually asked for (money, OTP or PIN, card details, an app or link, secrecy, personal details), each backed by a quote that must appear in the transcript. No such demand lowers the verdict one level; a suspicious call that asks for money or an OTP becomes SCAM.
- **The cost:** a third of borderline "suspicious" calls (the caller probes but hasn't asked for anything yet) end up marked safe.
- **Small test set:** 40 calls is small, so treat these as indicative. More varied real-call training data is the next step.

## API
`GET /api/v1/health` — liveness + database check. Errors always use
`{"error": {"code", "message", "request_id"}}`; unknown errors return `RAKSHA_INTERNAL_ERROR` (500).
