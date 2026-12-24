from __future__ import annotations

import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import auth, dashboard, education, oral_film, profile, progress, screening
from app.core.config import get_settings


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    if os.getenv("VERCEL") or settings.app_env == "production":
        from app.db.init_db import init_schema, seed_demo_user
        from app.db.session import SessionLocal

        init_schema()
        db = SessionLocal()
        try:
            seed_demo_user(db)
            db.commit()
        finally:
            db.close()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        description="KIDNOVA backend API for responsive oral film companion, OpenCV colorimetry, and risk screening.",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/health")
    def health_check() -> dict[str, str]:
        return {"status": "ok", "service": "kidnova-api"}

    api_prefix = "/api/v1"
    app.include_router(auth.router, prefix=api_prefix)
    app.include_router(dashboard.router, prefix=api_prefix)
    app.include_router(oral_film.router, prefix=api_prefix)
    app.include_router(screening.router, prefix=api_prefix)
    app.include_router(progress.router, prefix=api_prefix)
    app.include_router(education.router, prefix=api_prefix)
    app.include_router(profile.router, prefix=api_prefix)

    return app


app = create_app()
