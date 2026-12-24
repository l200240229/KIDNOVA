from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy.orm import Session

from app.core.security import encrypt_json
from app.db.models import RiskAssessment, User


RISK_ASSESSMENT_NOTICE_ID = (
    "Ringkasan ini hanya mengevaluasi faktor risiko awal dan BUKAN merupakan diagnosis DKD. "
    "Pemeriksaan laboratorium UACR dan eGFR di fasilitas kesehatan tetap diperlukan."
)
RISK_ASSESSMENT_NOTICE_EN = (
    "This summary evaluates baseline risk factors only and is NOT a DKD diagnosis. "
    "Laboratory UACR and eGFR testing at a healthcare facility remains essential."
)


def evaluate_risk_factors(answers: dict[str, Any]) -> dict[str, Any]:
    """
    Count documented DKD risk factors transparently without making a medical diagnosis.
    """
    factor_count = 0
    if answers.get("has_diabetes"):
        factor_count += 1
        if float(answers.get("diabetes_duration_years") or 0) >= 5.0:
            factor_count += 1
    if answers.get("has_hypertension"):
        factor_count += 1
    if answers.get("has_kidney_family_history"):
        factor_count += 1
    if answers.get("smoking"):
        factor_count += 1
    if answers.get("age_group") in ("45-59", "60_plus"):
        factor_count += 1

    if factor_count <= 1:
        summary_tier = "low_factors"
    elif factor_count <= 3:
        summary_tier = "moderate_factors"
    else:
        summary_tier = "elevated_factors"

    recs_id: list[str] = []
    recs_en: list[str] = []

    if not answers.get("prior_uacr_done") or not answers.get("prior_egfr_done"):
        recs_id.append(
            "Jadwalkan pemeriksaan laboratorium UACR (albuminuria) dan eGFR (laju filtrasi glomerulus) di Puskesmas, klinik, atau rumah sakit terdekat."
        )
        recs_en.append(
            "Schedule laboratory UACR (albuminuria) and eGFR (estimated glomerular filtration rate) tests at a clinic or hospital."
        )
    else:
        recs_id.append(
            "Pertahankan pemantauan UACR dan eGFR secara berkala sesuai jadwal dokter (umumnya minimal 1 kali setahun pada penyandang diabetes)."
        )
        recs_en.append(
            "Maintain periodic UACR and eGFR monitoring as scheduled by your doctor (typically at least annually for people with diabetes)."
        )

    if answers.get("has_diabetes"):
        recs_id.append(
            "Prioritaskan pengendalian glukosa darah (HbA1c) dan kepatuhan obat diabetes yang diresepkan dokter."
        )
        recs_en.append(
            "Prioritize glycemic control (HbA1c) and adherence to prescribed diabetes medications."
        )

    if answers.get("has_hypertension"):
        recs_id.append(
            "Pantau tekanan darah secara rutin dan batasi asupan natrium sesuai anjuran tenaga medis."
        )
        recs_en.append(
            "Monitor blood pressure regularly and limit sodium intake per clinical dietary advice."
        )

    recs_id.append(
        "Gunakan KIDNOVA hanya sebagai pendamping pemantauan; hasil pembacaan warna maupun ringkasan faktor risiko tidak menggantikan keputusan klinis dokter."
    )
    recs_en.append(
        "Use KIDNOVA strictly as a companion monitoring tool; neither colorimetric readouts nor risk factor summaries replace a physician's clinical evaluation."
    )

    return {
        "factor_count": factor_count,
        "summary_tier": summary_tier,
        "recommendations_id": recs_id,
        "recommendations_en": recs_en,
        "uacr_egfr_advised": True,
    }


def save_risk_assessment(db: Session, user: User, answers: dict[str, Any]) -> RiskAssessment:
    evaluated = evaluate_risk_factors(answers)
    record = RiskAssessment(
        user_id=user.id,
        assessed_at=datetime.now(timezone.utc),
        encrypted_answers=encrypt_json(answers) or "",
        factor_count=evaluated["factor_count"],
        summary_tier=evaluated["summary_tier"],
        recommendations_id=evaluated["recommendations_id"],
        recommendations_en=evaluated["recommendations_en"],
        uacr_egfr_advised=True,
        is_simulation=False,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record
