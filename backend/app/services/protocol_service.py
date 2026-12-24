from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import decrypt_text, encrypt_text
from app.db.init_db import ensure_default_protocol
from app.db.models import OralFilmLog, OralFilmProtocol, User


PRODUCT_SCIENCE_COPY: dict[str, Any] = {
    "product_name": "KIDNOVA Responsive Oral Film",
    "tagline": "Responsive Oral Film, Protect Your Kidney",
    "formulation": [
        {
            "key": "moringa",
            "title_id": "Ekstrak Daun Moringa oleifera",
            "title_en": "Moringa oleifera Leaf Extract",
            "detail_id": "Kaya polifenol dan flavonoid (kuersetin, kaempferol) yang berperan sebagai bio-reduktor dalam green synthesis AuNPs sekaligus mendukung aktivitas antioksidan penangkal radikal bebas (ROS).",
            "detail_en": "Rich in polyphenols and flavonoids (quercetin, kaempferol) acting as bio-reductants in green synthesis of AuNPs while supporting ROS-scavenging antioxidant activity.",
        },
        {
            "key": "curcuma",
            "title_id": "Ekstrak Rimpang Curcuma longa",
            "title_en": "Curcuma longa Rhizome Extract",
            "detail_id": "Mengandung kurkuminoid dengan potensi aktivitas antiglikasi untuk membantu menghambat pembentukan Advanced Glycation End-products (AGEs) serta memberikan respons optik/kolorimetri sensitif.",
            "detail_en": "Contains curcuminoids with antiglycation potential to help inhibit Advanced Glycation End-products (AGEs) formation while contributing responsive colorimetric behavior.",
        },
        {
            "key": "aunps",
            "title_id": "Green-Synthesis Gold Nanoparticles (AuNPs)",
            "title_en": "Green-Synthesis Gold Nanoparticles (AuNPs)",
            "detail_id": "Nanopartikel emas ramah lingkungan yang disintesis tanpa reduktor kimia toksik, memberikan sifat Surface Plasmon Resonance (SPR) untuk pembacaan kolorimetri digital serta kestabilan penghantaran mukosal.",
            "detail_en": "Eco-friendly gold nanoparticles synthesized without toxic chemical reductants, offering Surface Plasmon Resonance (SPR) for digital colorimetric readout and mucosal delivery stability.",
        },
    ],
    "how_to_use_steps": [
        {
            "step": 1,
            "title_id": "Cuci dan Keringkan Tangan",
            "title_en": "Wash and Dry Hands",
            "desc_id": "Pastikan tangan bersih dan kering sebelum membuka kemasan foil pelindung oral film.",
            "desc_en": "Ensure your hands are clean and dry before opening the protective foil pouch.",
        },
        {
            "step": 2,
            "title_id": "Buka Kemasan Foil Secara Perlahan",
            "title_en": "Peel Open the Foil Pouch Carefully",
            "desc_id": "Keluarkan 1 lembar oral film tanpa menekuk atau membasahi film sebelum ditempel.",
            "desc_en": "Remove 1 oral film strip without folding or wetting the strip prior to placement.",
        },
        {
            "step": 3,
            "title_id": "Tempelkan di Mukosa Pipi / Bawah Lidah",
            "title_en": "Place on Buccal / Sublingual Mucosa",
            "desc_id": "Tempelkan perlahan pada bagian dalam pipi atau bawah lidah. Biarkan larut selama ~60 detik tanpa dikunyah.",
            "desc_en": "Gently adhere onto inner cheek or under the tongue. Allow it to dissolve for ~60 seconds without chewing.",
        },
        {
            "step": 4,
            "title_id": "Tunggu 15 Menit & Catat Jurnal",
            "title_en": "Wait 15 Minutes & Log in Journal",
            "desc_id": "Hindari makan atau minum selama 15 menit setelah film larut, lalu catat jadwal penggunaan di menu My Oral Film.",
            "desc_en": "Avoid food or drinks for 15 minutes after dissolution, then record the intake in My Oral Film.",
        },
    ],
}

SAFETY_INFO_COPY: dict[str, Any] = {
    "warnings_id": [
        "Platform dan produk ini merupakan kandidat terapi adjuvan dan pendamping riset, BUKAN pengganti obat diabetes (seperti metformin/insulin), obat hipertensi, atau terapi ginjal dari dokter.",
        "Hentikan penggunaan sementara dan konsultasikan dengan tenaga kesehatan jika muncul iritasi mukosa mulut, ruam, atau reaksi alergi terhadap bahan herbal.",
        "Simpan kemasan foil di tempat sejuk dan kering (suhu ruang < 25 C), jauh dari paparan cahaya matahari langsung dan kelembaban tinggi.",
        "Jangan melebihi frekuensi protokol yang telah ditetapkan tanpa arahan dokter atau tim peneliti.",
    ],
    "warnings_en": [
        "This platform and product represent an adjuvant therapy candidate and research companion, NOT a replacement for prescribed diabetes, blood pressure, or kidney medications.",
        "Discontinue temporarily and consult a healthcare professional if oral mucosal irritation, rash, or herbal sensitivity occurs.",
        "Store foil pouches in a cool, dry place (< 25 C), away from direct sunlight and high humidity.",
        "Do not exceed the predefined protocol frequency without guidance from a physician or research team.",
    ],
}

