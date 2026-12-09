import asyncio
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Path, Query
from fastapi.responses import JSONResponse

from app.cache import TTLCache
from app.config import Settings, get_settings
from app.geo import distance_km
from app.upstream import FetchResult, UpstreamUnavailableError, get_cache
from app.modules.lululala.client import (
    BANDUNG_DEFAULT_BBOX,
    LululalaConfigMissingError,
    LululalaUpstreamClient,
)
from app.modules.lululala.schemas import (
    BandungCitySummary,
    BandungMobilitySummaryResponse,
    FacilityRouteRiskResponse,
    FacilityTargetSummary,
    HazardCause,
    MobilityMeta,
    RouteOriginOut,
    RouteRiskOut,
    WeatherConditionOut,
)

DEFAULT_ORIGIN_LAT = -6.8915
DEFAULT_ORIGIN_LON = 107.6107
DEFAULT_ORIGIN_LABEL = "ITB Ganesha"

router = APIRouter(
    prefix="/api/v1/mobility",
    tags=["Integrasi Mobilitas & Risiko Jalan (Lululala)"],
)


def get_lululala_client(
    settings: Settings = Depends(get_settings),
    cache: TTLCache = Depends(get_cache),
) -> LululalaUpstreamClient:
    """Dependency penyedia ACL client Lululala."""
    return LululalaUpstreamClient(settings=settings, cache=cache)


def _to_hazard_cause(item: Dict[str, Any]) -> Optional[HazardCause]:
    try:
        return HazardCause(
            id=int(item["id"]),
            incident_type=str(item.get("incident_type") or ""),
            severity=int(item.get("severity") or 0),
            lat=float(item["lat"]),
            lon=float(item["lon"]),
            confidence_score=float(item.get("confidence_score") or 0.0),
            status=str(item.get("status") or ""),
            report_count=int(item.get("report_count") or 0),
            updated_at=str(item.get("updated_at") or ""),
            last_report_at=item.get("last_report_at"),
        )
    except (KeyError, TypeError, ValueError):
        return None


def _parse_hazards(raw_items: Any) -> List[HazardCause]:
    if not isinstance(raw_items, list):
        return []
    parsed: List[HazardCause] = []
    for item in raw_items:
        if isinstance(item, dict):
            hazard = _to_hazard_cause(item)
            if hazard is not None:
                parsed.append(hazard)
    return parsed


def _to_route_risk(raw_data: Any) -> Optional[RouteRiskOut]:
    if not isinstance(raw_data, dict):
        return None
    return RouteRiskOut(
        risk_level=str(raw_data.get("risk_level") or "Tidak Diketahui"),
        risk_score=(
            float(raw_data["risk_score"]) if raw_data.get("risk_score") is not None else None
        ),
        weather_factor=(
            float(raw_data["weather_factor"])
            if raw_data.get("weather_factor") is not None
            else None
        ),
        matching_mode=raw_data.get("matching_mode"),
        causes=_parse_hazards(raw_data.get("causes")),
    )


def _to_summary(raw_data: Any) -> Optional[BandungCitySummary]:
    if not isinstance(raw_data, dict):
        return None
    raw_weather = raw_data.get("weather")
    weather = None
    if isinstance(raw_weather, dict):
        weather = WeatherConditionOut(
            rain_mm=float(raw_weather.get("rain_mm") or 0.0),
            weather_factor=float(raw_weather.get("weather_factor") or 0.0),
            recorded_at=raw_weather.get("recorded_at"),
        )
    return BandungCitySummary(
        city=str(raw_data.get("city") or "Bandung"),
        active_hazards=int(raw_data.get("active_hazards") or 0),
        easing_hazards=int(raw_data.get("easing_hazards") or 0),
        active_reports=int(raw_data.get("active_reports") or 0),
        reporters_today=int(raw_data.get("reporters_today") or 0),
        weather=weather,
        updated_at=str(raw_data.get("updated_at") or ""),
    )


