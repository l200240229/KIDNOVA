from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.db.init_db import seed_demo_user
from app.db.models import Notification, User, UserConsentAndSettings, UserProfile
from app.db.session import get_db
from app.schemas.auth import AuthResponse, LoginRequest, RegisterRequest, UserSummary

router = APIRouter(prefix="/auth", tags=["auth"])


def _to_user_summary(user: User) -> UserSummary:
    return UserSummary(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        preferred_language=user.preferred_language,
        is_demo=user.is_demo,
        created_at=user.created_at,
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> AuthResponse:
    existing = db.scalar(select(User).where(User.email == payload.email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered.",
        )

    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        full_name=payload.full_name,
        preferred_language=payload.preferred_language,
        is_demo=False,
    )
    db.add(user)
    db.flush()

    db.add(UserProfile(user_id=user.id))
    db.add(
        UserConsentAndSettings(
            user_id=user.id,
            health_data_consent=payload.health_data_consent,
            consent_version="v1.0",
        )
    )
    db.add(
        Notification(
            user_id=user.id,
            category="checkup",
            title_id="Lengkapi Profil & Asesmen Risiko Awal",
            title_en="Complete Profile & Initial Risk Assessment",
            message_id="Isi kuesioner faktor risiko DKD awal dan periksa jadwal protokol oral film Anda.",
            message_en="Complete the initial DKD risk factor questionnaire and review your oral film protocol schedule.",
            target_route="/profile",
            is_read=False,
            is_simulation=False,
        )
    )
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id, user.email)
    return AuthResponse(access_token=token, user=_to_user_summary(user))


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    token = create_access_token(user.id, user.email)
    return AuthResponse(access_token=token, user=_to_user_summary(user))


@router.post("/demo", response_model=AuthResponse)
def demo_login(db: Session = Depends(get_db)) -> AuthResponse:
    demo_user = seed_demo_user(db)
    token = create_access_token(demo_user.id, demo_user.email)
    return AuthResponse(access_token=token, user=_to_user_summary(demo_user))


@router.get("/me", response_model=UserSummary)
def me(current_user: User = Depends(get_current_user)) -> UserSummary:
    return _to_user_summary(current_user)