MEDICAL_DISCLAIMER_ID = (
    "Catatan Ilmiah & Medis: Responsive Oral Film ini merupakan kandidat terapi adjuvan berbasis riset "
    "(bukan obat kuratif yang terbukti menyembuhkan DKD) dan tidak menggantikan terapi medis, obat diabetes, "
    "atau pemeriksaan laboratorium (UACR & eGFR) yang direkomendasikan dokter."
)
MEDICAL_DISCLAIMER_EN = (
    "Scientific & Medical Notice: This Responsive Oral Film is a research-stage adjuvant therapy candidate "
    "(not a proven curative treatment for DKD) and does not replace prescribed diabetes medications, "
    "kidney therapies, or clinical UACR & eGFR testing."
)


def as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def get_oral_film_overview(db: Session, user: User) -> dict[str, Any]:
    protocol: OralFilmProtocol = ensure_default_protocol(db)
    logs = list(
        db.scalars(
            select(OralFilmLog)
            .where(OralFilmLog.user_id == user.id)
            .order_by(OralFilmLog.taken_at.desc())
        )
    )

    now = datetime.now(timezone.utc)
    today_date = now.date()
    today_completed_slots = sorted(
        {
            log.slot_key
            for log in logs
            if log.status == "completed" and as_utc(log.taken_at).date() == today_date
        }
    )

    # 7-day adherence against protocol frequency_per_day
    seven_days_ago = now - timedelta(days=7)
    completed_7d = sum(
        1 for log in logs if log.status == "completed" and as_utc(log.taken_at) >= seven_days_ago
    )
    expected_7d = max(1, protocol.frequency_per_day * 7)
    adherence_7d_pct = round(min(100.0, (completed_7d / float(expected_7d)) * 100.0), 1)

    serialized_logs = [
        {
            "id": log.id,
            "protocol_id": log.protocol_id,
            "slot_key": log.slot_key,
            "taken_at": log.taken_at,
            "dissolution_confirmed": log.dissolution_confirmed,
            "status": log.status,
            "complaint_notes": decrypt_text(log.encrypted_complaint_notes),
            "is_simulation": log.is_simulation,
            "created_at": log.created_at,
        }
        for log in logs
    ]

    return {
        "protocol": {
            "id": protocol.id,
            "code": protocol.code,
            "name_id": protocol.name_id,
            "name_en": protocol.name_en,
            "frequency_per_day": protocol.frequency_per_day,
            "dissolution_seconds": protocol.dissolution_seconds,
            "post_use_wait_minutes": protocol.post_use_wait_minutes,
            "schedule_slots": protocol.schedule_slots,
            "composition_summary_id": protocol.composition_summary_id,
            "composition_summary_en": protocol.composition_summary_en,
            "is_simulation": protocol.is_simulation,
        },
        "today_completed_slots": today_completed_slots,
        "adherence_7d_pct": adherence_7d_pct,
        "logs": serialized_logs,
        "product_science": PRODUCT_SCIENCE_COPY,
        "safety_info": SAFETY_INFO_COPY,
        "medical_disclaimer_id": MEDICAL_DISCLAIMER_ID,
        "medical_disclaimer_en": MEDICAL_DISCLAIMER_EN,
    }


def create_oral_film_log(
    db: Session,
    user: User,
    slot_key: str,
    taken_at: datetime | None,
    dissolution_confirmed: bool,
    status_val: str,
    complaint_notes: str | None,
) -> dict[str, Any]:
    protocol = ensure_default_protocol(db)
    valid_slots = {s["slot_key"] for s in protocol.schedule_slots}
    if slot_key not in valid_slots:
        raise ValueError(f"Slot '{slot_key}' does not match the active protocol schedule.")

    cleaned_notes = complaint_notes.strip() if complaint_notes else None
    entry = OralFilmLog(
        user_id=user.id,
        protocol_id=protocol.id,
        slot_key=slot_key,
        taken_at=taken_at or datetime.now(timezone.utc),
        dissolution_confirmed=dissolution_confirmed,
        status=status_val,
        encrypted_complaint_notes=encrypt_text(cleaned_notes),
        is_simulation=False,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)

    return {
        "id": entry.id,
        "protocol_id": entry.protocol_id,
        "slot_key": entry.slot_key,
        "taken_at": entry.taken_at,
        "dissolution_confirmed": entry.dissolution_confirmed,
        "status": entry.status,
        "complaint_notes": decrypt_text(entry.encrypted_complaint_notes),
        "is_simulation": entry.is_simulation,
        "created_at": entry.created_at,
    }
