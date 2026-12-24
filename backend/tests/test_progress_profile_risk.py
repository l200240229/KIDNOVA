from __future__ import annotations

from fastapi.testclient import TestClient


def test_progress_filters_and_domain_separation(client: TestClient, auth_headers: dict[str, str]):
    # Create 1 oral film log & 1 screening reading
    client.post(
        "/api/v1/oral-film/logs",
        headers=auth_headers,
        json={"slot_key": "evening", "dissolution_confirmed": True, "status": "completed"},
    )
    client.post("/api/v1/screening/demo-sample?sample_kind=valid", headers=auth_headers)

    all_prog = client.get("/api/v1/progress?domain=all", headers=auth_headers)
    assert all_prog.status_code == 200
    body = all_prog.json()
    assert len(body["oral_film_logs"]) == 1
    assert len(body["colorimetric_analyses"]) == 1
    assert "tidak menunjukkan keberhasilan terapi" in body["scientific_separation_notice_id"].lower()

    only_film = client.get("/api/v1/progress?domain=oral_film", headers=auth_headers).json()
    assert len(only_film["oral_film_logs"]) == 1
    assert len(only_film["colorimetric_analyses"]) == 0

    only_col = client.get("/api/v1/progress?domain=colorimetric", headers=auth_headers).json()
    assert len(only_col["oral_film_logs"]) == 0
    assert len(only_col["colorimetric_analyses"]) == 1

    # Future date range returns empty safely
    future = client.get("/api/v1/progress?start_date=2099-01-01", headers=auth_headers).json()
    assert future["oral_film_logs"] == []
    assert future["colorimetric_analyses"] == []


def test_education_hub_content_and_no_pkm_or_emoji(client: TestClient):
    resp = client.get("/api/v1/education")
    assert resp.status_code == 200
    body = resp.json()
    categories = {a["category"] for a in body["articles"]}
    assert "product_science" in categories
    assert "clinical_basics" in categories
    assert "screening_labs" in categories
    assert len(body["faqs"]) >= 4

    serialized = resp.text.lower()
    assert "pkm" not in serialized


def test_profile_settings_risk_assessment_and_export(client: TestClient, auth_headers: dict[str, str]):
    upd = client.put(
        "/api/v1/profile",
        headers=auth_headers,
        json={
            "age": 48,
            "sex": "female",
            "has_diabetes": True,
            "diabetes_type": "type_2",
            "diabetes_duration_years": 6.0,
            "has_hypertension": True,
            "has_kidney_family_history": True,
        },
    )
    assert upd.status_code == 200
    assert upd.json()["age"] == 48
    assert upd.json()["has_hypertension"] is True

    settings_upd = client.put(
        "/api/v1/profile/settings",
        headers=auth_headers,
        json={
            "health_data_consent": True,
            "usage_reminder_enabled": True,
            "screening_reminder_enabled": False,
            "morning_reminder_time": "06:45",
            "evening_reminder_time": "20:15",
        },
    )
    assert settings_upd.status_code == 200
    assert settings_upd.json()["morning_reminder_time"] == "06:45"
    assert settings_upd.json()["screening_reminder_enabled"] is False

    risk = client.post(
        "/api/v1/profile/risk-assessments",
        headers=auth_headers,
        json={
            "has_diabetes": True,
            "diabetes_duration_years": 6.0,
            "has_hypertension": True,
            "has_kidney_family_history": True,
            "prior_uacr_done": False,
            "prior_egfr_done": False,
            "smoking": False,
            "age_group": "45-59",
        },
    )
    assert risk.status_code == 201
    r_body = risk.json()
    assert r_body["summary_tier"] == "elevated_factors"
    assert r_body["uacr_egfr_advised"] is True
    assert "bukan merupakan diagnosis" in r_body["non_diagnostic_notice_id"].lower()

    export_json = client.get("/api/v1/profile/export?format=json", headers=auth_headers)
    assert export_json.status_code == 200
    assert "application/json" in export_json.headers["content-type"]
    assert len(export_json.json()["risk_assessments"]) == 1

    export_csv = client.get("/api/v1/profile/export?format=csv", headers=auth_headers)
    assert export_csv.status_code == 200
    assert "text/csv" in export_csv.headers["content-type"]
    assert "risk_factor_assessment" in export_csv.text
