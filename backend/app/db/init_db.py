from __future__ import annotations

from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session

from app.core.config import DEFAULT_CALIBRATION_CONFIG, DEFAULT_PROTOCOL_CONFIG
from app.core.security import encrypt_json, encrypt_text, hash_password
from app.db.base import Base
from app.db.models import (
    ColorimetricAnalysis,
    ColorimetricCalibration,
    Notification,
    OralFilmLog,
    OralFilmProtocol,
    RiskAssessment,
    User,
    UserConsentAndSettings,
    UserProfile,
)
from app.db.session import SessionLocal, engine

DEMO_EMAIL = "demo@kidnova.health"
DEMO_PASSWORD = "DemoKidnova!2026"


def init_schema(target_engine: Engine | None = None) -> None:
    Base.metadata.create_all(bind=target_engine or engine)


def ensure_default_protocol(db: Session) -> OralFilmProtocol:
    proto = db.scalar(
        select(OralFilmProtocol).where(OralFilmProtocol.code == DEFAULT_PROTOCOL_CONFIG["code"])
    )
    if proto is None:
        proto = OralFilmProtocol(**DEFAULT_PROTOCOL_CONFIG, is_active=True)
        db.add(proto)
        db.flush()
    return proto


def ensure_default_calibration(db: Session) -> ColorimetricCalibration:
    cal = db.scalar(
        select(ColorimetricCalibration).where(
            ColorimetricCalibration.code == DEFAULT_CALIBRATION_CONFIG["code"]
        )
    )
    if cal is None:
        cal = ColorimetricCalibration(**DEFAULT_CALIBRATION_CONFIG, is_active=True)
        db.add(cal)
        db.flush()
    return cal


