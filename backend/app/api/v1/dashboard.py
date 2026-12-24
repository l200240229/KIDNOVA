from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.init_db import ensure_default_protocol
from app.db.models import ColorimetricAnalysis, Notification, OralFilmLog, RiskAssessment, User
from app.db.session import get_db
from app.services.protocol_service import as_utc

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


@router.get("")
def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    protocol = ensure_default_protocol(db)
    now = datetime.now(timezone.utc)
    today = now.date()

    logs = list(
        db.scalars(
            select(OralFilmLog)
            .where(OralFilmLog.user_id == current_user.id)
            .order_by(OralFilmLog.taken_at.desc())
        )
    )
    today_completed_slots = sorted(
        {l.slot_key for l in logs if l.status == "completed" and as_utc(l.taken_at).date() == today}
    )

    seven_days_ago = now - timedelta(days=7)
    completed_7d = sum(
        1 for l in logs if l.status == "completed" and as_utc(l.taken_at) >= seven_days_ago
    )
    adherence_7d_pct = round(
        min(100.0, (completed_7d / float(max(1, protocol.frequency_per_day * 7))) * 100.0),
        1,
    )

    analyses = list(
        db.scalars(
            select(ColorimetricAnalysis)
            .where(ColorimetricAnalysis.user_id == current_user.id)
            .order_by(ColorimetricAnalysis.captured_at.desc())
        )
    )
    latest_analysis = analyses[0] if analyses else None

    trend_series = [
        {
            "id": a.id,
            "captured_at": a.captured_at.isoformat(),
            "delta_e_2000": a.delta_e_2000,
            "intensity_change_pct": a.intensity_change_pct,
            "aunp_shift_index": a.aunp_shift_index,
            "is_simulation": a.is_simulation,
        }
        for a in reversed(analyses[:10])
    ]

    latest_risk = db.scalar(
        select(RiskAssessment)
        .where(RiskAssessment.user_id == current_user.id)
        .order_by(RiskAssessment.assessed_at.desc())
    )

    notifications = list(
        db.scalars(
            select(Notification)
            .where(Notification.user_id == current_user.id)
            .order_by(Notification.created_at.desc())
            .limit(8)
        )
    )

    recommended_education = [
        {
            "slug": "dkd-uacr-egfr",
            "category": "clinical_basics",
            "title_id": "Mengapa Pemeriksaan UACR dan eGFR Penting untuk Penyandang Diabetes?",
            "title_en": "Why UACR and eGFR Tests Matter for People with Diabetes",
            "summary_id": "Memahami dua pemeriksaan laboratorium standar untuk mendeteksi gangguan ginjal lebih dini.",
            "summary_en": "Understanding the two standard laboratory tests used for early kidney screening.",
            "read_minutes": 4,
        },
        {
            "slug": "product-science-aunps",
            "category": "product_science",
            "title_id": "Sains Produk: Green-Synthesis AuNPs dari Moringa oleifera & Curcuma longa",
            "title_en": "Product Science: Green-Synthesis AuNPs from Moringa oleifera & Curcuma longa",
            "summary_id": "Bagaimana kandidat oral film menggabungkan potensi antioksidan, antiglikasi, dan respons kolorimetri.",
            "summary_en": "How the oral film candidate combines antioxidant, antiglycation, and colorimetric responsiveness.",
            "read_minutes": 5,
        },
    ]

    return {
        "user": {
            "id": current_user.id,
            "full_name": current_user.full_name,
            "preferred_language": current_user.preferred_language,
            "is_demo": current_user.is_demo,
        },
        "oral_film_summary": {
            "protocol_code": protocol.code,
            "protocol_name_id": protocol.name_id,
            "protocol_name_en": protocol.name_en,
            "frequency_per_day": protocol.frequency_per_day,
            "today_completed_count": len(today_completed_slots),
            "today_completed_slots": today_completed_slots,
            "adherence_7d_pct": adherence_7d_pct,
            "schedule_slots": protocol.schedule_slots,
            "total_logs": len(logs),
            "last_log_at": logs[0].taken_at.isoformat() if logs else None,
            "is_simulation": protocol.is_simulation,
        },
        "latest_screening": {
            "id": latest_analysis.id,
            "captured_at": latest_analysis.captured_at.isoformat(),
            "quality_passed": latest_analysis.quality_passed,
            "delta_e_76": latest_analysis.delta_e_76,
            "delta_e_2000": latest_analysis.delta_e_2000,
            "intensity_change_pct": latest_analysis.intensity_change_pct,
            "aunp_shift_index": latest_analysis.aunp_shift_index,
            "rgb_mean": latest_analysis.rgb_mean,
            "lab_mean": latest_analysis.lab_mean,
            "is_simulation": latest_analysis.is_simulation,
        }
        if latest_analysis
        else None,
        "color_trend": trend_series,
        "latest_risk_summary": {
            "id": latest_risk.id,
            "assessed_at": latest_risk.assessed_at.isoformat(),
            "factor_count": latest_risk.factor_count,
            "summary_tier": latest_risk.summary_tier,
            "uacr_egfr_advised": latest_risk.uacr_egfr_advised,
            "is_simulation": latest_risk.is_simulation,
        }
        if latest_risk
        else None,
        "notifications": [
            {
                "id": n.id,
                "category": n.category,
                "title_id": n.title_id,
                "title_en": n.title_en,
                "message_id": n.message_id,
                "message_en": n.message_en,
                "target_route": n.target_route,
                "is_read": n.is_read,
                "is_simulation": n.is_simulation,
                "created_at": n.created_at.isoformat(),
            }
            for n in notifications
        ],
        "recommended_education": recommended_education,
        "medical_disclaimer_id": (
            "KIDNOVA adalah platform pendamping kandidat terapi adjuvan dan skrining awal, bukan alat diagnosis DKD."
        ),
        "medical_disclaimer_en": (
            "KIDNOVA is an adjuvant therapy companion and early screening platform, not a DKD diagnostic device."
        ),
    }


@router.patch("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, Any]:
    notif = db.get(Notification, notification_id)
    if notif is None or notif.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found.",
        )
    notif.is_read = True
    db.commit()
    return {"id": notif.id, "is_read": True}
