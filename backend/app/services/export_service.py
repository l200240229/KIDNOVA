from __future__ import annotations

import csv
import io
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import decrypt_json, decrypt_text
from app.db.models import ColorimetricAnalysis, OralFilmLog, RiskAssessment, User, UserProfile


def build_user_export_payload(db: Session, user: User) -> dict[str, Any]:
    profile = db.get(UserProfile, user.id)
    oral_logs = list(
        db.scalars(
            select(OralFilmLog)
            .where(OralFilmLog.user_id == user.id)
            .order_by(OralFilmLog.taken_at.desc())
        )
    )
    colorimetric = list(
        db.scalars(
            select(ColorimetricAnalysis)
            .where(ColorimetricAnalysis.user_id == user.id)
            .order_by(ColorimetricAnalysis.captured_at.desc())
        )
    )
    risks = list(
        db.scalars(
            select(RiskAssessment)
            .where(RiskAssessment.user_id == user.id)
            .order_by(RiskAssessment.assessed_at.desc())
        )
    )

    return {
        "disclaimer": (
            "KIDNOVA export contains separated companion logs, prototype colorimetric data, "
            "and non-diagnostic risk factor summaries. It is not a clinical diagnosis."
        ),
        "user": {
            "email": user.email,
            "full_name": user.full_name,
            "preferred_language": user.preferred_language,
        },
        "profile": {
            "age": profile.age if profile else None,
            "sex": profile.sex if profile else None,
            "has_diabetes": profile.has_diabetes if profile else False,
            "diabetes_type": profile.diabetes_type if profile else None,
            "diabetes_duration_years": profile.diabetes_duration_years if profile else None,
            "has_hypertension": profile.has_hypertension if profile else False,
            "has_kidney_family_history": profile.has_kidney_family_history if profile else False,
            "health_notes": decrypt_text(profile.encrypted_health_notes) if profile else None,
        },
        "oral_film_logs": [
            {
                "id": log.id,
                "slot_key": log.slot_key,
                "taken_at": log.taken_at.isoformat(),
                "dissolution_confirmed": log.dissolution_confirmed,
                "status": log.status,
                "complaint_notes": decrypt_text(log.encrypted_complaint_notes),
                "is_simulation": log.is_simulation,
            }
            for log in oral_logs
        ],
        "colorimetric_analyses": [
            {
                "id": c.id,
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
                "is_simulation": c.is_simulation,
            }
            for c in colorimetric
        ],
        "risk_assessments": [
            {
                "id": r.id,
                "assessed_at": r.assessed_at.isoformat(),
                "factor_count": r.factor_count,
                "summary_tier": r.summary_tier,
                "answers": decrypt_json(r.encrypted_answers),
                "uacr_egfr_advised": r.uacr_egfr_advised,
                "is_simulation": r.is_simulation,
            }
            for r in risks
        ],
    }


def build_user_export_csv(db: Session, user: User) -> str:
    payload = build_user_export_payload(db, user)
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "domain",
            "record_id",
            "timestamp",
            "primary_metric",
            "secondary_metric",
            "details",
            "is_simulation",
        ]
    )

    for log in payload["oral_film_logs"]:
        writer.writerow(
            [
                "oral_film_usage",
                log["id"],
                log["taken_at"],
                f"slot={log['slot_key']}",
                f"status={log['status']}",
                log["complaint_notes"] or "",
                log["is_simulation"],
            ]
        )

    for col in payload["colorimetric_analyses"]:
        writer.writerow(
            [
                "colorimetric_analysis",
                col["id"],
                col["captured_at"],
                f"deltaE2000={col['delta_e_2000']}",
                f"intensity_change_pct={col['intensity_change_pct']}",
                f"RGB={col['rgb_mean']};LAB={col['lab_mean']}",
                col["is_simulation"],
            ]
        )

    for risk in payload["risk_assessments"]:
        writer.writerow(
            [
                "risk_factor_assessment",
                risk["id"],
                risk["assessed_at"],
                f"tier={risk['summary_tier']}",
                f"factors={risk['factor_count']}",
                "Non-diagnostic summary; UACR/eGFR recommended",
                risk["is_simulation"],
            ]
        )

    return buf.getvalue()
