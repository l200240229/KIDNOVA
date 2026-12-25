from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import DEFAULT_CALIBRATION_CONFIG, get_settings
from app.core.deps import get_current_user
from app.db.init_db import ensure_default_calibration
from app.db.models import ColorimetricAnalysis, User
from app.db.session import get_db
from app.schemas.screening import ColorimetricAnalyzeResponse, ColorimetricHistoryItem
from app.services.colorimetry_service import analyze_oral_film_image
from scripts.generate_sample_images import (
    make_blurry_oral_film_png,
    make_dark_oral_film_png,
    make_empty_background_png,
    make_offcenter_oral_film_png,
    make_valid_oral_film_png,
)

router = APIRouter(prefix="/screening", tags=["smart-screening"])

NON_DIAGNOSTIC_NOTICE_ID = (
    "Data Simulasi / Prototype: Nilai RGB, HSV, CIELAB, dan persentase perubahan intensitas "
    "bukan kategori risiko DKD maupun diagnosis ginjal sebelum hubungan dengan biomarker tervalidasi secara klinis."
)
NON_DIAGNOSTIC_NOTICE_EN = (
    "Simulation / Prototype Data: RGB, HSV, CIELAB, and intensity change values do NOT classify DKD risk "
    "or diagnose kidney status until clinically validated against kidney biomarkers."
)


def _persist_if_passed(
    db: Session,
    user: User,
    cal_id: str,
    cal_code: str,
    source_type: str,
    result,
) -> ColorimetricAnalyzeResponse:
    now = datetime.now(timezone.utc)
    analysis_id: str | None = None
    saved = False

    if result.quality_passed:
        record = ColorimetricAnalysis(
            user_id=user.id,
            calibration_id=cal_id,
            captured_at=now,
            source_type=source_type,
            image_format=result.image_format,
            quality_passed=True,
            sharpness_score=result.sharpness_score,
            lighting_score=result.lighting_score,
            position_score=result.position_score,
            film_detected=result.film_detected,
            quality_issues=result.quality_issues,
            roi_bbox=result.roi_bbox or {},
            rgb_mean=result.rgb_mean or {},
            hsv_mean=result.hsv_mean or {},
            lab_mean=result.lab_mean or {},
            delta_e_76=result.delta_e_76 or 0.0,
            delta_e_2000=result.delta_e_2000 or 0.0,
            intensity_change_pct=result.intensity_change_pct or 0.0,
            aunp_shift_index=result.aunp_shift_index or 0.0,
            baseline_comparison=result.baseline_comparison or {},
            is_simulation=True,
        )
        db.add(record)
        db.commit()
        db.refresh(record)
        analysis_id = record.id
        saved = True

    return ColorimetricAnalyzeResponse(
        analysis_id=analysis_id,
        saved_to_history=saved,
        captured_at=now,
        source_type=source_type,
        image_format=result.image_format,
        quality_passed=result.quality_passed,
        sharpness_score=result.sharpness_score,
        lighting_score=result.lighting_score,
        position_score=result.position_score,
        film_detected=result.film_detected,
        quality_issues=result.quality_issues,
        roi_bbox=result.roi_bbox,
        annotated_preview_base64=result.annotated_preview_base64,
        rgb_mean=result.rgb_mean,
        hsv_mean=result.hsv_mean,
        lab_mean=result.lab_mean,
        delta_e_76=result.delta_e_76,
        delta_e_2000=result.delta_e_2000,
        intensity_change_pct=result.intensity_change_pct,
        aunp_shift_index=result.aunp_shift_index,
        baseline_comparison=result.baseline_comparison,
        calibration_code=cal_code,
        is_simulation=True,
        non_diagnostic_notice_id=NON_DIAGNOSTIC_NOTICE_ID,
        non_diagnostic_notice_en=NON_DIAGNOSTIC_NOTICE_EN,
    )


