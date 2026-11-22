import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Float, Boolean, DateTime, Text, ForeignKey
from app.database import Base

class MedicalArticle(Base):
    __tablename__ = "medical_articles"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String, nullable=False)
    topic = Column(String, index=True, nullable=False)
    summary = Column(Text, nullable=False)
    reference_source = Column(String, nullable=False)
    credibility_score = Column(Float, nullable=False, default=0.9)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

class HealthFacility(Base):
    __tablename__ = "health_facilities"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String, nullable=False)
    facility_type = Column(String, index=True, nullable=False)  # puskesmas, klinik, rsud, apotek
    district = Column(String, index=True, nullable=False)
    area_category = Column(String, nullable=False)  # kota / pelosok
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    services = Column(String, nullable=False)  # comma-separated
    operating_hours = Column(String, nullable=False)
    base_readiness_score = Column(Float, nullable=False, default=75.0)

class FacilityConfirmation(Base):
    __tablename__ = "facility_confirmations"

    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    facility_id = Column(String, ForeignKey("health_facilities.id"), index=True, nullable=False)
    user_id = Column(String, nullable=False)
    is_open = Column(Boolean, nullable=False)
    queue_level = Column(String, nullable=False)  # sepi, sedang, penuh
    note = Column(String, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
