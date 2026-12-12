"""Open-Meteo daily forecast (no API key). Used for Weather Cover triggers and the EVENT_IMMINENT refusal."""
from dataclasses import dataclass
from datetime import date

import httpx
from fastapi import Request

from app.clients.http_call import send
from app.core.config import Settings
from app.core.errors import AppError, ErrorCode

TIMEZONE = "Asia/Kolkata"


@dataclass(frozen=True)
class DailyReading:
    day: date
    values: dict[str, float | None]


class WeatherClient:
    def __init__(self, settings: Settings, transport: httpx.BaseTransport | None = None) -> None:
        self._client = httpx.Client(base_url=settings.OPEN_METEO_BASE_URL, timeout=settings.PROVIDER_TIMEOUT_SECONDS,
                                    transport=transport)

    def daily_forecast(self, lat: float, lon: float, fields: list[str], days: int) -> list[DailyReading]:
        """Today first, then the following days."""
        response = send(self._client, "GET", "/v1/forecast", provider="open_meteo", operation="forecast",
                        error_code=ErrorCode.WEATHER_PROVIDER_ERROR,
                        params={"latitude": lat, "longitude": lon, "daily": ",".join(fields), "timezone": TIMEZONE,
                                "forecast_days": days})
        try:
            daily = response.json()["daily"]
            days_seen = [date.fromisoformat(d) for d in daily["time"]]
            columns = {f: daily[f] for f in fields}
            readings = [DailyReading(day=d, values={f: _number(columns[f][i]) for f in fields})
                        for i, d in enumerate(days_seen)]
        except (ValueError, KeyError, IndexError, TypeError) as exc:
            raise AppError(ErrorCode.WEATHER_PROVIDER_ERROR, "open-meteo: unexpected response shape") from exc
        if not readings:
            raise AppError(ErrorCode.WEATHER_PROVIDER_ERROR, "open-meteo: no days returned")
        return readings


def _number(value: object) -> float | None:
    if value is None:
        return None
    if isinstance(value, bool) or not isinstance(value, int | float):
        raise TypeError("reading is not a number")
    return float(value)


def get_weather_client(request: Request) -> WeatherClient:
    return request.app.state.weather_client
