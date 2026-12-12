# Phase 1 — API probe results

Run: `cd scripts/probes && uv run python run_all.py`

| Provider | Endpoint verified from docs | Status (12 Dec) | Notes |
|---|---|---|---|
| Open-Meteo | `GET https://api.open-meteo.com/v1/forecast` | ✅ PASS | Puri & Balasore forecasts OK (~0.8 s) |
| Prune | `POST https://api.withprune.com/v1/chat/completions` (Bearer) | ⏳ needs key | OpenAI-compatible; we send `X-Prune-Cache: off` (no-cache rule) |
| Gnani STT | `POST https://api.vachana.ai/stt/v3` (`X-API-Key-ID`) | ⏳ needs key + samples | Max 30 s audio; **no Odia** |
| Gnani TTS | `POST https://api.vachana.ai/api/v1/tts/inference` | ⏳ needs key | Returns raw WAV bytes; Odia not listed |
| Adaption | `GET /datasets`, `POST /datasets/invent` (estimate) at `https://api.prod.adaptionlabs.ai/api/v1` | ⏳ needs key | Estimate mode spends no credits |
| Firebase Admin | service-account + `auth.list_users` | ⏳ needs project | Phone sign-in itself tested in Phase 3 |

## Decisions
- **Odia:** voice in/out in Hindi + English (Gnani has no Odia); Odia shown as translated on-screen text. See plan.md → Phase 1.
- **Prune caching disabled** per request to respect the no-cache rule.

## Open questions (resolve when keys arrive)
- Prune auth header: docs show both `Authorization: Bearer` and `X-Prune-Key` — probe tries Bearer first.
- Adaption: how to call an AutoScientist-trained model for inference (docs pages not yet confirmed).
