"""RiskService: one fine-tuned model for scam scoring (Scam Shield) and risk pricing (Weather Cover)."""
from app.clients.risk_model_client import RiskModelClient
from app.core.errors import AppError, ErrorCode
from app.models.enums import Verdict
from app.schemas.risk import CallRisk, ModelScore, PriceRisk, RiskProfile
from app.services.risk_labels import PRICE_LABELS, SCAM_LABELS, TASK_PRICE_RISK, TASK_SCAM_CALL

# A SUSPICIOUS call counts half towards scam probability: it shows pressure or probing but no money demand yet.
SUSPICIOUS_SCAM_WEIGHT = 0.5

_SCAM_PREFIX, _SAFE_PREFIX, _SUSPICIOUS = "SCAM_", "SAFE_", "SUSPICIOUS"
_BAND_PREFIX, _REFUSE_PREFIX = "BAND_", "REFUSE_"


class RiskService:
    def __init__(self, client: RiskModelClient) -> None:
        self._client = client

    def score_call(self, transcript: str) -> CallRisk:
        result = self._checked(self._client.score(TASK_SCAM_CALL, transcript), SCAM_LABELS)
        probs = result.probabilities
        p_scam = sum(p for label, p in probs.items() if label.startswith(_SCAM_PREFIX))
        p_safe = sum(p for label, p in probs.items() if label.startswith(_SAFE_PREFIX))
        p_suspicious = probs.get(_SUSPICIOUS, 0.0)
        verdict = max(((Verdict.SCAM, p_scam), (Verdict.SUSPICIOUS, p_suspicious), (Verdict.SAFE, p_safe)),
                      key=lambda pair: pair[1])[0]
        scam_type = None
        if verdict == Verdict.SCAM:
            top = max((label for label in probs if label.startswith(_SCAM_PREFIX)), key=probs.__getitem__)
            scam_type = top.removeprefix(_SCAM_PREFIX).lower()
        probability = min(1.0, p_scam + SUSPICIOUS_SCAM_WEIGHT * p_suspicious)
        return CallRisk(verdict=verdict, scam_type=scam_type, scam_probability=probability,
                        label=result.label, model_id=result.model_id)

    def price_risk(self, profile: RiskProfile) -> PriceRisk:
        result = self._checked(self._client.score(TASK_PRICE_RISK, profile.model_dump()), PRICE_LABELS)
        label = result.label
        is_refusal = label.startswith(_REFUSE_PREFIX)
        band = int(label.removeprefix(_BAND_PREFIX)) if label.startswith(_BAND_PREFIX) else None
        return PriceRisk(label=label, is_refusal=is_refusal, refusal_code=label if is_refusal else None, band=band,
                         confidence=result.probabilities[label], model_id=result.model_id)

    @staticmethod
    def _checked(result: ModelScore, allowed: tuple[str, ...]) -> ModelScore:
        if result.label not in allowed or set(result.probabilities) != set(allowed):
            raise AppError(ErrorCode.RISK_MODEL_ERROR, "model returned labels outside the contract")
        return result
