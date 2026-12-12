from datetime import datetime

from sqlalchemy import DateTime, String
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.models._types import pg_enum
from app.models.base import Base, IdMixin
from app.models.enums import TriggerSource


class TriggerEvent(IdMixin, Base):
    __tablename__ = "trigger_events"
    peril: Mapped[str] = mapped_column(String(40))
    district: Mapped[str] = mapped_column(String(80), index=True)
    source: Mapped[TriggerSource] = mapped_column(pg_enum(TriggerSource, "trigger_source"))
    reading: Mapped[dict] = mapped_column(JSONB)
    occurred_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
