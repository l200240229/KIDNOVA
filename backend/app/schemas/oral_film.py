from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field


class ProtocolSlot(BaseModel):
    slot_key: str
    time: str
    window: str
    label_id: str
    label_en: str
    instruction_id: str
    instruction_en: str


class OralFilmProtocolOut(BaseModel):
    id: str
    code: str
    name_id: str
    name_en: str
    frequency_per_day: int
    dissolution_seconds: int
    post_use_wait_minutes: int
    schedule_slots: list[ProtocolSlot]
    composition_summary_id: str
    composition_summary_en: str
    is_simulation: bool


class OralFilmLogCreate(BaseModel):
    slot_key: Literal["morning", "evening"]
    taken_at: datetime | None = None
    dissolution_confirmed: bool = True
    status: Literal["completed", "skipped"] = "completed"
    complaint_notes: str | None = Field(default=None, max_length=1000)


class OralFilmLogOut(BaseModel):
    id: str
    protocol_id: str
    slot_key: str
    taken_at: datetime
    dissolution_confirmed: bool
    status: str
    complaint_notes: str | None
    is_simulation: bool
    created_at: datetime


class OralFilmOverviewOut(BaseModel):
    protocol: OralFilmProtocolOut
    today_completed_slots: list[str]
    adherence_7d_pct: float
    logs: list[OralFilmLogOut]
    product_science: dict[str, Any]
    safety_info: dict[str, Any]
    medical_disclaimer_id: str
    medical_disclaimer_en: str
