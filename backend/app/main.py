"""App factory: settings, logging, database, middleware, error handlers, routers."""
import uuid

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.clients.firebase_client import build_firebase_app
from app.core.config import Settings, load_settings
from app.core.constants import API_PREFIX
from app.core.database import build_engine, build_session_factory
from app.core.error_handlers import register_error_handlers
from app.core.logging import configure_logging
from app.middleware.request_id import RequestIdMiddleware
from app.middleware.request_logging import RequestLoggingMiddleware
from app.routes import auth, families, health


def create_app(settings: Settings | None = None) -> FastAPI:
    settings = settings or load_settings()
    configure_logging(settings.LOG_LEVEL)
    app = FastAPI(title="Raksha API", version="0.1.0")
    app.state.settings = settings
    app.state.engine = build_engine(settings.DATABASE_URL)
    app.state.session_factory = build_session_factory(app.state.engine)
    app.state.firebase_app = build_firebase_app(settings, name=f"raksha-{uuid.uuid4().hex}")

    app.add_middleware(RequestLoggingMiddleware)
    app.add_middleware(CORSMiddleware, allow_origins=settings.CORS_ORIGINS, allow_credentials=True,
                       allow_methods=["*"], allow_headers=["*"], expose_headers=["X-Request-ID"])
    app.add_middleware(RequestIdMiddleware)
    register_error_handlers(app)
    for router in (health.router, auth.router, families.router):
        app.include_router(router, prefix=API_PREFIX)
    return app
