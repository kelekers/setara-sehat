import uuid
from datetime import datetime, date, timezone
from sqlalchemy import Column, String, Float, Integer, Date, DateTime
from app.database import Base

class WellbeingProfile(Base):
    __tablename__ = "wellbeing_profiles"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, unique=True, index=True, nullable=False)
    age_group = Column(String, default="dewasa")
    height_cm = Column(Float, default=168.0)
    weight_kg = Column(Float, default=60.0)
    medical_history = Column(String, default="tidak ada")
    target_activity_min = Column(Integer, default=30)
    target_water_liters = Column(Float, default=2.2)
    target_sleep_hours = Column(Float, default=7.5)
    district = Column(String, default="Pangalengan")
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class DailyLog(Base):
    __tablename__ = "daily_logs"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String, index=True, nullable=False)
    log_date = Column(Date, default=date.today, nullable=False)
    activity_min = Column(Integer, nullable=False)
    water_liters = Column(Float, nullable=False)
    sleep_hours = Column(Float, nullable=False)
    symptom = Column(String, nullable=True)
    local_temp_c = Column(Float, default=26.0)
    local_aqi = Column(Integer, default=50)
    wellbeing_index = Column(Float, nullable=False)
    health_risk_level = Column(String, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