@router.get("")
def get_screening_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    cal = ensure_default_calibration(db)
    history = list(
        db.scalars(
            select(ColorimetricAnalysis)
            .where(ColorimetricAnalysis.user_id == current_user.id)
            .order_by(ColorimetricAnalysis.captured_at.desc())
            .limit(30)
        )
    )
    return {
        "calibration": {
            "code": cal.code,
            "name_id": cal.name_id,
            "name_en": cal.name_en,
            "baseline_rgb": cal.baseline_rgb,
            "baseline_hsv": cal.baseline_hsv,
            "baseline_lab": cal.baseline_lab,
            "quality_thresholds": cal.quality_thresholds,
            "calibration_params": cal.calibration_params,
            "is_simulation": cal.is_simulation,
        },
        "capture_guidelines": [
            {
                "key": "lighting",
                "title_id": "Pencahayaan Merata",
                "title_en": "Even Illumination",
                "desc_id": "Ambil foto di ruangan terang dengan cahaya merata dan matikan flash langsung untuk menghindari pantulan silau.",
                "desc_en": "Capture in bright, even room light and turn off direct flash to avoid specular glare.",
            },
            {
                "key": "background",
                "title_id": "Fokus Area Lidah / Rongga Mulut",
                "title_en": "Focus on Tongue / Oral Cavity",
                "desc_id": "Setelah oral film ditempelkan di mulut/lidah dan bereaksi, buka mulut dengan jelas dan posisikan area lidah/oral film di dalam kotak panduan.",
                "desc_en": "After placing the oral film in the mouth/tongue, open clearly and align the tongue/oral film zone inside the center guide box.",
            },
            {
                "key": "distance",
                "title_id": "Jarak 15-25 cm & Stabil",
                "title_en": "15-25 cm Distance & Steady",
                "desc_id": "Tahan kamera dengan stabil pada jarak 15-25 cm agar area lidah atau oral film tampak tajam dan tidak buram.",
                "desc_en": "Hold the camera steady 15-25 cm away so the tongue or oral film region appears crisp and focused.",
            },
        ],
        "history": [
            ColorimetricHistoryItem(
                id=h.id,
                captured_at=h.captured_at,
                source_type=h.source_type,
                image_format=h.image_format,
                quality_passed=h.quality_passed,
                sharpness_score=h.sharpness_score,
                lighting_score=h.lighting_score,
                position_score=h.position_score,
                film_detected=h.film_detected,
                roi_bbox=h.roi_bbox,
                rgb_mean=h.rgb_mean,
                hsv_mean=h.hsv_mean,
                lab_mean=h.lab_mean,
                delta_e_76=h.delta_e_76,
                delta_e_2000=h.delta_e_2000,
                intensity_change_pct=h.intensity_change_pct,
                aunp_shift_index=h.aunp_shift_index,
                baseline_comparison=h.baseline_comparison,
                is_simulation=h.is_simulation,
            )
            for h in history
        ],
        "non_diagnostic_notice_id": NON_DIAGNOSTIC_NOTICE_ID,
        "non_diagnostic_notice_en": NON_DIAGNOSTIC_NOTICE_EN,
    }


