from __future__ import annotations

import cv2
import numpy as np
from fastapi.testclient import TestClient

from scripts.generate_sample_images import (
    make_blurry_oral_film_png,
    make_dark_oral_film_png,
    make_empty_background_png,
    make_offcenter_oral_film_png,
    make_valid_oral_film_png,
)


def test_screening_valid_png_and_jpeg(client: TestClient, auth_headers: dict[str, str]):
    valid_png = make_valid_oral_film_png()
    resp = client.post(
        "/api/v1/screening/analyze",
        headers=auth_headers,
        files={"file": ("oral_film.png", valid_png, "image/png")},
        data={"source_type": "upload"},
    )
    assert resp.status_code == 200
    body = resp.json()

    assert body["quality_passed"] is True
    assert body["film_detected"] is True
    assert body["saved_to_history"] is True
    assert body["analysis_id"] is not None
    assert body["image_format"] == "PNG"
    assert body["is_simulation"] is True
    assert body["roi_bbox"] is not None
    assert body["annotated_preview_base64"].startswith("data:image/jpeg;base64,")

    # Color metrics populated
    assert set(body["rgb_mean"].keys()) == {"r", "g", "b"}
    assert set(body["hsv_mean"].keys()) == {"h", "s", "v"}
    assert set(body["lab_mean"].keys()) == {"l", "a", "b"}
    assert body["delta_e_76"] >= 0
    assert body["delta_e_2000"] >= 0
    assert 0 <= body["intensity_change_pct"] <= 100

    # Ensure NO DKD diagnostic risk classification is emitted
    assert "dkd_risk_level" not in body
    assert "diagnosis" not in body
    assert "bukan kategori risiko dkd" in body["non_diagnostic_notice_id"].lower()

    # Also test JPG upload
    arr = np.frombuffer(valid_png, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    ok, jpg_buf = cv2.imencode(".jpg", img, [int(cv2.IMWRITE_JPEG_QUALITY), 92])
    assert ok
    jpg_resp = client.post(
        "/api/v1/screening/analyze",
        headers=auth_headers,
        files={"file": ("oral_film.jpg", jpg_buf.tobytes(), "image/jpeg")},
        data={"source_type": "camera"},
    )
    assert jpg_resp.status_code == 200
    assert jpg_resp.json()["quality_passed"] is True
    assert jpg_resp.json()["image_format"] == "JPEG"
    assert jpg_resp.json()["source_type"] == "camera"

    # History contains both saved analyses
    overview = client.get("/api/v1/screening", headers=auth_headers).json()
    assert len(overview["history"]) == 2


def test_screening_quality_gates_reject_bad_images(client: TestClient, auth_headers: dict[str, str]):
    cases = [
        ("blurry.png", make_blurry_oral_film_png(), "blurry_image"),
        ("dark.png", make_dark_oral_film_png(), "too_dark"),
        ("empty.png", make_empty_background_png(), "film_not_detected"),
        ("offcenter.png", make_offcenter_oral_film_png(), "misaligned_position"),
    ]

    for fname, raw, expected_issue in cases:
        resp = client.post(
            "/api/v1/screening/analyze",
            headers=auth_headers,
            files={"file": (fname, raw, "image/png")},
            data={"source_type": "upload"},
        )
        assert resp.status_code == 200, f"Unexpected failure for {fname}: {resp.text}"
        body = resp.json()
        assert body["quality_passed"] is False, f"{fname} should have failed quality gate"
        assert body["saved_to_history"] is False
        assert body["analysis_id"] is None
        assert body["rgb_mean"] is None
        issue_codes = {i["code"] for i in body["quality_issues"]}
        assert expected_issue in issue_codes, f"Expected {expected_issue} in {issue_codes} for {fname}"

    # None of the failed quality gates were saved
    overview = client.get("/api/v1/screening", headers=auth_headers).json()
    assert len(overview["history"]) == 0


def test_screening_rejects_invalid_file_bytes(client: TestClient, auth_headers: dict[str, str]):
    resp = client.post(
        "/api/v1/screening/analyze",
        headers=auth_headers,
        files={"file": ("fake.png", b"not-a-real-image-payload", "image/png")},
        data={"source_type": "upload"},
    )
    assert resp.status_code == 400


def test_screening_demo_sample_endpoint(client: TestClient, auth_headers: dict[str, str]):
    ok_resp = client.post("/api/v1/screening/demo-sample?sample_kind=valid_shifted", headers=auth_headers)
    assert ok_resp.status_code == 200
    assert ok_resp.json()["quality_passed"] is True
    assert ok_resp.json()["saved_to_history"] is True

    bad_resp = client.post("/api/v1/screening/demo-sample?sample_kind=blurry", headers=auth_headers)
    assert bad_resp.status_code == 200
    assert bad_resp.json()["quality_passed"] is False
    assert bad_resp.json()["saved_to_history"] is False


def test_screening_in_mouth_tongue_oral_film(client: TestClient, auth_headers: dict[str, str]):
    """In-mouth / tongue-placed oral film capture with room/shirt background should pass."""
    rng = np.random.default_rng(99)
    # Simulated room/shirt background with moderate texture (not uniform white card)
    img = np.full((480, 640, 3), (125, 130, 140), dtype=np.uint8)
    img[:260, :] = (165, 170, 175)
    img[320:, :] = (55, 60, 72)
    noise = rng.integers(-8, 9, size=img.shape, dtype=np.int16)
    img = np.clip(img.astype(np.int16) + noise, 0, 255).astype(np.uint8)

    # Dark oral cavity + warm pink/amber tongue/oral-film region centered inside guide box
    cv2.ellipse(img, (320, 255), (85, 62), 0, 0, 360, (48, 42, 68), -1)
    cv2.ellipse(img, (320, 268), (56, 46), 0, 0, 360, (118, 128, 198), -1)

    ok, buf = cv2.imencode(".jpg", img, [int(cv2.IMWRITE_JPEG_QUALITY), 92])
    assert ok

    resp = client.post(
        "/api/v1/screening/analyze",
        headers=auth_headers,
        files={"file": ("tongue_oral_film.jpg", buf.tobytes(), "image/jpeg")},
        data={"source_type": "camera"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["quality_passed"] is True, f"Expected tongue ROI pass, got issues: {body['quality_issues']}"
    assert body["film_detected"] is True
    assert body["saved_to_history"] is True
    assert body["roi_bbox"] is not None


def test_screening_rejects_random_non_mouth_scene(client: TestClient, auth_headers: dict[str, str]):
    """Random room/wall/shirt/closed-face scene without open mouth & tongue must be rejected."""
    rng = np.random.default_rng(123)
    img = np.full((480, 640, 3), (120, 128, 138), dtype=np.uint8)
    img[:220, :] = (165, 170, 175)
    img[330:, :] = (48, 52, 66)
    # Draw a closed-face/skin oval and shirt pattern, but NO dark open oral cavity + tongue
    cv2.ellipse(img, (320, 210), (70, 90), 0, 0, 360, (125, 148, 185), -1)
    cv2.rectangle(img, (210, 315), (430, 470), (42, 95, 165), -1)
    noise = rng.integers(-6, 7, size=img.shape, dtype=np.int16)
    img = np.clip(img.astype(np.int16) + noise, 0, 255).astype(np.uint8)

    ok, buf = cv2.imencode(".jpg", img, [int(cv2.IMWRITE_JPEG_QUALITY), 92])
    assert ok

    resp = client.post(
        "/api/v1/screening/analyze",
        headers=auth_headers,
        files={"file": ("random_scene.jpg", buf.tobytes(), "image/jpeg")},
        data={"source_type": "camera"},
    )
    assert resp.status_code == 200
    body = resp.json()
    assert body["quality_passed"] is False
    assert body["film_detected"] is False
    assert body["saved_to_history"] is False
    issue_codes = {i["code"] for i in body["quality_issues"]}
    assert "film_not_detected" in issue_codes
