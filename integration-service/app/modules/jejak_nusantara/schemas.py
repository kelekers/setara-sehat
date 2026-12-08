from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class DestinationFilterParams(BaseModel):
    """Parameter pencarian destinasi dengan batas panjang input aman untuk upstream."""

    q: Optional[str] = Field(default=None, max_length=100)
    region: Optional[str] = Field(default=None, max_length=100)
    category: Optional[str] = Field(default=None, max_length=100)


class ResponseMeta(BaseModel):
    source: str
    cached: bool = False
    degraded: bool = False


class DestinationDetailMeta(ResponseMeta):
    facilities_available: bool = True
    notice: str


class DestinationSummary(BaseModel):
    id: str
    name: str
    region: str = ""
    category: str = ""
    description: str = ""


class StorySummary(BaseModel):
    id: str
    title: str
    category: str = ""


class NearbyFacility(BaseModel):
    id: str
    name: str
    facility_type: str
    district: str
    area_category: str
    latitude: float
    longitude: float
    services: List[str] = Field(default_factory=list)
    operating_hours: str
    readiness_score: float
    readiness_status: str
    distance_km: Optional[float] = None


class DestinationsListResponse(BaseModel):
    items: List[DestinationSummary]
    total: int
    message: Optional[str] = None
    meta: ResponseMeta


class DestinationDetailResponse(BaseModel):
    id: str
    name: str
    region: str = ""
    category: str = ""
    description: str = ""
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    visit_information: Optional[str] = None
    stories: List[StorySummary] = Field(default_factory=list)
    nearby_facilities: List[NearbyFacility] = Field(default_factory=list)
    message: Optional[str] = None
    meta: DestinationDetailMeta


class CulturalStoryDetail(BaseModel):
    id: str
    title: str
    category: str = ""
    narrative: str = ""
    source: Optional[str] = None
    destinations: List[DestinationSummary] = Field(default_factory=list)


class StoryDetailResponse(BaseModel):
    story: CulturalStoryDetail
    message: Optional[str] = None
    meta: ResponseMeta


class UpstreamHealthStatus(BaseModel):
    ok: bool
    status_code: Optional[int] = None
    detail: Optional[Any] = None


class HealthResponse(BaseModel):
    status: str
    service: str = "setarasehat-integration"
    upstreams: Optional[Dict[str, UpstreamHealthStatus]] = None
