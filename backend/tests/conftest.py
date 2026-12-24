from __future__ import annotations

import os
from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.db.base import Base
from app.db.init_db import ensure_default_calibration, ensure_default_protocol
from app.db.session import get_db
from app.main import create_app


@pytest.fixture()
def db_session_factory(tmp_path: Path):
    test_pg_url = os.environ.get("TEST_DATABASE_URL") or get_settings().test_database_url
    if test_pg_url:
        engine = create_engine(test_pg_url, pool_pre_ping=True)
    else:
        db_file = tmp_path / "test_dkd.db"
        engine = create_engine(
            f"sqlite+pysqlite:///{db_file}",
            connect_args={"check_same_thread": False},
        )

    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

    with TestingSessionLocal() as db:
        ensure_default_protocol(db)
        ensure_default_calibration(db)
        db.commit()

    yield TestingSessionLocal
    engine.dispose()


@pytest.fixture()
def db(db_session_factory) -> Generator[Session, None, None]:
    session = db_session_factory()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture()
def client(db_session_factory) -> Generator[TestClient, None, None]:
    app = create_app()

    def override_get_db() -> Generator[Session, None, None]:
        session = db_session_factory()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def auth_headers(client: TestClient) -> dict[str, str]:
    resp = client.post(
        "/api/v1/auth/register",
        json={
            "email": "patient.one@example.com",
            "password": "StrongPassword!2026",
            "full_name": "Siti Rahayu",
            "preferred_language": "id",
            "health_data_consent": True,
        },
    )
    assert resp.status_code == 201
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def second_user_headers(client: TestClient) -> dict[str, str]:
    resp = client.post(
        "/api/v1/auth/register",
        json={
            "email": "patient.two@example.com",
            "password": "StrongPassword!2026",
            "full_name": "Ahmad Fauzi",
            "preferred_language": "en",
            "health_data_consent": True,
        },
    )
    assert resp.status_code == 201
    token = resp.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
