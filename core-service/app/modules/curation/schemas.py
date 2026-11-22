from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict

class MedicalArticleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: str
    title: str
    topic: str
    summary: str
    reference_source: str
    credibility_score: float
    updated_at: datetime

class FacilityConfirmationRequest(BaseModel):
    is_open: bool
    queue_level: str = Field(..., pattern="^(sepi|sedang|penuh)$")
    note: Optional[str] = Field(None, max_length=250)

class ReadinessResponse(BaseModel):
    facility_id: str
    facility_name: str
    readiness_score: float
    readiness_status: str
    confirmation_count_24h: int
    last_confirmed_at: Optional[datetime]

class HealthFacilityResponse(BaseModel):
    id: str
    name: str
    facility_type: str
    district: str
    area_category: str
    latitude: float
    longitude: float
    services: List[str]
    operating_hours: str
    readiness_score: float
    readiness_status: str
