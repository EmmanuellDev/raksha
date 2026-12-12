from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.clients.firebase_client import VerifiedPhone, get_firebase_client
from app.core.config import Settings, load_settings
from app.core.database import get_db
from app.core.errors import AppError, ErrorCode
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


class FakeFirebaseClient:
    """Stands in for Firebase. Tokens look like 'ok:<phone>:<uid>', 'bad' (rejected) or 'down' (provider error)."""

    def verify_id_token(self, id_token: str) -> VerifiedPhone:
        if id_token == "bad":
            raise AppError(ErrorCode.AUTH_PHONE_NOT_VERIFIED)
        if id_token == "down":
            raise AppError(ErrorCode.AUTH_PROVIDER_ERROR)
        _, phone, uid = id_token.split(":")
        return VerifiedPhone(uid=uid, phone=phone)


@pytest.fixture
def auth_client(app, client) -> TestClient:
    app.dependency_overrides[get_firebase_client] = FakeFirebaseClient
    return client


def register_body(phone: str = "+919000000001", uid: str = "uid-1", pin: str = "1234",
                  family_name: str = "Behera family") -> dict:
    return {"firebase_id_token": f"ok:{phone}:{uid}", "name": "Sabitri", "pin": pin,
            "family": {"name": family_name, "district": "Puri", "preferred_language": "or"}}


@pytest.fixture
def register(auth_client):
    def _register(**kwargs) -> dict:
        response = auth_client.post("/api/v1/auth/register", json=register_body(**kwargs))
        assert response.status_code == 201, response.text
        return response.json()
    return _register


def bearer(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}
