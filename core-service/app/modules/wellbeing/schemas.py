from datetime import date
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict

class WellbeingProfileUpsert(BaseModel):
    age_group: str = "dewasa"
    height_cm: float = Field(168.0, gt=50, lt=250)
    weight_kg: float = Field(60.0, gt=20, lt=250)
    medical_history: str = "tidak ada"
    target_activity_min: int = Field(30, ge=10, le=300)
    target_water_liters: float = Field(2.2, ge=1.0, le=6.0)
    target_sleep_hours: float = Field(7.5, ge=4.0, le=12.0)
    district: str = "Pangalengan"

class WellbeingProfileResponse(WellbeingProfileUpsert):
    model_config = ConfigDict(from_attributes=True)
    id: str
    user_id: str

class DailyLogRequest(BaseModel):
    log_date: Optional[date] = None
    activity_min: int = Field(..., ge=0, le=600)
    water_liters: float = Field(..., ge=0.0, le=10.0)
    sleep_hours: float = Field(..., ge=0.0, le=24.0)
    symptom: Optional[str] = Field(None, max_length=120)
    local_temp_c: float = Field(26.0, description="Suhu lokal dari Open-Meteo (via ACL/client)")
    local_aqi: int = Field(50, description="Indeks kualitas udara lokal")

class DailyLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    log_date: date
    activity_min: int
    water_liters: float
    sleep_hours: float
    symptom: Optional[str]
    local_temp_c: float
    local_aqi: int
    wellbeing_index: float
    health_risk_level: str

class PreventiveRecommendationResponse(BaseModel):
    wellbeing_index: float
    health_risk_level: str
    calibrated_water_target: float
    declining_3_day_trend: bool
    recommendations: List[str]
    suggested_article_title: Optional[str]
    suggested_facility_name: Optional[str]