def _friendly_lululala_notice(exc: UpstreamUnavailableError) -> str:
    if isinstance(exc, LululalaConfigMissingError):
        return exc.detail
    if exc.status_code == 401:
        return (
            "Autentikasi API Lululala ditolak. Penilaian risiko rute sementara "
            "tidak dapat dimuat."
        )
    if exc.status_code in (429, 503):
        return (
            "Layanan Lululala sedang membatasi permintaan sementara. "
            "Konfirmasi kesiapan faskes tetap dapat digunakan."
        )
    return (
        "Layanan kondisi jalan Lululala sementara tidak terjangkau. "
        "Konfirmasi kesiapan faskes tetap dapat digunakan."
    )


@router.get(
    "/facility-route-risk/{facility_id}",
    response_model=FacilityRouteRiskResponse,
)
async def get_facility_route_risk(
    facility_id: str = Path(..., min_length=1, max_length=100),
    origin_lat: Optional[float] = Query(default=None, ge=-90.0, le=90.0),
    origin_lon: Optional[float] = Query(default=None, ge=-180.0, le=180.0),
    client: LululalaUpstreamClient = Depends(get_lululala_client),
):
    clean_id = facility_id.strip()
    if not clean_id:
        raise HTTPException(status_code=400, detail="ID fasilitas tidak boleh kosong.")

    if (origin_lat is None) != (origin_lon is None):
        raise HTTPException(
            status_code=400,
            detail="Parameter origin_lat dan origin_lon harus diisi bersamaan.",
        )

    is_default_origin = origin_lat is None and origin_lon is None
    eff_lat = DEFAULT_ORIGIN_LAT if is_default_origin else float(origin_lat)
    eff_lon = DEFAULT_ORIGIN_LON if is_default_origin else float(origin_lon)
    origin = RouteOriginOut(
        lat=eff_lat,
        lon=eff_lon,
        label=DEFAULT_ORIGIN_LABEL if is_default_origin else "Titik Asal Pilihan",
        is_default=is_default_origin,
    )

    try:
        fac_result = await client.get_facilities()
    except UpstreamUnavailableError as exc:
        headers = {"Retry-After": exc.retry_after} if exc.retry_after else None
        return JSONResponse(
            status_code=503,
            content={"detail": exc.detail, "error": "upstream_unavailable"},
            headers=headers,
        )

    facilities_raw = fac_result.data if isinstance(fac_result.data, list) else []
    matched = next(
        (
            item
            for item in facilities_raw
            if isinstance(item, dict) and str(item.get("id") or "") == clean_id
        ),
        None,
    )
    if matched is None:
        raise HTTPException(
            status_code=404,
            detail="Fasilitas kesehatan tidak ditemukan di SetaraSehat.",
        )

    try:
        fac_lat = float(matched["latitude"])
        fac_lon = float(matched["longitude"])
    except (KeyError, TypeError, ValueError):
        raise HTTPException(
            status_code=502,
            detail="Koordinat fasilitas dari SetaraSehat tidak valid.",
        )

    facility = FacilityTargetSummary(
        id=str(matched.get("id") or clean_id),
        name=str(matched.get("name") or ""),
        facility_type=str(matched.get("facility_type") or ""),
        district=str(matched.get("district") or ""),
        area_category=str(matched.get("area_category") or ""),
        latitude=fac_lat,
        longitude=fac_lon,
        operating_hours=str(matched.get("operating_hours") or ""),
        readiness_score=float(
            matched.get("readiness_score")
            if matched.get("readiness_score") is not None
            else 0.0
        ),
        readiness_status=str(matched.get("readiness_status") or ""),
    )
    dist_km = distance_km(eff_lat, eff_lon, fac_lat, fac_lon)

    notices: List[str] = []
    if fac_result.degraded:
        notices.append(
            "Data faskes SetaraSehat memakai salinan cache karena server utama sedang sibuk."
        )

    route_risk: Optional[RouteRiskOut] = None
    risk_cached = False
    risk_degraded = False

    try:
        risk_result = await client.get_route_risk(
            from_lat=eff_lat,
            from_lon=eff_lon,
            to_lat=fac_lat,
            to_lon=fac_lon,
        )
        route_risk = _to_route_risk(risk_result.data)
        risk_cached = risk_result.cached
        risk_degraded = risk_result.degraded
        if risk_result.degraded:
            notices.append(
                "Menampilkan penilaian risiko rute tersimpan karena layanan Lululala "
                "sedang mengalami gangguan atau pembatasan permintaan."
            )
    except UpstreamUnavailableError as exc:
        risk_degraded = True
        route_risk = None
        notices.append(_friendly_lululala_notice(exc))

    return FacilityRouteRiskResponse(
        facility=facility,
        origin=origin,
        distance_km=dist_km,
        route_risk=route_risk,
        meta=MobilityMeta(
            source="Lululala & SetaraSehat",
            cached=risk_cached or fac_result.stale,
            degraded=risk_degraded or fac_result.degraded,
            notice=" ".join(notices) if notices else None,
        ),
    )


