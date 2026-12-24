from __future__ import annotations

from datetime import datetime, time, timezone
from typing import Any, Literal

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.core.security import decrypt_text
from app.db.models import ColorimetricAnalysis, OralFilmLog, User
from app.db.session import get_db

router = APIRouter(prefix="/progress", tags=["progress"])


@router.get("")
def get_unified_progress(
    start_date: str | None = Query(default=None, description="YYYY-MM-DD"),
    end_date: str | None = Query(default=None, description="YYYY-MM-DD"),
    domain: Literal["all", "oral_film", "colorimetric"] = Query(default="all"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    start_dt: datetime | None = None
    end_dt: datetime | None = None

    if start_date:
        start_dt = datetime.combine(datetime.fromisoformat(start_date).date(), time.min, tzinfo=timezone.utc)
    if end_date:
        end_dt = datetime.combine(datetime.fromisoformat(end_date).date(), time.max, tzinfo=timezone.utc)

    oral_film_items: list[dict[str, Any]] = []
    colorimetric_items: list[dict[str, Any]] = []

    if domain in ("all", "oral_film"):
        q_logs = select(OralFilmLog).where(OralFilmLog.user_id == current_user.id)
        if start_dt:
            q_logs = q_logs.where(OralFilmLog.taken_at >= start_dt)
        if end_dt:
            q_logs = q_logs.where(OralFilmLog.taken_at <= end_dt)
        q_logs = q_logs.order_by(OralFilmLog.taken_at.desc())

        for log in db.scalars(q_logs):
            oral_film_items.append(
                {
                    "id": log.id,
                    "domain": "oral_film",
                    "slot_key": log.slot_key,
                    "taken_at": log.taken_at.isoformat(),
                    "dissolution_confirmed": log.dissolution_confirmed,
                    "status": log.status,
                    "complaint_notes": decrypt_text(log.encrypted_complaint_notes),
                    "is_simulation": log.is_simulation,
                }
            )

    if domain in ("all", "colorimetric"):
        q_col = select(ColorimetricAnalysis).where(ColorimetricAnalysis.user_id == current_user.id)
        if start_dt:
            q_col = q_col.where(ColorimetricAnalysis.captured_at >= start_dt)
        if end_dt:
            q_col = q_col.where(ColorimetricAnalysis.captured_at <= end_dt)
        q_col = q_col.order_by(ColorimetricAnalysis.captured_at.desc())

        for c in db.scalars(q_col):
            colorimetric_items.append(
                {
                    "id": c.id,
                    "domain": "colorimetric",
                    "captured_at": c.captured_at.isoformat(),
                    "source_type": c.source_type,
                    "quality_passed": c.quality_passed,
                    "sharpness_score": c.sharpness_score,
                    "lighting_score": c.lighting_score,
                    "position_score": c.position_score,
                    "rgb_mean": c.rgb_mean,
                    "hsv_mean": c.hsv_mean,
                    "lab_mean": c.lab_mean,
                    "delta_e_76": c.delta_e_76,
                    "delta_e_2000": c.delta_e_2000,
                    "intensity_change_pct": c.intensity_change_pct,
                    "aunp_shift_index": c.aunp_shift_index,
                    "baseline_comparison": c.baseline_comparison,
                    "is_simulation": c.is_simulation,
                }
            )

    # Aggregate daily oral film frequency chart (separated cleanly from colorimetry)
    daily_counts: dict[str, dict[str, int]] = {}
    for item in oral_film_items:
        day_key = item["taken_at"][:10]
        if day_key not in daily_counts:
            daily_counts[day_key] = {"completed": 0, "skipped": 0}
        if item["status"] == "completed":
            daily_counts[day_key]["completed"] += 1
        else:
            daily_counts[day_key]["skipped"] += 1

    oral_film_frequency_series = [
        {"date": d, "completed": vals["completed"], "skipped": vals["skipped"]}
        for d, vals in sorted(daily_counts.items())
    ]

    return {
        "filters": {"start_date": start_date, "end_date": end_date, "domain": domain},
        "oral_film_logs": oral_film_items,
        "oral_film_frequency_series": oral_film_frequency_series,
        "colorimetric_analyses": colorimetric_items,
        "scientific_separation_notice_id": (
            "Pemantauan terpisah: Data kepatuhan penggunaan oral film dan data respons kolorimetri ditampilkan "
            "secara independen. Perubahan intensitas warna tidak menunjukkan keberhasilan terapi atau perbaikan fungsi ginjal tanpa bukti klinis."
        ),
        "scientific_separation_notice_en": (
            "Independent tracking: Oral film usage logs and colorimetric readout metrics are analyzed separately. "
            "Changes in color intensity do NOT indicate therapeutic efficacy or improved kidney function without clinical evidence."
        ),
    }
