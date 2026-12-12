"""Seed one demo family with two members. Idempotent: skips if the family name already exists.

Run: uv run python -m scripts.seed_demo
"""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import load_settings
from app.core.database import build_engine, build_session_factory
from app.core.logging import configure_logging, get_logger
from app.models import Family, Member
from app.models.enums import MemberRole

DEMO_FAMILY = {"name": "Behera family", "district": "Puri", "preferred_language": "or"}
DEMO_MEMBERS = [
    {"name": "Sabitri Behera", "role": MemberRole.ELDER, "occupation": "homemaker"},
    {"name": "Ramesh Behera", "role": MemberRole.EARNER, "occupation": "fisherman"},
]


def seed(session: Session) -> Family:
    existing = session.scalar(select(Family).where(Family.name == DEMO_FAMILY["name"]))
    if existing:
        return existing
    family = Family(**DEMO_FAMILY)
    session.add(family)
    session.flush()
    session.add_all(Member(family_id=family.id, **m) for m in DEMO_MEMBERS)
    session.commit()
    return family


def main() -> None:
    settings = load_settings()
    configure_logging(settings.LOG_LEVEL)
    session = build_session_factory(build_engine(settings.DATABASE_URL))()
    try:
        family = seed(session)
        get_logger("seed").info("seeded", family_id=family.id)
    finally:
        session.close()


if __name__ == "__main__":
    main()
