# Raksha

Voice-first financial safety net for Odisha families, built for HackOdisha 6.0.

- **Scam Shield**: record or upload a suspicious call. Raksha transcribes it, decides whether it is a scam, quotes the giveaway lines, and speaks the warning to the family in Odia, Hindi or English.
- **Weather Cover**: ask for cyclone, heavy-rain or heatwave cover in your own words, by text or voice. Raksha quotes a weekly premium, and pays into the family wallet by itself when the forecast reading for your district crosses the line. There is no claim form.
- **Scam-Loss Cover**: cover against money lost to fraud, cheaper for families whose safety score is high (each scam Raksha catches raises it).

Tracks: Open, Gnani, Adaption, Prune, ArgosX, Graphify. Full plan: [plan.md](plan.md).

## Live demo
**https://raksha-dun-nine.vercel.app**

- **Sign in:** log in with the demo number **99999 99999** and the PIN given in the submission notes. The Firebase project is on the free plan, which sends no real SMS, so sign-up works only with Firebase test numbers (fixed code, no SMS); any spare ones are listed in the submission notes too.
- **First load:** the backend runs on Render's free plan and sleeps when idle, so the first page after a quiet spell can take about 50 s.
- **First call check:** the risk model runs on CPU and scales to zero after 15 idle minutes. The first check after that takes about 40 s; later checks about 7 s.
- **Try it:**
  1. Add a family member (the demo family may already have one).
  2. On Scam Shield, upload [`demo/calls/fake_kyc.m4a`](demo/calls) (or `digital_arrest.m4a`, or the genuine `genuine_bank.m4a`).
  3. On Cover, ask for "10000 cyclone cover, I earn 4000 a week".
  4. Pay the premium from the demo wallet (add money first: it is simulated, no real money moves).
  5. In Weather lab, press Simulate cyclone to watch the payout land.

## How it works
```
Browser ──▶ Vercel (Next.js, frontend/) ──/api/v1 proxy──▶ Render (FastAPI, backend/) ──▶ Render Postgres
                                                               │
            routes → controllers → services → repositories     ├──▶ Gnani      speech-to-text, text-to-speech
                                                               ├──▶ Prune      LLM: quote parsing, call summary, red flags
                                                               ├──▶ Modal      risk model (ml/serve), Bearer token
                                                               ├──▶ WeatherAPI.com  district forecasts
                                                               └──▶ Firebase   phone verification at sign-up
```

**A call check**
1. ffmpeg normalises the recording.
2. Gnani transcribes it in Hindi or English.
3. The risk model ([ml/](ml/README.md): Qwen3.5-2B with a LoRA adapter trained through Adaption) scores nine labels, for example `SCAM_FAKE_KYC` or `SAFE_BANK`.
4. Prune lists what the caller actually asked for (money, OTP, card details, an app…), each backed by a quote from the transcript, and adjusts the verdict.
5. Gnani speaks the warning in the family's language.

**A quote**
1. Prune turns the request into peril, cover amount and weekly income.
2. Exact rules refuse over-insured, unaffordable or already-imminent cover; the forecast is checked over the next 3 days.
3. The weekly premium comes from the pricing table in [`backend/config/pricing.json`](backend/config/pricing.json), calibrated on 26 years of weather archive (`scripts/pricing_backtest.py`).

**Payouts:** a weather check compares today's reading for each covered district with the policy's trigger, and pays every matching active policy at once.

## Deployment
| Part | Host | Notes |
|---|---|---|
| Frontend | Vercel, root `frontend/` | `NEXT_PUBLIC_API_BASE_URL=/api/v1` with `API_PROXY_ORIGIN=<Render URL>`: Next.js forwards `/api/v1/*` to the backend, so the refresh cookie is first-party in every browser |
| Backend + Postgres | Render Blueprint [`render.yaml`](render.yaml), Docker ([`backend/Dockerfile`](backend/Dockerfile)), Singapore | Migrations run on start; secrets are entered in the dashboard (`sync: false`); the Firebase key is a Secret File at `/etc/secrets/firebase-sa.json` |
| Risk model | Modal ([`ml/modal_app.py`](ml/modal_app.py)) | Same FastAPI app as `python -m serve`; CPU (`MODAL_GPU=none`) or GPU; scales to zero; `/score` needs `Authorization: Bearer <RISK_MODEL_TOKEN>` |

