"""Prune LLM gateway. For Gemini models Prune returns the Gemini-native body (candidates[].content.parts[].text);
the OpenAI choices shape is accepted too. Replies must be a JSON object."""
import json

import httpx
from fastapi import Request

from app.clients.http_call import send
from app.core.config import Settings
from app.core.errors import AppError, ErrorCode


class PruneClient:
    def __init__(self, settings: Settings, transport: httpx.BaseTransport | None = None) -> None:
        self._model = settings.PRUNE_MODEL
        self._client = httpx.Client(base_url=settings.PRUNE_BASE_URL, timeout=settings.PROVIDER_TIMEOUT_SECONDS,
                                    headers={"Authorization": f"Bearer {settings.PRUNE_API_KEY}",
                                             "X-Prune-Cache": "off"},
                                    transport=transport)

    def complete_json(self, system: str, user: str, operation: str) -> dict:
        payload = {"model": self._model, "messages": [{"role": "system", "content": system},
                                                      {"role": "user", "content": user}]}
        response = send(self._client, "POST", "/chat/completions", provider="prune", operation=operation,
                        error_code=ErrorCode.LLM_PROVIDER_ERROR, json=payload)
        try:
            return parse_json_reply(reply_text(response.json()))
        except (ValueError, KeyError, IndexError, TypeError) as exc:
            raise AppError(ErrorCode.LLM_PROVIDER_ERROR, f"prune {operation}: unusable reply") from exc


def reply_text(body: dict) -> str:
    if "choices" in body:
        return body["choices"][0]["message"]["content"]
    return "".join(part.get("text", "") for part in body["candidates"][0]["content"]["parts"])


def parse_json_reply(text: str) -> dict:
    """Accepts a bare JSON object or one wrapped in a ```json fence."""
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.split("\n", 1)[1] if "\n" in cleaned else ""
        cleaned = cleaned.rsplit("```", 1)[0]
    value = json.loads(cleaned)
    if not isinstance(value, dict):
        raise ValueError("reply is not a JSON object")
    return value


def get_prune_client(request: Request) -> PruneClient:
    return request.app.state.prune_client
