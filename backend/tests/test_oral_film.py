from __future__ import annotations

from fastapi.testclient import TestClient


def test_oral_film_protocol_and_logging(client: TestClient, auth_headers: dict[str, str]):
    overview = client.get("/api/v1/oral-film", headers=auth_headers)
    assert overview.status_code == 200
    body = overview.json()

    # Schedule comes strictly from protocol definition
    proto = body["protocol"]
    assert proto["code"] == "DKD-OF-PROTO-SIM-V1"
    assert proto["frequency_per_day"] == 2
    assert proto["is_simulation"] is True
    assert [s["slot_key"] for s in proto["schedule_slots"]] == ["morning", "evening"]

    # Non-curative medical disclaimer required
    assert "kandidat terapi adjuvan" in body["medical_disclaimer_id"].lower()
    assert "tidak menggantikan" in body["medical_disclaimer_id"].lower()

    # Invalid protocol slot must fail validation
    bad_slot = client.post(
        "/api/v1/oral-film/logs",
        headers=auth_headers,
        json={"slot_key": "midnight", "dissolution_confirmed": True, "status": "completed"},
    )
    assert bad_slot.status_code == 422

    # Valid protocol slot log succeeds
    create_resp = client.post(
        "/api/v1/oral-film/logs",
        headers=auth_headers,
        json={
            "slot_key": "morning",
            "dissolution_confirmed": True,
            "status": "completed",
            "complaint_notes": "Larut cepat, tidak ada iritasi.",
        },
    )
    assert create_resp.status_code == 201
    created_id = create_resp.json()["id"]

    # Overview reflects updated today slot and adherence
    updated = client.get("/api/v1/oral-film", headers=auth_headers).json()
    assert "morning" in updated["today_completed_slots"]
    assert updated["adherence_7d_pct"] > 0
    assert len(updated["logs"]) == 1

    # Delete log works
    del_resp = client.delete(f"/api/v1/oral-film/logs/{created_id}", headers=auth_headers)
    assert del_resp.status_code == 200
    after_del = client.get("/api/v1/oral-film", headers=auth_headers).json()
    assert len(after_del["logs"]) == 0
