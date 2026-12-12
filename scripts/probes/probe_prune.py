"""Probe Prune gateway: OpenAI-compatible POST {base}/chat/completions. Prune cache is turned off."""
import sys

import httpx

from common import env, report, timed, timeout


def main() -> bool:
    payload = {
        "model": env("PRUNE_MODEL"),
        "messages": [{"role": "user", "content": "Reply with exactly: RAKSHA_OK"}],
    }
    headers = {"Authorization": f"Bearer {env('PRUNE_API_KEY')}", "X-Prune-Cache": "off"}
    with timed() as t:
        try:
            resp = httpx.post(f"{env('PRUNE_BASE_URL')}/chat/completions", headers=headers,
                              json=payload, timeout=timeout())
        except httpx.HTTPError as exc:
            return report("prune", False, None, f"network error: {exc}")
    if resp.status_code != 200:
        hint = " (try header X-Prune-Key if 401)" if resp.status_code == 401 else ""
        return report("prune", False, t["ms"], f"HTTP {resp.status_code}{hint}: {resp.text[:300]}")
    body = resp.json()
    reply = body["choices"][0]["message"]["content"]
    detail = (f"reply={reply!r} provider={resp.headers.get('X-Prune-Provider')} "
              f"usage={body.get('usage')}")
    return report("prune", "RAKSHA_OK" in reply, t["ms"], detail)


if __name__ == "__main__":
    sys.exit(0 if main() else 1)
