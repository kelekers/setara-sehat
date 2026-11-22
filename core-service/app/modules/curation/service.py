import math
from datetime import datetime, timezone, timedelta
from sqlalchemy.orm import Session
from app.modules.curation.models import HealthFacility, FacilityConfirmation

QUEUE_SCORE_MAP = {"sepi": 95.0, "sedang": 75.0, "penuh": 45.0}

def calculate_readiness(facility: HealthFacility, db: Session) -> dict:
    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(hours=24)
    confirmations = (
        db.query(FacilityConfirmation)
        .filter(
            FacilityConfirmation.facility_id == facility.id,
            FacilityConfirmation.created_at >= cutoff,
        )
        .order_by(FacilityConfirmation.created_at.desc())
        .all()
    )

    weighted_sum = facility.base_readiness_score * 1.0  # bobot dasar (solusi cold start)
    total_weight = 1.0

    for conf in confirmations:
        created = conf.created_at
        if created.tzinfo is None:
            created = created.replace(tzinfo=timezone.utc)
        age_hours = max((now - created).total_seconds() / 3600.0, 0.0)
        # Exponential time decay (half-life = 6 jam)
        weight = math.exp(-math.log(2) * (age_hours / 6.0)) * 2.0
        conf_score = QUEUE_SCORE_MAP.get(conf.queue_level, 70.0) if conf.is_open else 10.0
        weighted_sum += conf_score * weight
        total_weight += weight

    score = round(min(max(weighted_sum / total_weight, 0.0), 100.0), 1)
    if score >= 75.0:
        status_label = "Siap Melayani"
    elif score >= 45.0:
        status_label = "Terbatas / Antre"
    else:
        status_label = "Tutup / Penuh"

    return {
        "facility_id": facility.id,
        "facility_name": facility.name,
        "readiness_score": score,
        "readiness_status": status_label,
        "confirmation_count_24h": len(confirmations),
        "last_confirmed_at": confirmations[0].created_at if confirmations else None,
    }
