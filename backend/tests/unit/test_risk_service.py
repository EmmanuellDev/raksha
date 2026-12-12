import filecmp
import math
from pathlib import Path

import pytest

from app.core.errors import AppError, ErrorCode
from app.models.enums import Verdict
from app.schemas.risk import ModelScore, RiskProfile
from app.services.risk_labels import PRICE_LABELS, SCAM_LABELS
from app.services.risk_service import SUSPICIOUS_SCAM_WEIGHT, RiskService


class FakeClient:
    def __init__(self, label: str, probabilities: dict[str, float]) -> None:
        self.result = ModelScore(task="t", label=label, probabilities=probabilities, model_id="m", latency_ms=1)
        self.calls: list[tuple[str, object]] = []

    def score(self, task, payload):
        self.calls.append((task, payload))
        return self.result


def dist(labels: tuple[str, ...], **overrides: float) -> dict[str, float]:
    rest = (1 - sum(overrides.values())) / (len(labels) - len(overrides))
    return {label: overrides.get(label, rest) for label in labels}


def service(label: str, probabilities: dict[str, float]) -> RiskService:
    return RiskService(FakeClient(label, probabilities))  # type: ignore[arg-type]


def test_scam_verdict_and_type():
    risk = service("SCAM_FAKE_KYC", dist(SCAM_LABELS, SCAM_FAKE_KYC=0.8, SUSPICIOUS=0.1)).score_call("t")
    assert risk.verdict == Verdict.SCAM and risk.scam_type == "fake_kyc"
    scam_total = 0.8 + 5 * (0.1 / 7) - (0.1 / 7)  # five SCAM_* labels, one of them overridden
    assert math.isclose(risk.scam_probability, scam_total + SUSPICIOUS_SCAM_WEIGHT * 0.1, rel_tol=1e-6)


def test_verdict_uses_grouped_probability_not_top_label():
    probs = dict.fromkeys(SCAM_LABELS, 0.0) | {"SAFE_BANK": 0.4, "SCAM_LOTTERY": 0.3, "SCAM_FAKE_KYC": 0.3}
    risk = service("SAFE_BANK", probs).score_call("t")
    assert risk.verdict == Verdict.SCAM and risk.scam_type in {"lottery", "fake_kyc"}


def test_safe_verdict():
    risk = service("SAFE_DELIVERY", dist(SCAM_LABELS, SAFE_DELIVERY=0.9)).score_call("t")
    assert risk.verdict == Verdict.SAFE and risk.scam_type is None and risk.scam_probability < 0.1


PROFILE = RiskProfile(occupation="fisher", district="Puri", peril="cyclone", weekly_income_inr=3500,
                      coverage_amount_inr=20000)


def test_price_band():
    risk = service("BAND_4", dist(PRICE_LABELS, BAND_4=0.7)).price_risk(PROFILE)
    assert (risk.band, risk.is_refusal, risk.refusal_code) == (4, False, None)
    assert math.isclose(risk.confidence, 0.7)


def test_price_refusal():
    risk = service("REFUSE_UNAFFORDABLE", dist(PRICE_LABELS, REFUSE_UNAFFORDABLE=0.6)).price_risk(PROFILE)
    assert risk.is_refusal and risk.refusal_code == "REFUSE_UNAFFORDABLE" and risk.band is None


def test_labels_outside_contract_rejected():
    with pytest.raises(AppError) as err:
        service("MADE_UP", {"MADE_UP": 1.0}).score_call("t")
    assert err.value.code == ErrorCode.RISK_MODEL_ERROR


def test_backend_labels_match_ml_contract():
    root = Path(__file__).resolve().parents[3]
    assert filecmp.cmp(root / "ml/common/labels.py", root / "backend/app/services/risk_labels.py", shallow=False)