@router.get(
    "/bandung-summary",
    response_model=BandungMobilitySummaryResponse,
)
async def get_bandung_mobility_summary(
    client: LululalaUpstreamClient = Depends(get_lululala_client),
):
    summary_outcome, hazards_outcome = await asyncio.gather(
        client.get_bandung_summary(),
        client.get_bandung_hazards(BANDUNG_DEFAULT_BBOX),
        return_exceptions=True,
    )

    summary_obj: Optional[BandungCitySummary] = None
    hazards_list: List[HazardCause] = []
    total_hazards = 0
    cached = False
    degraded = False
    notices: List[str] = []

    if isinstance(summary_outcome, FetchResult):
        summary_obj = _to_summary(summary_outcome.data)
        cached = cached or summary_outcome.cached
        degraded = degraded or summary_outcome.degraded
        if summary_outcome.degraded:
            notices.append("Ringkasan kondisi jalan Bandung berasal dari salinan cache.")
    elif isinstance(summary_outcome, UpstreamUnavailableError):
        degraded = True
        notices.append("Ringkasan kondisi jalan Lululala sementara tidak tersedia.")
    else:
        degraded = True
        notices.append("Ringkasan kondisi jalan Lululala gagal dimuat.")

    if isinstance(hazards_outcome, FetchResult):
        raw_hazards = hazards_outcome.data if isinstance(hazards_outcome.data, dict) else {}
        hazards_list = _parse_hazards(raw_hazards.get("hazards"))
        total_hazards = int(raw_hazards.get("total") or len(hazards_list))
        cached = cached or hazards_outcome.cached
        degraded = degraded or hazards_outcome.degraded
        if hazards_outcome.degraded:
            notices.append("Daftar titik rawan Bandung berasal dari salinan cache.")
    elif isinstance(hazards_outcome, UpstreamUnavailableError):
        degraded = True
        notices.append("Daftar titik rawan Lululala sementara tidak tersedia.")
    else:
        degraded = True
        notices.append("Daftar titik rawan Lululala gagal dimuat.")

    active_count = summary_obj.active_hazards if summary_obj is not None else total_hazards
    if summary_obj is None and isinstance(hazards_outcome, Exception):
        status_label = "Tidak Diketahui"
        message = "Ringkasan kondisi jalan Kota Bandung sementara tidak dapat dimuat."
    elif active_count == 0 and total_hazards == 0:
        status_label = "Kondusif / Aman"
        message = "Jalan Kota Bandung terpantau aman (0 titik rawan aktif)."
    else:
        status_label = "Waspada Titik Rawan"
        message = (
            f"Terpantau {active_count} titik rawan aktif di Kota Bandung."
        )

    return BandungMobilitySummaryResponse(
        city=summary_obj.city if summary_obj is not None else "Bandung",
        summary=summary_obj,
        total=total_hazards,
        hazards=hazards_list,
        status_label=status_label,
        message=message,
        meta=MobilityMeta(
            source="Lululala",
            cached=cached,
            degraded=degraded,
            notice=" ".join(notices) if notices else None,
        ),
    )
