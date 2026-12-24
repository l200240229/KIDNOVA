from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, Query
from fastapi.responses import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.core.security import decrypt_json, decrypt_text, encrypt_text
from app.db.models import RiskAssessment, User, UserConsentAndSettings, UserProfile
from app.db.session import get_db
from app.schemas.profile import (
    ConsentSettingsUpdateRequest,
    ProfileOut,
    ProfileUpdateRequest,
    RiskAssessmentOut,
    RiskAssessmentRequest,
)
from app.services.export_service import build_user_export_csv, build_user_export_payload
from app.services.risk_service import (
    RISK_ASSESSMENT_NOTICE_EN,
    RISK_ASSESSMENT_NOTICE_ID,
    save_risk_assessment,
)

router = APIRouter(prefix="/profile", tags=["profile"])


def _ensure_profile_and_consent(db: Session, user: User) -> tuple[UserProfile, UserConsentAndSettings]:
    profile = db.get(UserProfile, user.id)
    if profile is None:
        profile = UserProfile(user_id=user.id)
        db.add(profile)
        db.flush()

    consent = db.get(UserConsentAndSettings, user.id)
    if consent is None:
        consent = UserConsentAndSettings(user_id=user.id)
        db.add(consent)
        db.flush()
    return profile, consent


def _build_profile_out(user: User, profile: UserProfile, consent: UserConsentAndSettings) -> ProfileOut:
    return ProfileOut(
        email=user.email,
        full_name=user.full_name,
        preferred_language=user.preferred_language,  # type: ignore[arg-type]
        age=profile.age,
        sex=profile.sex,
        has_diabetes=profile.has_diabetes,
        diabetes_type=profile.diabetes_type,
        diabetes_duration_years=profile.diabetes_duration_years,
        has_hypertension=profile.has_hypertension,
        has_kidney_family_history=profile.has_kidney_family_history,
        prior_uacr_known=profile.prior_uacr_known,
        prior_egfr_known=profile.prior_egfr_known,
        health_notes=decrypt_text(profile.encrypted_health_notes),
        health_data_consent=consent.health_data_consent,
        consent_version=consent.consent_version,
        consent_updated_at=consent.consent_updated_at,
        usage_reminder_enabled=consent.usage_reminder_enabled,
        screening_reminder_enabled=consent.screening_reminder_enabled,
        morning_reminder_time=consent.morning_reminder_time,
        evening_reminder_time=consent.evening_reminder_time,
    )


@router.get("", response_model=ProfileOut)
def get_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileOut:
    profile, consent = _ensure_profile_and_consent(db, current_user)
    db.commit()
    return _build_profile_out(current_user, profile, consent)


@router.put("", response_model=ProfileOut)
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileOut:
    profile, consent = _ensure_profile_and_consent(db, current_user)

    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.preferred_language is not None:
        current_user.preferred_language = payload.preferred_language
    if payload.age is not None:
        profile.age = payload.age
    if payload.sex is not None:
        profile.sex = payload.sex
    if payload.has_diabetes is not None:
        profile.has_diabetes = payload.has_diabetes
    if payload.diabetes_type is not None:
        profile.diabetes_type = payload.diabetes_type
    if payload.diabetes_duration_years is not None:
        profile.diabetes_duration_years = payload.diabetes_duration_years
    if payload.has_hypertension is not None:
        profile.has_hypertension = payload.has_hypertension
    if payload.has_kidney_family_history is not None:
        profile.has_kidney_family_history = payload.has_kidney_family_history
    if payload.prior_uacr_known is not None:
        profile.prior_uacr_known = payload.prior_uacr_known
    if payload.prior_egfr_known is not None:
        profile.prior_egfr_known = payload.prior_egfr_known
    if payload.health_notes is not None:
        profile.encrypted_health_notes = encrypt_text(payload.health_notes.strip())

    db.commit()
    db.refresh(current_user)
    db.refresh(profile)
    return _build_profile_out(current_user, profile, consent)


@router.put("/settings", response_model=ProfileOut)
def update_consent_and_settings(
    payload: ConsentSettingsUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProfileOut:
    profile, consent = _ensure_profile_and_consent(db, current_user)

    if payload.health_data_consent is not None:
        consent.health_data_consent = payload.health_data_consent
        consent.consent_updated_at = datetime.now(timezone.utc)
    if payload.usage_reminder_enabled is not None:
        consent.usage_reminder_enabled = payload.usage_reminder_enabled
    if payload.screening_reminder_enabled is not None:
        consent.screening_reminder_enabled = payload.screening_reminder_enabled
    if payload.morning_reminder_time is not None:
        consent.morning_reminder_time = payload.morning_reminder_time
    if payload.evening_reminder_time is not None:
        consent.evening_reminder_time = payload.evening_reminder_time

    db.commit()
    db.refresh(consent)
    return _build_profile_out(current_user, profile, consent)


@router.get("/risk-assessments", response_model=list[RiskAssessmentOut])
def list_risk_assessments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[RiskAssessmentOut]:
    records = list(
        db.scalars(
            select(RiskAssessment)
            .where(RiskAssessment.user_id == current_user.id)
            .order_by(RiskAssessment.assessed_at.desc())
        )
    )
    return [
        RiskAssessmentOut(
            id=r.id,
            assessed_at=r.assessed_at,
            factor_count=r.factor_count,
            summary_tier=r.summary_tier,
            answers=decrypt_json(r.encrypted_answers) or {},
            recommendations_id=r.recommendations_id,
            recommendations_en=r.recommendations_en,
            uacr_egfr_advised=r.uacr_egfr_advised,
            non_diagnostic_notice_id=RISK_ASSESSMENT_NOTICE_ID,
            non_diagnostic_notice_en=RISK_ASSESSMENT_NOTICE_EN,
            is_simulation=r.is_simulation,
        )
        for r in records
    ]


@router.post("/risk-assessments", response_model=RiskAssessmentOut, status_code=201)
def submit_risk_assessment(
    payload: RiskAssessmentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RiskAssessmentOut:
    record = save_risk_assessment(db, current_user, payload.model_dump())
    return RiskAssessmentOut(
        id=record.id,
        assessed_at=record.assessed_at,
        factor_count=record.factor_count,
        summary_tier=record.summary_tier,
        answers=decrypt_json(record.encrypted_answers) or {},
        recommendations_id=record.recommendations_id,
        recommendations_en=record.recommendations_en,
        uacr_egfr_advised=record.uacr_egfr_advised,
        non_diagnostic_notice_id=RISK_ASSESSMENT_NOTICE_ID,
        non_diagnostic_notice_en=RISK_ASSESSMENT_NOTICE_EN,
        is_simulation=record.is_simulation,
    )


@router.get("/export")
def export_user_data(
    format: Literal["json", "csv"] = Query("json"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Response:
    if format == "csv":
        csv_text = build_user_export_csv(db, current_user)
        return Response(
            content=csv_text,
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": 'attachment; filename="kidnova-history.csv"'},
        )

    import json

    payload = build_user_export_payload(db, current_user)
    return Response(
        content=json.dumps(payload, indent=2, ensure_ascii=False),
        media_type="application/json; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="kidnova-history.json"'},
    )
