"""Pricing rules for Weather Cover and Scam-Loss Cover, loaded from the JSON file at PRICING_CONFIG_PATH.
Validated at startup: a bad table stops the app rather than mispricing a policy."""
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator

BANDS = ("1", "2", "3", "4", "5")
WeatherField = Literal["wind_speed_10m_max", "wind_gusts_10m_max", "precipitation_sum", "temperature_2m_max"]


class _Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True)


class District(_Strict):
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)


class Trigger(_Strict):
    field: WeatherField
    threshold: float = Field(gt=0)
    unit: str = Field(min_length=1)


class ScamLoss(_Strict):
    weekly_rate_pct: float = Field(gt=0, lt=100)
    max_coverage: int = Field(gt=0)


class PricingConfig(BaseModel):
    model_config = ConfigDict(extra="ignore", frozen=True)

    districts: dict[str, District] = Field(min_length=1)
    bands: dict[str, dict[str, int]]
    band_weekly_rate_pct: dict[str, float]
    exposed_occupation_keywords: list[str]
    triggers: dict[str, Trigger] = Field(min_length=1)
    scam_loss: ScamLoss

    @model_validator(mode="after")
    def _consistent(self) -> "PricingConfig":
        if set(self.bands) != set(self.districts):
            raise ValueError("bands must list exactly the configured districts")
        for district, perils in self.bands.items():
            if set(perils) != set(self.triggers):
                raise ValueError(f"bands for {district} must cover exactly the configured perils")
            if any(band < 1 or band > len(BANDS) for band in perils.values()):
                raise ValueError(f"bands for {district} must be between 1 and {len(BANDS)}")
        rates = [self.band_weekly_rate_pct.get(band) for band in BANDS]
        if set(self.band_weekly_rate_pct) != set(BANDS) or any(r is None or not 0 < r < 100 for r in rates):
            raise ValueError("band_weekly_rate_pct needs a rate between 0 and 100 for each band 1-5")
        if rates != sorted(rates):
            raise ValueError("band_weekly_rate_pct must not fall as the band rises")
        if any(k != k.strip().lower() or not k for k in self.exposed_occupation_keywords):
            raise ValueError("exposed_occupation_keywords must be non-empty lowercase words")
        return self


def load_pricing_config(path: str) -> PricingConfig:
    return PricingConfig.model_validate_json(Path(path).read_text(encoding="utf-8"))
