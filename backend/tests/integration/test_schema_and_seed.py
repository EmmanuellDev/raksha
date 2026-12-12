from sqlalchemy import inspect, select

from app.models import Family, Member
from scripts.seed_demo import seed

TABLES = {"users", "refresh_tokens", "families", "members", "call_analyses", "scam_reports",
          "policies", "trigger_events", "payouts", "wallet_transactions"}


def test_migration_created_all_tables(app):
    assert TABLES <= set(inspect(app.state.engine).get_table_names())


def test_seed_is_idempotent(db_session):
    first = seed(db_session)
    second = seed(db_session)
    assert first.id == second.id
    count = len(db_session.scalars(select(Member).where(Member.family_id == first.id)).all())
    assert count == 2
    assert db_session.scalar(select(Family).where(Family.id == first.id)).district == "Puri"
