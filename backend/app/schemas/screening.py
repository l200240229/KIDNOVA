from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel


class QualityIssueOut(BaseModel):
    code: str
    severity: str
    message_id: str
    message_en: str


class ColorimetricAnalyzeResponse(BaseModel):
    analysis_id: str | None = None
    saved_to_history: bool
    captured_at: datetime
    source_type: str
    image_format: str
    quality_passed: bool
    sharpness_score: float
    lighting_score: float
    position_score: float
    film_detected: bool
    quality_issues: list[QualityIssueOut]
    roi_bbox: dict[str, Any] | None = None
    annotated_preview_base64: str | None = None
    rgb_mean: dict[str, float] | None = None
    hsv_mean: dict[str, float] | None = None
    lab_mean: dict[str, float] | None = None
    delta_e_76: float | None = None
    delta_e_2000: float | None = None
    intensity_change_pct: float | None = None
    aunp_shift_index: float | None = None
    baseline_comparison: dict[str, Any] | None = None
    calibration_code: str
    is_simulation: bool = True
    non_diagnostic_notice_id: str
    non_diagnostic_notice_en: str


class ColorimetricHistoryItem(BaseModel):
    id: str
    captured_at: datetime
    source_type: str
    image_format: str
    quality_passed: bool
    sharpness_score: float
    lighting_score: float
    position_score: float
    film_detected: bool
    roi_bbox: dict[str, Any]
    rgb_mean: dict[str, float]
    hsv_mean: dict[str, float]
    lab_mean: dict[str, float]
    delta_e_76: float
    delta_e_2000: float
    intensity_change_pct: float
    aunp_shift_index: float
    baseline_comparison: dict[str, Any]
    is_simulation: bool
