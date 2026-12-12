from typing import Literal

from pydantic import BaseModel, Field

from app.models.enums import Verdict


class RiskProfile(BaseModel):
    occupation: str = Field(min_length=1, max_length=80)
    district: str = Field(min_length=1, max_length=80)
    peril: Literal["cyclone", "heavy_rain", "heatwave"]
    weekly_income_inr: int = Field(gt=0)
    coverage_amount_inr: int = Field(gt=0)


class ModelScore(BaseModel):
    """Body returned by the risk-model service's POST /score."""
    task: str
    label: str
    probabilities: dict[str, float]
    model_id: str
    latency_ms: int


class CallRisk(BaseModel):
    verdict: Verdict
    scam_type: str | None
    scam_probability: float = Field(ge=0, le=1)
    label: str
    model_id: str


class PriceRisk(BaseModel):
    """Model risk band only; refusals (over-insured, unaffordable, certain loss, ...) are rules in policy_service."""
    label: str
    band: int = Field(ge=1, le=5)
    confidence: float = Field(ge=0, le=1)
    model_id: str