@router.post("/analyze", response_model=ColorimetricAnalyzeResponse)
async def analyze_image(
    file: UploadFile = File(...),
    source_type: Literal["camera", "upload", "demo_sample"] = Form("upload"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ColorimetricAnalyzeResponse:
    settings = get_settings()
    raw_bytes = await file.read()
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(raw_bytes) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="Uploaded image exceeds the 8 MB size limit.",
        )

    cal = ensure_default_calibration(db)
    cal_dict = {
        "baseline_rgb": cal.baseline_rgb,
        "baseline_hsv": cal.baseline_hsv,
        "baseline_lab": cal.baseline_lab,
        "quality_thresholds": cal.quality_thresholds,
        "calibration_params": cal.calibration_params,
    }
    try:
        result = analyze_oral_film_image(raw_bytes, cal_dict)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    return _persist_if_passed(db, current_user, cal.id, cal.code, source_type, result)


@router.post("/demo-sample", response_model=ColorimetricAnalyzeResponse)
def analyze_demo_sample(
    sample_kind: Literal["valid", "valid_shifted", "blurry", "dark", "empty", "offcenter"] = Query("valid"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ColorimetricAnalyzeResponse:
    sample_generators = {
        "valid": lambda: make_valid_oral_film_png((96, 152, 198)),
        "valid_shifted": lambda: make_valid_oral_film_png((118, 128, 178)),
        "blurry": make_blurry_oral_film_png,
        "dark": make_dark_oral_film_png,
        "empty": make_empty_background_png,
        "offcenter": make_offcenter_oral_film_png,
    }
    raw_bytes = sample_generators[sample_kind]()

    cal = ensure_default_calibration(db)
    cal_dict = {
        "baseline_rgb": cal.baseline_rgb,
        "baseline_hsv": cal.baseline_hsv,
        "baseline_lab": cal.baseline_lab,
        "quality_thresholds": cal.quality_thresholds,
        "calibration_params": cal.calibration_params,
    }
    result = analyze_oral_film_image(raw_bytes, cal_dict)
    return _persist_if_passed(db, current_user, cal.id, cal.code, "demo_sample", result)


def _stateless_response(
    source_type: str,
    result,
) -> ColorimetricAnalyzeResponse:
    now = datetime.now(timezone.utc)
    return ColorimetricAnalyzeResponse(
        analysis_id=None,
        saved_to_history=False,
        captured_at=now,
        source_type=source_type,
        image_format=result.image_format,
        quality_passed=result.quality_passed,
        sharpness_score=result.sharpness_score,
        lighting_score=result.lighting_score,
        position_score=result.position_score,
        film_detected=result.film_detected,
        quality_issues=result.quality_issues,
        roi_bbox=result.roi_bbox,
        annotated_preview_base64=result.annotated_preview_base64,
        rgb_mean=result.rgb_mean,
        hsv_mean=result.hsv_mean,
        lab_mean=result.lab_mean,
        delta_e_76=result.delta_e_76,
        delta_e_2000=result.delta_e_2000,
        intensity_change_pct=result.intensity_change_pct,
        aunp_shift_index=result.aunp_shift_index,
        baseline_comparison=result.baseline_comparison,
        calibration_code=DEFAULT_CALIBRATION_CONFIG["code"],
        is_simulation=True,
        non_diagnostic_notice_id=NON_DIAGNOSTIC_NOTICE_ID,
        non_diagnostic_notice_en=NON_DIAGNOSTIC_NOTICE_EN,
    )


@router.post("/opencv-analyze", response_model=ColorimetricAnalyzeResponse)
async def stateless_opencv_analyze(
    file: UploadFile = File(...),
    source_type: Literal["camera", "upload", "demo_sample"] = Form("upload"),
) -> ColorimetricAnalyzeResponse:
    settings = get_settings()
    raw_bytes = await file.read()
    if len(raw_bytes) == 0:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")
    if len(raw_bytes) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="Uploaded image exceeds the 8 MB size limit.",
        )
    try:
        result = analyze_oral_film_image(raw_bytes, DEFAULT_CALIBRATION_CONFIG)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    return _stateless_response(source_type, result)


@router.post("/opencv-demo-sample", response_model=ColorimetricAnalyzeResponse)
def stateless_opencv_demo_sample(
    sample_kind: Literal["valid", "valid_shifted", "blurry", "dark", "empty", "offcenter"] = Query("valid"),
) -> ColorimetricAnalyzeResponse:
    sample_generators = {
        "valid": lambda: make_valid_oral_film_png((96, 152, 198)),
        "valid_shifted": lambda: make_valid_oral_film_png((118, 128, 178)),
        "blurry": make_blurry_oral_film_png,
        "dark": make_dark_oral_film_png,
        "empty": make_empty_background_png,
        "offcenter": make_offcenter_oral_film_png,
    }
    raw_bytes = sample_generators[sample_kind]()
    result = analyze_oral_film_image(raw_bytes, DEFAULT_CALIBRATION_CONFIG)
    return _stateless_response("demo_sample", result)
