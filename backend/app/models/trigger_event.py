from datetime import date, datetime

from sqlalchemy import Date, DateTime, Index, String, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.models._types import pg_enum
from app.models.base import Base, IdMixin
from app.models.enums import TriggerSource


class TriggerEvent(IdMixin, Base):
    __tablename__ = "trigger_events"
    # One Open-Meteo event per district, peril and day: re-running evaluate the same day reuses it.
    # Simulated events are not deduplicated: each demo run is its own event.
    __table_args__ = (Index("uq_trigger_event_day", "district", "peril", "event_date", unique=True,
                            postgresql_where=text("source = 'open_meteo'")),)
    peril: Mapped[str] = mapped_column(String(40))
    district: Mapped[str] = mapped_column(String(80), index=True)
    source: Mapped[TriggerSource] = mapped_column(pg_enum(TriggerSource, "trigger_source"))
    reading: Mapped[dict] = mapped_column(JSONB)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    event_date: Mapped[date] = mapped_column(Date)
