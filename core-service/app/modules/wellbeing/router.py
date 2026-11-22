from datetime import date, datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.modules.identity.models import User
from app.modules.identity.security import get_current_user
from app.modules.wellbeing.models import WellbeingProfile, DailyLog
from app.modules.wellbeing.schemas import (
    WellbeingProfileUpsert,
    WellbeingProfileResponse,
    DailyLogRequest,
    DailyLogResponse,
    PreventiveRecommendationResponse,
)
from app.modules.wellbeing.service import evaluate_wellbeing

router = APIRouter(prefix="/api/wellbeing", tags=["Pelacakan Gaya Hidup & Kesejahteraan"])

def _get_or_create_profile(user: User, db: Session) -> WellbeingProfile:
    profile = db.query(WellbeingProfile).filter(WellbeingProfile.user_id == user.id).first()
    if not profile:
        profile = WellbeingProfile(user_id=user.id)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile

@router.get("/profile", response_model=WellbeingProfileResponse)
def get_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _get_or_create_profile(current_user, db)

@router.put("/profile", response_model=WellbeingProfileResponse)
def upsert_profile(
    payload: WellbeingProfileUpsert,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = _get_or_create_profile(current_user, db)
    for k, v in payload.model_dump().items():
        setattr(profile, k, v)
    profile.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(profile)
    return profile

@router.get("/logs", response_model=List[DailyLogResponse])
def list_logs(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return (
        db.query(DailyLog)
        .filter(DailyLog.user_id == current_user.id)
        .order_by(DailyLog.log_date.desc(), DailyLog.created_at.desc())
        .all()
    )

@router.post("/logs", response_model=PreventiveRecommendationResponse, status_code=status.HTTP_201_CREATED)
def create_log(
    payload: DailyLogRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = _get_or_create_profile(current_user, db)
    eval_result = evaluate_wellbeing(
        profile=profile,
        activity_min=payload.activity_min,
        water_liters=payload.water_liters,
        sleep_hours=payload.sleep_hours,
        symptom=payload.symptom,
        local_temp_c=payload.local_temp_c,
        local_aqi=payload.local_aqi,
        db=db,
    )
    log = DailyLog(
        user_id=current_user.id,
        log_date=payload.log_date or date.today(),
        activity_min=payload.activity_min,
        water_liters=payload.water_liters,
        sleep_hours=payload.sleep_hours,
        symptom=payload.symptom,
        local_temp_c=payload.local_temp_c,
        local_aqi=payload.local_aqi,
        wellbeing_index=eval_result["wellbeing_index"],
        health_risk_level=eval_result["health_risk_level"],
    )
    db.add(log)
    db.commit()
    return eval_result
