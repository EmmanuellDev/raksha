import json
from decimal import Decimal

import pytest
from pydantic import ValidationError

from app.core.errors import AppError, ErrorCode
from app.core.pricing_config import PricingConfig, load_pricing_config
from app.models.enums import PolicyType, RefusalReason
from app.services import quote_text
from app.services.pricing_service import PricingService
from app.services.quote_service import parse_request

CONFIG = load_pricing_config("config/pricing.json")


def pricing(max_discount: float = 20) -> PricingService:
    return PricingService(CONFIG, discount_max_pct=max_discount, discount_pct_per_point=0.2, max_cover_weeks=4,
                          max_premium_pct=5)


def price(district="Puri", peril="cyclone", occupation=None, coverage=10000, income=4000, score=0,
          policy_type=PolicyType.WEATHER):
    return pricing().price(policy_type, district, peril, occupation, Decimal(coverage), Decimal(income),
                           Decimal(score))


def test_band_rate_and_premium():
    result = price()
    assert result.band == 5 and result.rate_pct == Decimal("1.5") and result.premium == 150 and result.refusal is None


@pytest.mark.parametrize("occupation, band", [(None, 3), ("Fisherman", 4), ("shop owner", 3), ("farm labourer", 4)])
def test_exposed_occupation_moves_band_up(occupation, band):
    assert pricing().band("Cuttack", "cyclone", occupation) == band


def test_band_bump_is_capped():
    assert pricing().band("Puri", "cyclone", "fisherman") == 5


@pytest.mark.parametrize("score, discount, premium", [(0, 0, 150), (50, 10, 135), (100, 20, 120), (500, 20, 120)])
def test_safety_discount_applied_and_capped(score, discount, premium):
    result = price(score=score)
    assert result.discount_pct == discount and result.premium == premium


def test_premium_rounds_half_up_and_never_below_one_rupee():
    assert price(district="Kalahandi", coverage=1250, income=4000).premium == 3  # 1250 x 0.2% = 2.5
    assert price(district="Kalahandi", coverage=10, income=4000).premium == 1


def test_refusals():
    assert price(coverage=16001).refusal == RefusalReason.OVER_INSURED
    assert price(district="Kalahandi", coverage=16000, income=4000).refusal is None  # band 1: 32 a week
    assert price(coverage=10000, income=2900).refusal == RefusalReason.UNAFFORDABLE  # 150 > 5% of 2900
    service = pricing()
    assert service.area_refusal(PolicyType.WEATHER, "Delhi", "cyclone") == RefusalReason.REGION_NOT_SERVED
    assert service.area_refusal(PolicyType.WEATHER, "Puri", "flood") == RefusalReason.PERIL_NOT_COVERED
    assert service.area_refusal(PolicyType.SCAM_LOSS, "Delhi", "scam") is None


def test_scam_loss_rule():
    result = price(peril="scam", policy_type=PolicyType.SCAM_LOSS, coverage=8000, income=4000, score=50)
    assert result.band is None and result.premium == 36  # 8000 x 0.5% x 0.9
    capped = price(peril="scam", policy_type=PolicyType.SCAM_LOSS, coverage=30000, income=20000)
    assert capped.refusal == RefusalReason.OVER_INSURED and capped.max_coverage == 25000


def _config(**changes) -> dict:
    data = json.loads(open("config/pricing.json", encoding="utf-8").read())
    data.update(changes)
    return data


@pytest.mark.parametrize("changes", [
    {"bands": {}},
    {"band_weekly_rate_pct": {"1": 0.2, "2": 0.4, "3": 0.3, "4": 1.0, "5": 1.5}},
    {"band_weekly_rate_pct": {"1": 0.2}},
    {"exposed_occupation_keywords": ["Fisher"]},
    {"triggers": {"cyclone": {"field": "snow_depth", "threshold": 1, "unit": "cm"}}},
])
def test_bad_pricing_table_is_rejected(changes):
    with pytest.raises(ValidationError):
        PricingConfig.model_validate(_config(**changes))


def test_band_out_of_range_rejected():
    data = _config()
    data["bands"]["Puri"]["cyclone"] = 6
    with pytest.raises(ValidationError):
        PricingConfig.model_validate(data)


@pytest.mark.parametrize("reply", [
    {"policy_type": None, "peril": "cyclone", "coverage_amount": 1, "weekly_income": 1},
    {"policy_type": "weather", "peril": None, "coverage_amount": 1, "weekly_income": 1},
    {"policy_type": "weather", "peril": "cyclone", "coverage_amount": 0, "weekly_income": 1},
    {"policy_type": "weather", "peril": "cyclone", "coverage_amount": "lots", "weekly_income": 1},
    {"policy_type": "weather", "peril": "cyclone", "coverage_amount": 1, "weekly_income": True},
    {"policy_type": "life", "peril": "cyclone", "coverage_amount": 1, "weekly_income": 1},
])
def test_incomplete_request_rejected(reply):
    with pytest.raises(AppError) as err:
        parse_request(reply)
    assert err.value.code == ErrorCode.QUOTE_DETAILS_MISSING


def test_scam_loss_request_forces_scam_peril():
    request = parse_request({"policy_type": "scam_loss", "peril": None, "coverage_amount": 5000.4,
                             "weekly_income": 3000})
    assert request.peril == "scam" and request.coverage == 5000


@pytest.mark.parametrize("language, needle", [("or", "ବାତ୍ୟା"), ("hi", "चक्रवात"), ("en", "cyclone")])
def test_quote_wording_carries_exact_numbers(language, needle):
    message = quote_text.quote(language, "cyclone", 10000, 135, 10.0, 7,
                               {"field": "wind_speed_10m_max", "threshold": 62.0, "unit": "km/h"}, "Puri")
    assert needle in message.text and "₹135" in message.text and "10%" in message.text and "62" in message.text
    assert "₹" not in message.spoken and "135" in message.spoken  # spoken amounts read as words for rupees


def test_odia_family_hears_hindi():
    message = quote_text.payout("or", "heavy_rain", "Puri", 5000)
    assert "ପ୍ରବଳ ବର୍ଷା" in message.text and "भारी बारिश" in message.spoken and "5000 रुपये" in message.spoken


def test_every_refusal_has_all_languages():
    for reason in RefusalReason:
        for language in ("or", "hi", "en"):
            message = quote_text.refusal(language, reason, peril="cyclone", district="Puri", coverage=1, income=1,
                                         premium=1, max_coverage=1, covered_perils=["cyclone"])
            assert message.text and message.spoken and "{" not in message.text
