from decimal import Decimal

from app.models import Family
from app.services.safety_score_service import SafetyScoreService
from app.services.scam_shield_service import MAX_RED_FLAGS, grounded_red_flags
from app.services.voice_service import TTS_LANGUAGE

TRANSCRIPT = "Caller: Main   CBI officer hoon.\nAapka Aadhaar   band ho jayega. OTP bataiye."


def test_quotes_must_appear_in_transcript_ignoring_spacing_and_case():
    raw = [{"quote": "main cbi officer hoon", "reason": "impersonation"},
           {"quote": "Aapka Aadhaar band", "reason": "threat"},
           {"quote": "send money now", "reason": "not said"},
           {"quote": "", "reason": "empty"}, {"quote": "OTP bataiye"}, "junk"]
    flags = grounded_red_flags(raw, TRANSCRIPT)
    assert [f["quote"] for f in flags] == ["main cbi officer hoon", "Aapka Aadhaar band"]


def test_red_flags_capped_and_non_list_ignored():
    raw = [{"quote": "OTP bataiye", "reason": str(i)} for i in range(10)]
    assert len(grounded_red_flags(raw, TRANSCRIPT)) == MAX_RED_FLAGS
    assert grounded_red_flags("nope", TRANSCRIPT) == []


def test_odia_families_hear_hindi():
    assert TTS_LANGUAGE == {"or": "hi-IN", "hi": "hi-IN", "en": "en-IN"}


def test_safety_score_rises_and_caps():
    family = Family(name="f", district="Puri", preferred_language="or", safety_score=Decimal("97"))
    service = SafetyScoreService(per_scam=5, maximum=100)
    assert service.record_scam_caught(family) == Decimal("100")
    assert service.record_scam_caught(family) == Decimal("100")
