from __future__ import annotations

import base64
import hashlib
from functools import lru_cache
from typing import Any

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    app_name: str = "KIDNOVA API"
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/kidnova"
    test_database_url: str = ""

    jwt_secret_key: str = "kidnova-dev-secret-key-please-override-in-env-32bytes"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 10080  # 7 days

    data_encryption_key: str = ""
    max_upload_bytes: int = 8 * 1024 * 1024  # 8 MB

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def resolved_encryption_key(self) -> bytes:
        if self.data_encryption_key:
            return self.data_encryption_key.encode("utf-8")
        digest = hashlib.sha256(self.jwt_secret_key.encode("utf-8")).digest()
        return base64.urlsafe_b64encode(digest)


DEFAULT_PROTOCOL_CONFIG: dict[str, Any] = {
    "code": "DKD-OF-PROTO-SIM-V1",
    "name_id": "Protokol Pendampingan Oral Film (Simulasi Prototype v1.0)",
    "name_en": "Oral Film Companion Protocol (Prototype Simulation v1.0)",
    "frequency_per_day": 2,
    "dissolution_seconds": 60,
    "post_use_wait_minutes": 15,
    "schedule_slots": [
        {
            "slot_key": "morning",
            "time": "07:00",
            "window": "06:30 - 09:00",
            "label_id": "Dosis Pagi (15 menit setelah sarapan)",
            "label_en": "Morning Dose (15 mins after breakfast)",
            "instruction_id": "Tempelkan 1 lembar film pada mukosa pipi bagian dalam hingga larut sempurna (~60 detik).",
            "instruction_en": "Place 1 film strip on inner cheek mucosa until fully dissolved (~60 seconds).",
        },
        {
            "slot_key": "evening",
            "time": "20:00",
            "window": "19:30 - 22:00",
            "label_id": "Dosis Malam (30 menit setelah makan malam)",
            "label_en": "Evening Dose (30 mins after dinner)",
            "instruction_id": "Tempelkan 1 lembar film pada area mukosa bersih; hindari minum/makan selama 15 menit setelahnya.",
            "instruction_en": "Place 1 film strip on clean mucosa; avoid food or drink for 15 minutes afterward.",
        },
    ],
    "composition_summary_id": (
        "Matriks mukoadhesif cepat-larut yang mengandung ekstrak daun Moringa oleifera, "
        "ekstrak rimpang Curcuma longa, serta Gold Nanoparticles (AuNPs) hasil green synthesis "
        "sebagai kandidat terapi adjuvan antioksidan dan antiglikasi (data formulasi prototype)."
    ),
    "composition_summary_en": (
        "Fast-dissolving mucoadhesive matrix containing Moringa oleifera leaf extract, "
        "Curcuma longa rhizome extract, and green-synthesized Gold Nanoparticles (AuNPs) "
        "as an antioxidant and antiglycation adjuvant therapy candidate (prototype formulation data)."
    ),
    "is_simulation": True,
}

DEFAULT_CALIBRATION_CONFIG: dict[str, Any] = {
    "code": "AUNP-COL-SIM-V1",
    "name_id": "Kalibrasi Kolorimetri AuNPs Prototype (Simulasi Lab v1.0)",
    "name_en": "Prototype AuNPs Colorimetric Calibration (Lab Simulation v1.0)",
    # Baseline reference of unexposed gold-amber oral film (RGB, OpenCV/Standard HSV, CIELAB)
    "baseline_rgb": {"r": 212.0, "g": 176.0, "b": 88.0},
    "baseline_hsv": {"h": 42.4, "s": 58.5, "v": 83.1},
    "baseline_lab": {"l": 73.6, "a": 4.2, "b": 48.1},
    "quality_thresholds": {
        "min_sharpness_laplacian": 70.0,
        "min_luminance_gray": 52.0,
        "max_luminance_gray": 236.0,
        "max_overexposed_ratio": 0.28,
        "max_underexposed_ratio": 0.38,
        "min_roi_area_ratio": 0.02,
        "max_roi_area_ratio": 0.72,
        "max_center_offset_ratio": 0.36,
        "min_film_chroma_lab": 8.0,
    },
    "calibration_params": {
        "delta_e_reference_span": 45.0,
        "lighting_uniformity_max_std": 58.0,
        "note_id": "Parameter kalibrasi ini adalah data simulasi prototype dan tidak merepresentasikan diagnosis medis atau kadar biomarker ginjal.",
        "note_en": "These calibration parameters are prototype simulation data and do not represent a medical diagnosis or kidney biomarker levels.",
    },
    "is_simulation": True,
}


@lru_cache
def get_settings() -> Settings:
    return Settings()
