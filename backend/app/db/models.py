from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import JSON, Boolean, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def new_uuid() -> str:
    return str(uuid.uuid4())


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    preferred_language: Mapped[str] = mapped_column(String(8), default="id", nullable=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    profile: Mapped["UserProfile | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    consent: Mapped["UserConsentAndSettings | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


class UserProfile(Base):
    """Health profile domain kept independent from oral film logs and colorimetry."""

    __tablename__ = "user_profiles"

    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    age: Mapped[int | None] = mapped_column(Integer, nullable=True)
    sex: Mapped[str | None] = mapped_column(String(32), nullable=True)
    has_diabetes: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    diabetes_type: Mapped[str | None] = mapped_column(String(40), nullable=True)
    diabetes_duration_years: Mapped[float | None] = mapped_column(Float, nullable=True)
    has_hypertension: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    has_kidney_family_history: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    prior_uacr_known: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    prior_egfr_known: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    encrypted_health_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user: Mapped[User] = relationship(back_populates="profile")


class UserConsentAndSettings(Base):
    __tablename__ = "user_consent_settings"

    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    health_data_consent: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    consent_version: Mapped[str] = mapped_column(String(32), default="v1.0", nullable=False)
    consent_updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, nullable=False
    )
    usage_reminder_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    screening_reminder_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    morning_reminder_time: Mapped[str] = mapped_column(String(16), default="07:00", nullable=False)
    evening_reminder_time: Mapped[str] = mapped_column(String(16), default="20:00", nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user: Mapped[User] = relationship(back_populates="consent")


class OralFilmProtocol(Base):
    """Protocol-locked schedule definition (never invented dynamically by client)."""

    __tablename__ = "oral_film_protocols"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    code: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    name_id: Mapped[str] = mapped_column(String(200), nullable=False)
    name_en: Mapped[str] = mapped_column(String(200), nullable=False)
    frequency_per_day: Mapped[int] = mapped_column(Integer, nullable=False)
    dissolution_seconds: Mapped[int] = mapped_column(Integer, nullable=False)
    post_use_wait_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    schedule_slots: Mapped[list[dict]] = mapped_column(JSON, nullable=False)
    composition_summary_id: Mapped[str] = mapped_column(Text, nullable=False)
    composition_summary_en: Mapped[str] = mapped_column(Text, nullable=False)
    is_simulation: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class OralFilmLog(Base):
    """Independent domain table for oral film usage & encrypted user journal."""

    __tablename__ = "oral_film_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    protocol_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("oral_film_protocols.id", ondelete="RESTRICT"), nullable=False
    )
    slot_key: Mapped[str] = mapped_column(String(32), nullable=False)
    taken_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True, nullable=False)
    dissolution_confirmed: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    status: Mapped[str] = mapped_column(String(24), default="completed", nullable=False)
    encrypted_complaint_notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_simulation: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class ColorimetricCalibration(Base):
    """Lab calibration baseline parameters for OpenCV colorimetric calculations."""

    __tablename__ = "colorimetric_calibrations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    code: Mapped[str] = mapped_column(String(64), unique=True, nullable=False)
    name_id: Mapped[str] = mapped_column(String(200), nullable=False)
    name_en: Mapped[str] = mapped_column(String(200), nullable=False)
    baseline_rgb: Mapped[dict] = mapped_column(JSON, nullable=False)
    baseline_hsv: Mapped[dict] = mapped_column(JSON, nullable=False)
    baseline_lab: Mapped[dict] = mapped_column(JSON, nullable=False)
    quality_thresholds: Mapped[dict] = mapped_column(JSON, nullable=False)
    calibration_params: Mapped[dict] = mapped_column(JSON, nullable=False)
    is_simulation: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class ColorimetricAnalysis(Base):
    """Independent domain table for OpenCV colorimetric screening readings."""

    __tablename__ = "colorimetric_analyses"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    calibration_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("colorimetric_calibrations.id", ondelete="RESTRICT"), nullable=False
    )
    captured_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True, nullable=False)
    source_type: Mapped[str] = mapped_column(String(24), default="upload", nullable=False)
    image_format: Mapped[str] = mapped_column(String(16), nullable=False)

    quality_passed: Mapped[bool] = mapped_column(Boolean, nullable=False)
    sharpness_score: Mapped[float] = mapped_column(Float, nullable=False)
    lighting_score: Mapped[float] = mapped_column(Float, nullable=False)
    position_score: Mapped[float] = mapped_column(Float, nullable=False)
    film_detected: Mapped[bool] = mapped_column(Boolean, nullable=False)
    quality_issues: Mapped[list[dict]] = mapped_column(JSON, default=list, nullable=False)

    roi_bbox: Mapped[dict] = mapped_column(JSON, nullable=False)
    rgb_mean: Mapped[dict] = mapped_column(JSON, nullable=False)
    hsv_mean: Mapped[dict] = mapped_column(JSON, nullable=False)
    lab_mean: Mapped[dict] = mapped_column(JSON, nullable=False)

    delta_e_76: Mapped[float] = mapped_column(Float, nullable=False)
    delta_e_2000: Mapped[float] = mapped_column(Float, nullable=False)
    intensity_change_pct: Mapped[float] = mapped_column(Float, nullable=False)
    aunp_shift_index: Mapped[float] = mapped_column(Float, nullable=False)
    baseline_comparison: Mapped[dict] = mapped_column(JSON, nullable=False)

    is_simulation: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class RiskAssessment(Base):
    """Independent domain table for non-diagnostic DKD risk factor questionnaires."""

    __tablename__ = "risk_assessments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    assessed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True, nullable=False)
    encrypted_answers: Mapped[str] = mapped_column(Text, nullable=False)
    factor_count: Mapped[int] = mapped_column(Integer, nullable=False)
    summary_tier: Mapped[str] = mapped_column(String(32), nullable=False)
    recommendations_id: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    recommendations_en: Mapped[list[str]] = mapped_column(JSON, nullable=False)
    uacr_egfr_advised: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_simulation: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)


class Notification(Base):
    __tablename__ = "notifications"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    category: Mapped[str] = mapped_column(String(32), nullable=False)
    title_id: Mapped[str] = mapped_column(String(180), nullable=False)
    title_en: Mapped[str] = mapped_column(String(180), nullable=False)
    message_id: Mapped[str] = mapped_column(Text, nullable=False)
    message_en: Mapped[str] = mapped_column(Text, nullable=False)
    target_route: Mapped[str] = mapped_column(String(64), default="/dashboard", nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_simulation: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
