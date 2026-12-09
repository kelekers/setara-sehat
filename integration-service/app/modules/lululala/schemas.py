from typing import List, Optional
from pydantic import BaseModel, Field


class HazardCause(BaseModel):
    id: int
    incident_type: str
    severity: int
    lat: float
    lon: float
    confidence_score: float
    status: str
    report_count: int = 0
    updated_at: str = ""
    last_report_at: Optional[str] = None


class RouteRiskOut(BaseModel):
    risk_level: str = "Tidak Diketahui"
    risk_score: Optional[float] = None
    weather_factor: Optional[float] = None
    matching_mode: Optional[str] = None
    causes: List[HazardCause] = Field(default_factory=list)


class FacilityTargetSummary(BaseModel):
    id: str
    name: str
    facility_type: str = ""
    district: str = ""
    area_category: str = ""
    latitude: float
    longitude: float
    operating_hours: str = ""
    readiness_score: float = 0.0
    readiness_status: str = ""


class RouteOriginOut(BaseModel):
    lat: float
    lon: float
    label: str
    is_default: bool = True


class MobilityMeta(BaseModel):
    source: str
    cached: bool = False
    degraded: bool = False
    notice: Optional[str] = None


class FacilityRouteRiskResponse(BaseModel):
    facility: FacilityTargetSummary
    origin: RouteOriginOut
    distance_km: float
    route_risk: Optional[RouteRiskOut] = None
    meta: MobilityMeta


class WeatherConditionOut(BaseModel):
    rain_mm: float = 0.0
    weather_factor: float = 0.0
    recorded_at: Optional[str] = None


class BandungCitySummary(BaseModel):
    city: str = "Bandung"
    active_hazards: int = 0
    easing_hazards: int = 0
    active_reports: int = 0
    reporters_today: int = 0
    weather: Optional[WeatherConditionOut] = None
    updated_at: str = ""


class BandungMobilitySummaryResponse(BaseModel):
    city: str = "Bandung"
    summary: Optional[BandungCitySummary] = None
    total: int = 0
    hazards: List[HazardCause] = Field(default_factory=list)
    status_label: str = "Kondusif / Aman"
    message: Optional[str] = None
    meta: MobilityMeta
