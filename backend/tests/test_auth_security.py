from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy import select

from app.db.models import Notification, OralFilmLog, RiskAssessment, UserProfile


def test_health_check(client: TestClient):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_register_login_and_auth_guards(client: TestClient):
    # Unauthenticated blocked
    assert client.get("/api/v1/dashboard").status_code == 401
    assert client.get("/api/v1/oral-film").status_code == 401
    assert client.get("/api/v1/profile").status_code == 401

    # Invalid registration rejected
    bad_email = client.post(
        "/api/v1/auth/register",
        json={"email": "not-an-email", "password": "Password123!", "full_name": "Ani"},
    )
    assert bad_email.status_code == 422

    short_pw = client.post(
        "/api/v1/auth/register",
        json={"email": "ani@example.com", "password": "123", "full_name": "Ani"},
    )
    assert short_pw.status_code == 422

    # Register and login
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": "ani@example.com",
            "password": "SecurePass!2026",
            "full_name": "Ani Wijaya",
            "preferred_language": "id",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]

    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["email"] == "ani@example.com"

    login_ok = client.post(
        "/api/v1/auth/login",
        json={"email": "ani@example.com", "password": "SecurePass!2026"},
    )
    assert login_ok.status_code == 200

    login_bad = client.post(
        "/api/v1/auth/login",
        json={"email": "ani@example.com", "password": "WrongPassword"},
    )
    assert login_bad.status_code == 401


def test_demo_login_and_dashboard(client: TestClient):
    resp = client.post("/api/v1/auth/demo")
    assert resp.status_code == 200
    data = resp.json()
    assert data["user"]["is_demo"] is True

    headers = {"Authorization": f"Bearer {data['access_token']}"}
    dash = client.get("/api/v1/dashboard", headers=headers)
    assert dash.status_code == 200
    body = dash.json()
    assert body["oral_film_summary"]["is_simulation"] is True
    assert body["latest_screening"]["is_simulation"] is True
    assert len(body["color_trend"]) >= 5
    assert len(body["notifications"]) >= 2


def test_encryption_at_rest_and_user_isolation(
    client: TestClient,
    db_session_factory,
    auth_headers: dict[str, str],
    second_user_headers: dict[str, str],
):
    secret_note = "Keluhan sensitif pasien: sedikit kering di mulut bagian kanan"
    log_resp = client.post(
        "/api/v1/oral-film/logs",
        headers=auth_headers,
        json={
            "slot_key": "morning",
            "dissolution_confirmed": True,
            "status": "completed",
            "complaint_notes": secret_note,
        },
    )
    assert log_resp.status_code == 201
    log_id = log_resp.json()["id"]
    assert log_resp.json()["complaint_notes"] == secret_note

    prof_resp = client.put(
        "/api/v1/profile",
        headers=auth_headers,
        json={"age": 54, "has_diabetes": True, "health_notes": "HbA1c terakhir 7.4%"},
    )
    assert prof_resp.status_code == 200

    risk_resp = client.post(
        "/api/v1/profile/risk-assessments",
        headers=auth_headers,
        json={
            "has_diabetes": True,
            "diabetes_duration_years": 7.0,
            "has_hypertension": True,
            "has_kidney_family_history": False,
            "prior_uacr_done": False,
            "prior_egfr_done": False,
            "smoking": False,
            "age_group": "45-59",
        },
    )
    assert risk_resp.status_code == 201

    # Verify DB columns hold encrypted ciphertext, not plaintext
    with db_session_factory() as raw_db:
        raw_log = raw_db.get(OralFilmLog, log_id)
        assert raw_log is not None
        assert raw_log.encrypted_complaint_notes is not None
        assert raw_log.encrypted_complaint_notes.startswith("enc:v1:")
        assert secret_note not in raw_log.encrypted_complaint_notes

        raw_prof = raw_db.scalar(select(UserProfile).where(UserProfile.age == 54))
        assert raw_prof is not None
        assert raw_prof.encrypted_health_notes is not None
        assert raw_prof.encrypted_health_notes.startswith("enc:v1:")
        assert "7.4%" not in raw_prof.encrypted_health_notes

        raw_risk = raw_db.scalar(select(RiskAssessment))
        assert raw_risk is not None
        assert raw_risk.encrypted_answers.startswith("enc:v1:")

        # Find user 1 notification
        notif = raw_db.scalar(select(Notification))
        assert notif is not None
        notif_id = notif.id

    # Cross-user access isolation
    del_other = client.delete(f"/api/v1/oral-film/logs/{log_id}", headers=second_user_headers)
    assert del_other.status_code == 404

    other_list = client.get("/api/v1/oral-film", headers=second_user_headers)
    assert other_list.status_code == 200
    assert len(other_list.json()["logs"]) == 0

    mark_other = client.patch(
        f"/api/v1/dashboard/notifications/{notif_id}/read",
        headers=second_user_headers,
    )
    assert mark_other.status_code == 404
