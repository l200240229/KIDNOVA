from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.models import OralFilmLog, User
from app.db.session import get_db
from app.schemas.oral_film import OralFilmLogCreate, OralFilmLogOut, OralFilmOverviewOut
from app.services.protocol_service import create_oral_film_log, get_oral_film_overview

router = APIRouter(prefix="/oral-film", tags=["oral-film"])


@router.get("", response_model=OralFilmOverviewOut)
def oral_film_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    return get_oral_film_overview(db, current_user)


@router.post("/logs", response_model=OralFilmLogOut, status_code=status.HTTP_201_CREATED)
def log_oral_film_usage(
    payload: OralFilmLogCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict:
    try:
        return create_oral_film_log(
            db=db,
            user=current_user,
            slot_key=payload.slot_key,
            taken_at=payload.taken_at,
            dissolution_confirmed=payload.dissolution_confirmed,
            status_val=payload.status,
            complaint_notes=payload.complaint_notes,
        )
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.delete("/logs/{log_id}", status_code=status.HTTP_200_OK)
def delete_oral_film_log(
    log_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    entry = db.get(OralFilmLog, log_id)
    if entry is None or entry.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Log entry not found.")
    db.delete(entry)
    db.commit()
    return {"status": "deleted", "id": log_id}
