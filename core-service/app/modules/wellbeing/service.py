from sqlalchemy.orm import Session
from app.modules.wellbeing.models import WellbeingProfile, DailyLog
from app.modules.curation.models import MedicalArticle, HealthFacility
from app.modules.curation.service import calculate_readiness

def evaluate_wellbeing(profile: WellbeingProfile, activity_min: int, water_liters: float,
                       sleep_hours: float, symptom: str | None, local_temp_c: float,
                       local_aqi: int, db: Session) -> dict:
    # Kalibrasi target hidrasi saat suhu udara meningkat (> 28C)
    calibrated_water = profile.target_water_liters + (0.4 if local_temp_c >= 28.0 else 0.0)

    act_ratio = min(activity_min / max(profile.target_activity_min, 1), 1.0)
    water_ratio = min(water_liters / max(calibrated_water, 0.5), 1.0)
    sleep_ratio = min(sleep_hours / max(profile.target_sleep_hours, 1.0), 1.0)

    score = (act_ratio * 35.0) + (water_ratio * 35.0) + (sleep_ratio * 30.0)
    if symptom and symptom.strip():
        score -= 15.0

    # Cek tren penurunan 2 log terakhir + hari ini (3 hari berturut-turut)
    recent_logs = (
        db.query(DailyLog)
        .filter(DailyLog.user_id == profile.user_id)
        .order_by(DailyLog.log_date.desc(), DailyLog.created_at.desc())
        .limit(2)
        .all()
    )
    declining_trend = False
    if len(recent_logs) == 2 and score < recent_logs[0].wellbeing_index < recent_logs[1].wellbeing_index:
        declining_trend = True
        score -= 10.0

    score = round(min(max(score, 0.0), 100.0), 1)
    if score >= 75.0 and not declining_trend:
        risk_level = "Optimal"
    elif score >= 50.0:
        risk_level = "Perlu Perhatian"
    else:
        risk_level = "Risiko Tinggi"

    recs = []
    if local_temp_c >= 28.0:
        recs.append(f"Suhu lokal {local_temp_c}°C cukup tinggi; target hidrasi disesuaikan menjadi {calibrated_water:.1f} L.")
    if local_aqi > 100:
        recs.append("Kualitas udara menurun (AQI > 100); disarankan berolahraga di dalam ruangan.")
    if water_liters < calibrated_water:
        recs.append(f"Tambahkan asupan air minum sekitar {calibrated_water - water_liters:.1f} L lagi.")
    if sleep_hours < profile.target_sleep_hours:
        recs.append("Durasi tidur di bawah target personal; prioritaskan istirahat malam ini.")
    if declining_trend:
        recs.append("Terdeteksi tren penurunan kebugaran selama 3 hari berturut-turut.")

    suggested_article = None
    suggested_facility = None
    if risk_level == "Risiko Tinggi" or (symptom and symptom.strip()):
        if symptom:
            art = db.query(MedicalArticle).filter(
                (MedicalArticle.topic.ilike(f"%{symptom}%")) | (MedicalArticle.title.ilike(f"%{symptom}%"))
            ).first()
            if art:
                suggested_article = art.title
        if not suggested_article:
            art = db.query(MedicalArticle).first()
            suggested_article = art.title if art else None

        fac = db.query(HealthFacility).filter(HealthFacility.district.ilike(f"%{profile.district}%")).first()
        if not fac:
            fac = db.query(HealthFacility).first()
        if fac:
            r = calculate_readiness(fac, db)
            suggested_facility = f"{fac.name} ({r['readiness_status']} - Skor {r['readiness_score']})"
            recs.append(f"Pertimbangkan pemeriksaan ke {suggested_facility}.")

    if not recs:
        recs.append("Gaya hidup harian Anda optimal. Pertahankan pola aktivitas, hidrasi, dan istirahat ini.")

    return {
        "wellbeing_index": score,
        "health_risk_level": risk_level,
        "calibrated_water_target": round(calibrated_water, 2),
        "declining_3_day_trend": declining_trend,
        "recommendations": recs,
        "suggested_article_title": suggested_article,
        "suggested_facility_name": suggested_facility,
    }