Deploy the model from `ml/` (settings in `ml/.env`, see `.env.example`):
```bash
uv run --group deploy modal setup                                    # once
uv run --group deploy modal secret create raksha-risk RISK_MODEL_TOKEN=<same token as the backend>
uv run --group deploy modal deploy modal_app.py                      # prints the URL for RISK_MODEL_BASE_URL
```

## Run locally
Backend (Python 3.12, uv, Postgres 16, ffmpeg):
```bash
cd backend
cp .env.example .env          # fill in every key; .env.test for tests
uv sync
uv run alembic upgrade head
uv run python -m scripts.seed_demo   # optional: a demo family (SEED_* keys in .env)
uv run uvicorn app.main:create_app --factory --port 8010
uv run pytest
```
Risk model (needs about 6.5 GB of free RAM; Apple-silicon `mps`, CUDA or CPU):
```bash
cd ml
cp .env.example .env          # RISK_MODEL_TOKEN must match the backend's
uv run --group serve python -m serve   # port RISK_MODEL_PORT; set the backend's RISK_MODEL_BASE_URL to it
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

## Known limits
**Deployment (free tiers)**
- **Phone sign-up:** real SMS needs Firebase's paid (Blaze) plan; until then only test numbers can sign up.
- **Model speed:** the model runs on CPU because Modal needs a payment method for GPUs. A check takes about 7 s, against about 1 s on a GPU.
- **Stored audio:** Render's free disk is wiped on every restart or redeploy. Past verdicts stay, but their recordings and spoken warnings may no longer play.
- **Database lifetime:** Render's free Postgres expires 30 days after creation.

**Scam Shield accuracy.** Measured on 40 hand-written transcripts in Gnani's output style (`ml/eval/realworld.jsonl`), at the thresholds in `.env` (SCAM ≥ 0.85, SUSPICIOUS ≥ 0.6):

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

**Weather triggers.** Trigger levels were calibrated on the Open-Meteo archive (ERA5); live readings now come from WeatherAPI.com, whose gust figures (the day's strongest hourly gust) may run a little differently.

## Security scan (ArgosX)
Free deep scan of the live site's public surface, 13 Dec 2026: **VibeScore 94/100** (Security 97, Performance 100, Accessibility 92, UX 88), six findings, nothing critical. After the fixes below, a rescan the same day scored **96/100** with two findings left, both explained below.

**Pro AI scan (signed in), same day: VibeScore 98/100**: UX 100, Functional 100, Performance 100, Security 97, Accessibility 92. ArgosX signed in as two separate test families and replayed every request of one as the other (13 of 13) and every signed-in request with no login (14 of 14): no cross-family data and nothing reachable without signing in. Its only findings were the same two below.

| Finding | Status |
|---|---|
| Firebase Web API key visible in the page (low) | By design: a Firebase web key is public and only identifies the project. Raksha uses Firebase for phone sign-in only (no Firestore or Storage); every account and family record lives in the backend behind its own JWT checks. |
| Colour contrast, 4 elements (medium) | The frosted-glass scam-call transcript in the hero is deliberately blurred and dimmed until the pointer's lens passes over it. That is decoration (exempt under WCAG 1.4.3); every fully visible colour on the page passes AA. |
| Missing Open Graph tags, canonical link, `robots.txt`, `sitemap.xml` (low) | Fixed, and gone from the rescan: share card image, Open Graph and Twitter tags, canonical links on the public pages, and a robots.txt that keeps crawlers out of signed-in pages and the API. |

## API
All routes are under `/api/v1`. `GET /api/v1/health` checks liveness and the database. Errors always use `{"error": {"code", "message", "request_id"}}`; unknown errors return `RAKSHA_INTERNAL_ERROR` (500).
