from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.modules.identity.models import User, PartnerClient
from app.modules.identity.security import get_current_user, verify_partner_api_key
from app.modules.curation.models import MedicalArticle, HealthFacility, FacilityConfirmation
from app.modules.curation.schemas import (
    MedicalArticleResponse,
    HealthFacilityResponse,
    ReadinessResponse,
    FacilityConfirmationRequest,
)
from app.modules.curation.service import calculate_readiness

router = APIRouter(prefix="/api", tags=["Kurasi Medis & Pemetaan Faskes"])

@router.get("/articles", response_model=List[MedicalArticleResponse])
def list_articles(
    topic: Optional[str] = Query(None, description="Filter topik/kata kunci penyakit atau gejala"),
    db: Session = Depends(get_db),
):
    query = db.query(MedicalArticle)
    if topic:
        pattern = f"%{topic}%"
        query = query.filter(
            (MedicalArticle.topic.ilike(pattern)) | (MedicalArticle.title.ilike(pattern))
        )
    return query.order_by(MedicalArticle.credibility_score.desc()).all()

@router.get("/facilities", response_model=List[HealthFacilityResponse])
def list_facilities(
    bbox: Optional[str] = Query(None, description="Format: min_lon,min_lat,max_lon,max_lat"),
    type: Optional[str] = Query(None, description="puskesmas, klinik, rsud, apotek"),
    district: Optional[str] = Query(None, description="Nama kecamatan"),
    db: Session = Depends(get_db),
):
    query = db.query(HealthFacility)
    if type:
        query = query.filter(HealthFacility.facility_type.ilike(type))
    if district:
        query = query.filter(HealthFacility.district.ilike(f"%{district}%"))
    if bbox:
        try:
            min_lon, min_lat, max_lon, max_lat = [float(x) for x in bbox.split(",")]
            query = query.filter(
                HealthFacility.longitude >= min_lon,
                HealthFacility.longitude <= max_lon,
                HealthFacility.latitude >= min_lat,
                HealthFacility.latitude <= max_lat,
            )
        except ValueError:
            raise HTTPException(status_code=400, detail="Format bbox harus min_lon,min_lat,max_lon,max_lat")

    results = []
    for f in query.all():
        r = calculate_readiness(f, db)
        results.append(HealthFacilityResponse(
            id=f.id,
            name=f.name,
            facility_type=f.facility_type,
            district=f.district,
            area_category=f.area_category,
            latitude=f.latitude,
            longitude=f.longitude,
            services=[s.strip() for s in f.services.split(",")],
            operating_hours=f.operating_hours,
            readiness_score=r["readiness_score"],
            readiness_status=r["readiness_status"],
        ))
    return results

@router.get("/facilities/{facility_id}/readiness", response_model=ReadinessResponse)
def get_facility_readiness(
    facility_id: str,
    partner: PartnerClient = Depends(verify_partner_api_key),
    db: Session = Depends(get_db),
):
    facility = db.query(HealthFacility).filter(HealthFacility.id == facility_id).first()
    if not facility:
        raise HTTPException(status_code=404, detail="Fasilitas kesehatan tidak ditemukan")
    return calculate_readiness(facility, db)

@router.post("/facilities/{facility_id}/confirmations", response_model=ReadinessResponse, status_code=status.HTTP_201_CREATED)
def submit_confirmation(
    facility_id: str,
    payload: FacilityConfirmationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    facility = db.query(HealthFacility).filter(HealthFacility.id == facility_id).first()
    if not facility:
        raise HTTPException(status_code=404, detail="Fasilitas kesehatan tidak ditemukan")

    conf = FacilityConfirmation(
        facility_id=facility_id,
        user_id=current_user.id,
        is_open=payload.is_open,
        queue_level=payload.queue_level,
        note=payload.note,
    )
    db.add(conf)
    db.commit()
    return calculate_readiness(facility, db)