def seed_demo_user(db: Session) -> User:
    proto = ensure_default_protocol(db)
    cal = ensure_default_calibration(db)

    demo_user = db.scalar(select(User).where(User.email == DEMO_EMAIL))
    if demo_user is None:
        demo_user = User(
            email=DEMO_EMAIL,
            password_hash=hash_password(DEMO_PASSWORD),
            full_name="Budi Santoso (Demo)",
            preferred_language="id",
            is_demo=True,
        )
        db.add(demo_user)
        db.flush()

        db.add(
            UserProfile(
                user_id=demo_user.id,
                age=52,
                sex="male",
                has_diabetes=True,
                diabetes_type="type_2",
                diabetes_duration_years=6.5,
                has_hypertension=True,
                has_kidney_family_history=True,
                prior_uacr_known=False,
                prior_egfr_known=False,
                encrypted_health_notes=encrypt_text(
                    "Simulasi profil: Rutin kontrol gula darah setiap bulan di puskesmas; belum melakukan tes UACR 12 bulan terakhir."
                ),
            )
        )
        db.add(
            UserConsentAndSettings(
                user_id=demo_user.id,
                health_data_consent=True,
                consent_version="v1.0",
                usage_reminder_enabled=True,
                screening_reminder_enabled=True,
                morning_reminder_time="07:00",
                evening_reminder_time="20:00",
            )
        )

        now = datetime.now(timezone.utc).replace(minute=0, second=0, microsecond=0)
        # Seed 10 days of realistic simulation oral film logs (independent domain)
        sample_notes = {
            0: "Film larut dalam ~55 detik, rasa herbal ringan tanpa perih di mukosa.",
            2: "Minum air putih setelah menunggu 15 menit sesuai protokol.",
            5: "Mulut terasa agak kering sebelum ditempel, dibasahi sedikit air terlebih dahulu.",
            8: "Penggunaan malam nyaman, tidak ada keluhan mual atau iritasi.",
        }
        for day_offset in range(1, 11):
            base_day = now - timedelta(days=day_offset)
            morning_dt = base_day.replace(hour=7, minute=10)
            db.add(
                OralFilmLog(
                    user_id=demo_user.id,
                    protocol_id=proto.id,
                    slot_key="morning",
                    taken_at=morning_dt,
                    dissolution_confirmed=True,
                    status="completed",
                    encrypted_complaint_notes=encrypt_text(sample_notes.get(day_offset)),
                    is_simulation=True,
                )
            )
            if day_offset not in (3, 7):
                evening_dt = base_day.replace(hour=20, minute=15)
                db.add(
                    OralFilmLog(
                        user_id=demo_user.id,
                        protocol_id=proto.id,
                        slot_key="evening",
                        taken_at=evening_dt,
                        dissolution_confirmed=True,
                        status="completed",
                        encrypted_complaint_notes=None,
                        is_simulation=True,
                    )
                )
            elif day_offset == 3:
                db.add(
                    OralFilmLog(
                        user_id=demo_user.id,
                        protocol_id=proto.id,
                        slot_key="evening",
                        taken_at=base_day.replace(hour=21, minute=0),
                        dissolution_confirmed=False,
                        status="skipped",
                        encrypted_complaint_notes=encrypt_text("Terlewat karena jadwal kerja malam."),
                        is_simulation=True,
                    )
                )

        # Seed 5 colorimetric analysis sessions (independent domain, NO diagnostic claims)
        demo_readings = [
            (12, [206.4, 171.2, 91.5], [41.8, 55.6, 80.9], [71.8, 4.9, 44.1], 4.4, 3.6, 7.8, 0.14),
            (9, [201.0, 165.4, 96.2], [39.5, 52.1, 78.8], [69.7, 5.7, 39.8], 9.3, 7.1, 14.2, 0.23),
            (6, [195.8, 159.1, 102.0], [36.6, 47.9, 76.8], [67.4, 6.8, 35.1], 14.6, 10.9, 21.5, 0.31),
            (3, [191.2, 153.6, 106.8], [34.1, 44.1, 75.0], [65.4, 7.6, 30.8], 19.4, 14.2, 27.6, 0.39),
            (1, [188.5, 149.2, 109.4], [32.3, 41.9, 73.9], [64.0, 8.5, 28.1], 22.6, 16.4, 31.8, 0.44),
        ]
        for days_ago, rgb, hsv, lab, de76, de2000, pct, aunp_idx in demo_readings:
            db.add(
                ColorimetricAnalysis(
                    user_id=demo_user.id,
                    calibration_id=cal.id,
                    captured_at=now - timedelta(days=days_ago, hours=10),
                    source_type="demo_sample",
                    image_format="PNG",
                    quality_passed=True,
                    sharpness_score=148.5,
                    lighting_score=89.0,
                    position_score=94.0,
                    film_detected=True,
                    quality_issues=[],
                    roi_bbox={"x": 140, "y": 110, "width": 360, "height": 240, "image_width": 640, "image_height": 480},
                    rgb_mean={"r": rgb[0], "g": rgb[1], "b": rgb[2]},
                    hsv_mean={"h": hsv[0], "s": hsv[1], "v": hsv[2]},
                    lab_mean={"l": lab[0], "a": lab[1], "b": lab[2]},
                    delta_e_76=de76,
                    delta_e_2000=de2000,
                    intensity_change_pct=pct,
                    aunp_shift_index=aunp_idx,
                    baseline_comparison={
                        "baseline_rgb": cal.baseline_rgb,
                        "baseline_lab": cal.baseline_lab,
                        "delta_l": round(lab[0] - cal.baseline_lab["l"], 2),
                        "delta_a": round(lab[1] - cal.baseline_lab["a"], 2),
                        "delta_b": round(lab[2] - cal.baseline_lab["b"], 2),
                    },
                    is_simulation=True,
                )
            )

        # Seed 1 Initial Risk Assessment (non-diagnostic risk factor summary)
        db.add(
            RiskAssessment(
                user_id=demo_user.id,
                assessed_at=now - timedelta(days=5),
                encrypted_answers=encrypt_json(
                    {
                        "has_diabetes": True,
                        "diabetes_duration_years": 6.5,
                        "has_hypertension": True,
                        "has_kidney_family_history": True,
                        "prior_uacr_done": False,
                        "prior_egfr_done": False,
                        "smoking": False,
                        "age_group": "45-59",
                    }
                )
                or "",
                factor_count=4,
                summary_tier="elevated_factors",
                recommendations_id=[
                    "Segera jadwalkan pemeriksaan laboratorium UACR (rasio albumin-kreatinin urin) dan eGFR di fasilitas kesehatan (bukan diagnosis otomatis).",
                    "Diskusikan pengendalian target gula darah (HbA1c) dan tekanan darah bersama dokter penanggung jawab.",
                    "Lanjutkan pemantauan rutin dan catat kepatuhan protokol pendampingan tanpa menghentikan obat diabetes/hipertensi yang diresepkan.",
                ],
                recommendations_en=[
                    "Schedule laboratory UACR (urine albumin-to-creatinine ratio) and eGFR testing at a healthcare facility (this summary is not a diagnosis).",
                    "Discuss blood glucose (HbA1c) and blood pressure targets with your attending physician.",
                    "Continue routine monitoring and protocol logging without stopping prescribed diabetes or hypertension medications.",
                ],
                uacr_egfr_advised=True,
                is_simulation=True,
            )
        )

        # Seed initial notifications
        db.add_all(
            [
                Notification(
                    user_id=demo_user.id,
                    category="protocol",
                    title_id="Jadwal Oral Film Malam (Simulasi)",
                    title_en="Evening Oral Film Schedule (Simulation)",
                    message_id="Protokol simulasi menjadwalkan 1 film malam ini pukul 20:00 (30 menit setelah makan malam).",
                    message_en="Simulation protocol schedules 1 evening strip at 20:00 (30 mins after dinner).",
                    target_route="/my-oral-film",
                    is_read=False,
                    is_simulation=True,
                ),
                Notification(
                    user_id=demo_user.id,
                    category="checkup",
                    title_id="Pengingat Pemeriksaan UACR & eGFR",
                    title_en="UACR & eGFR Checkup Reminder",
                    message_id="Berdasarkan profil faktor risiko diabetes & hipertensi, pemeriksaan UACR dan eGFR tahunan di faskes sangat dianjurkan.",
                    message_en="Based on diabetes & hypertension risk factors, annual UACR and eGFR testing at a clinic is recommended.",
                    target_route="/profile",
                    is_read=False,
                    is_simulation=True,
                ),
                Notification(
                    user_id=demo_user.id,
                    category="education",
                    title_id="Sains Produk: Green-Synthesis AuNPs",
                    title_en="Product Science: Green-Synthesis AuNPs",
                    message_id="Pelajari bagaimana ekstrak Moringa oleifera & Curcuma longa berperan dalam sintesis hijau AuNPs di modul edukasi.",
                    message_en="Learn how Moringa oleifera & Curcuma longa extracts support green-synthesis AuNPs in the education hub.",
                    target_route="/kidney-education",
                    is_read=True,
                    is_simulation=True,
                ),
            ]
        )

    db.commit()
    return demo_user


def seed_all(db: Session) -> None:
    ensure_default_protocol(db)
    ensure_default_calibration(db)
    seed_demo_user(db)


if __name__ == "__main__":
    init_schema()
    with SessionLocal() as session:
        seed_all(session)
    print("Database schema and simulation seed data initialized successfully.")
