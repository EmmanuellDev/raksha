import httpx
import pytest

from app.clients.weather_client import WeatherClient
from app.core.errors import AppError, ErrorCode

BODY = {"daily": {"time": ["2026-12-12", "2026-12-13"], "wind_speed_10m_max": [13.0, None]}}


def client(settings, handler) -> WeatherClient:
    return WeatherClient(settings, transport=httpx.MockTransport(handler))


def test_daily_forecast_parses_days_and_nulls(settings):
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen.update(request.url.params)
        return httpx.Response(200, json=BODY)

    days = client(settings, handler).daily_forecast(19.81, 85.83, ["wind_speed_10m_max"], 2)
    assert [d.values["wind_speed_10m_max"] for d in days] == [13.0, None] and str(days[0].day) == "2026-12-12"
    assert seen["daily"] == "wind_speed_10m_max" and seen["timezone"] == "Asia/Kolkata" and seen["forecast_days"] == "2"


def _timeout(request):
    raise httpx.ConnectTimeout("slow", request=request)


@pytest.mark.parametrize("handler, code", [
    (lambda r: httpx.Response(500, json={}), ErrorCode.WEATHER_PROVIDER_ERROR),
    (lambda r: httpx.Response(200, json={"error": True}), ErrorCode.WEATHER_PROVIDER_ERROR),
    (lambda r: httpx.Response(200, json={"daily": {"time": ["x"], "wind_speed_10m_max": [1]}}),
     ErrorCode.WEATHER_PROVIDER_ERROR),
    (lambda r: httpx.Response(200, json={"daily": {"time": ["2026-12-12"], "wind_speed_10m_max": ["7"]}}),
     ErrorCode.WEATHER_PROVIDER_ERROR),
    (lambda r: httpx.Response(200, json={"daily": {"time": [], "wind_speed_10m_max": []}}),
     ErrorCode.WEATHER_PROVIDER_ERROR),
    (_timeout, ErrorCode.PROVIDER_TIMEOUT),
])
def test_weather_errors(settings, handler, code):
    with pytest.raises(AppError) as err:
        client(settings, handler).daily_forecast(1, 1, ["wind_speed_10m_max"], 1)
    assert err.value.code == code
