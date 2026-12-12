from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import Settings, load_settings
from app.core.database import get_db
from app.main import create_app


@pytest.fixture(scope="session")
def settings() -> Settings:
    return load_settings(".env.test")


@pytest.fixture
def db_session(app) -> Iterator[Session]:
    """A session inside a transaction that is rolled back after each test."""
    connection = app.state.engine.connect()
    transaction = connection.begin()
    session = Session(bind=connection, join_transaction_mode="create_savepoint")
    try:
        yield session
    finally:
        session.close()
        transaction.rollback()
        connection.close()


@pytest.fixture
def app(settings):
    return create_app(settings)


@pytest.fixture
def client(app, db_session) -> Iterator[TestClient]:
    app.dependency_overrides[get_db] = lambda: db_session
    with TestClient(app, raise_server_exceptions=False) as test_client:
        yield test_client
    app.dependency_overrides.clear()
