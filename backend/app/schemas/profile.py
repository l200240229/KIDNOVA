from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field


class ProfileOut(BaseModel):
    email: str
    full_name: str
    preferred_language: Literal["id", "en"]
    age: int | None = None
    sex: str | None = None
    has_diabetes: bool = False
    diabetes_type: str | None = None
    diabetes_duration_years: float | None = None
    has_hypertension: bool = False
    has_kidney_family_history: bool = False
    prior_uacr_known: bool = False
    prior_egfr_known: bool = False
    health_notes: str | None = None
    health_data_consent: bool = True
    consent_version: str = "v1.0"
    consent_updated_at: datetime | None = None
    usage_reminder_enabled: bool = True
    screening_reminder_enabled: bool = True
    morning_reminder_time: str = "07:00"
    evening_reminder_time: str = "20:00"


class ProfileUpdateRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    preferred_language: Literal["id", "en"] | None = None
    age: int | None = Field(default=None, ge=1, le=120)
    sex: Literal["male", "female", "other", "prefer_not_to_say"] | None = None
    has_diabetes: bool | None = None
    diabetes_type: Literal["type_1", "type_2", "gestational", "prediabetes", "none"] | None = None
    diabetes_duration_years: float | None = Field(default=None, ge=0.0, le=90.0)
    has_hypertension: bool | None = None
    has_kidney_family_history: bool | None = None
    prior_uacr_known: bool | None = None
    prior_egfr_known: bool | None = None
    health_notes: str | None = Field(default=None, max_length=1500)


class ConsentSettingsUpdateRequest(BaseModel):
    health_data_consent: bool | None = None
    usage_reminder_enabled: bool | None = None
    screening_reminder_enabled: bool | None = None
    morning_reminder_time: str | None = Field(default=None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$")
    evening_reminder_time: str | None = Field(default=None, pattern=r"^([01]\d|2[0-3]):[0-5]\d$")


class RiskAssessmentRequest(BaseModel):
    has_diabetes: bool
    diabetes_duration_years: float = Field(default=0.0, ge=0.0, le=90.0)
    has_hypertension: bool
    has_kidney_family_history: bool
    prior_uacr_done: bool = False
    prior_egfr_done: bool = False
    smoking: bool = False
    age_group: Literal["under_35", "35-44", "45-59", "60_plus"] = "45-59"


class RiskAssessmentOut(BaseModel):
    id: str
    assessed_at: datetime
    factor_count: int
    summary_tier: str
    answers: dict
    recommendations_id: list[str]
    recommendations_en: list[str]
    uacr_egfr_advised: bool
    non_diagnostic_notice_id: str
    non_diagnostic_notice_en: str
    is_simulation: bool
