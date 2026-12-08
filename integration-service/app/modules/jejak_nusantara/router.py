from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Path, Query
from fastapi.responses import JSONResponse

from app.cache import TTLCache
from app.config import Settings, get_settings
from app.geo import distance_km
from app.modules.jejak_nusantara.client import (
    IntegrationUpstreamClient,
    UpstreamNotFoundError,
    UpstreamUnavailableError,
)
from app.modules.jejak_nusantara.schemas import (
    CulturalStoryDetail,
    DestinationDetailMeta,
    DestinationDetailResponse,
    DestinationFilterParams,
    DestinationsListResponse,
    DestinationSummary,
    HealthResponse,
    NearbyFacility,
    ResponseMeta,
    StoryDetailResponse,
    StorySummary,
)

DEMO_COORDINATES_NOTICE = (
    "Koordinat destinasi demo digunakan untuk uji integrasi. "
    "Pastikan lokasi fasilitas kesehatan terverifikasi sebelum kunjungan."
)

router = APIRouter(tags=["Integrasi Wisata & Kesehatan (JejakNusantara)"])

_cache_instance: Optional[TTLCache] = None


def get_cache(settings: Settings = Depends(get_settings)) -> TTLCache:
    """Mengembalikan cache TTL bersama untuk layanan integrasi."""
    global _cache_instance
    if _cache_instance is None:
        _cache_instance = TTLCache(default_ttl_seconds=settings.CACHE_TTL_SECONDS)
    return _cache_instance


def get_upstream_client(
    settings: Settings = Depends(get_settings),
    cache: TTLCache = Depends(get_cache),
) -> IntegrationUpstreamClient:
    """Dependency penyedia upstream client."""
    return IntegrationUpstreamClient(settings=settings, cache=cache)


def _unavailable_response(exc: UpstreamUnavailableError) -> JSONResponse:
    headers = {"Retry-After": exc.retry_after} if exc.retry_after else None
    return JSONResponse(
        status_code=503,
        content={"detail": exc.detail, "error": "upstream_unavailable"},
        headers=headers,
    )


def _normalize_services(raw_services: Any) -> List[str]:
    if isinstance(raw_services, list):
        return [str(s).strip() for s in raw_services if s is not None and str(s).strip()]
    if isinstance(raw_services, str):
        return [s.strip() for s in raw_services.split(",") if s.strip()]
    return []


def _to_destination_summary(item: Dict[str, Any]) -> DestinationSummary:
    return DestinationSummary(
        id=str(item.get("id") or ""),
        name=str(item.get("name") or ""),
        region=str(item.get("region") or ""),
        category=str(item.get("category") or ""),
        description=str(item.get("description") or ""),
    )


def _to_story_summary(item: Dict[str, Any]) -> StorySummary:
    return StorySummary(
        id=str(item.get("id") or ""),
        title=str(item.get("title") or ""),
        category=str(item.get("category") or ""),
    )


def _to_nearby_facilities(
    raw_facilities: Any,
    dest_lat: Optional[float],
    dest_lon: Optional[float],
) -> List[NearbyFacility]:
    if not isinstance(raw_facilities, list):
        return []

    has_dest_coords = dest_lat is not None and dest_lon is not None
    facilities: List[NearbyFacility] = []
    for item in raw_facilities:
        if not isinstance(item, dict):
            continue
        lat = item.get("latitude")
        lon = item.get("longitude")
        if lat is None or lon is None:
            continue
        try:
            lat_f = float(lat)
            lon_f = float(lon)
            score_f = float(
                item.get("readiness_score") if item.get("readiness_score") is not None else 0.0
            )
        except (TypeError, ValueError):
            continue
        dist = (
            distance_km(float(dest_lat), float(dest_lon), lat_f, lon_f)
            if has_dest_coords
            else None
        )
        facilities.append(
            NearbyFacility(
                id=str(item.get("id") or ""),
                name=str(item.get("name") or ""),
                facility_type=str(item.get("facility_type") or ""),
                district=str(item.get("district") or ""),
                area_category=str(item.get("area_category") or ""),
                latitude=lat_f,
                longitude=lon_f,
                services=_normalize_services(item.get("services")),
                operating_hours=str(item.get("operating_hours") or ""),
                readiness_score=score_f,
                readiness_status=str(item.get("readiness_status") or ""),
                distance_km=dist,
            )
        )

    facilities.sort(
        key=lambda f: (
            f.distance_km is None,
            f.distance_km if f.distance_km is not None else float("inf"),
        )
    )
    return facilities


@router.get("/health", response_model=HealthResponse, tags=["System"])
async def health_check(
    check_upstream: bool = Query(
        default=False,
        description="Jika true, ikut memeriksa /api/health JejakNusantara dan SetaraSehat.",
    ),
    client: IntegrationUpstreamClient = Depends(get_upstream_client),
):
    if not check_upstream:
        return HealthResponse(status="ok")

    upstreams = await client.check_upstreams_health()
    all_ok = all(info.get("ok") for info in upstreams.values())
    return HealthResponse(
        status="ok" if all_ok else "degraded",
        upstreams=upstreams,
    )


@router.get(
    "/api/v1/wisata/destinations",
    response_model=DestinationsListResponse,
)
async def list_destinations(
    q: Optional[str] = Query(default=None, max_length=100),
    region: Optional[str] = Query(default=None, max_length=100),
    category: Optional[str] = Query(default=None, max_length=100),
    client: IntegrationUpstreamClient = Depends(get_upstream_client),
):
    filters = DestinationFilterParams(
        q=q.strip() if q and q.strip() else None,
        region=region.strip() if region and region.strip() else None,
        category=category.strip() if category and category.strip() else None,
    )

    try:
        result = await client.get_destinations(
            q=filters.q,
            region=filters.region,
            category=filters.category,
        )
    except UpstreamUnavailableError as exc:
        return _unavailable_response(exc)

    raw_items = result.data if isinstance(result.data, list) else []
    items = [_to_destination_summary(item) for item in raw_items if isinstance(item, dict)]

    message: Optional[str] = None
    if result.degraded:
        message = (
            "Menampilkan data tersimpan karena layanan JejakNusantara sedang "
            "mengalami gangguan."
        )
    elif not items:
        message = "Destinasi wisata tidak ditemukan untuk kriteria pencarian saat ini."

    return DestinationsListResponse(
        items=items,
        total=len(items),
        message=message,
        meta=ResponseMeta(
            source="JejakNusantara",
            cached=result.cached,
            degraded=result.degraded,
        ),
    )


@router.get(
    "/api/v1/wisata/destinations/{destination_id}",
    response_model=DestinationDetailResponse,
)
async def get_destination_detail(
    destination_id: str = Path(..., min_length=1, max_length=100),
    client: IntegrationUpstreamClient = Depends(get_upstream_client),
):
    clean_id = destination_id.strip()
    if not clean_id:
        raise HTTPException(status_code=400, detail="ID destinasi tidak boleh kosong.")

    try:
        dest_result = await client.get_destination_detail(clean_id)
    except UpstreamNotFoundError as exc:
        raise HTTPException(status_code=404, detail=exc.detail)
    except UpstreamUnavailableError as exc:
        return _unavailable_response(exc)

    dest_data: Dict[str, Any] = dest_result.data if isinstance(dest_result.data, dict) else {}
    dest_lat = dest_data.get("latitude")
    dest_lon = dest_data.get("longitude")

    fac_degraded = False
    fac_stale_used = False
    fac_available = True
    facilities: List[NearbyFacility] = []
    notes: List[str] = []

    if dest_result.degraded:
        notes.append(
            "Detail destinasi disajikan dari salinan cache karena JejakNusantara "
            "sedang mengalami gangguan."
        )

    try:
        fac_result = await client.get_facilities()
        fac_degraded = fac_result.degraded
        fac_stale_used = fac_result.stale
        facilities = _to_nearby_facilities(fac_result.data, dest_lat, dest_lon)
        if fac_degraded:
            notes.append(
                "Daftar faskes SetaraSehat menggunakan salinan cache karena "
                "server SetaraSehat sedang mengalami gangguan."
            )
    except UpstreamUnavailableError:
        fac_degraded = True
        fac_available = False
        facilities = []
        notes.append(
            "Daftar faskes SetaraSehat sementara tidak tersedia; detail destinasi "
            "tetap ditampilkan tanpa daftar faskes terdekat."
        )

    raw_stories = dest_data.get("stories") if isinstance(dest_data.get("stories"), list) else []
    stories = [_to_story_summary(s) for s in raw_stories if isinstance(s, dict)]

    return DestinationDetailResponse(
        id=str(dest_data.get("id") or clean_id),
        name=str(dest_data.get("name") or ""),
        region=str(dest_data.get("region") or ""),
        category=str(dest_data.get("category") or ""),
        description=str(dest_data.get("description") or ""),
        latitude=float(dest_lat) if dest_lat is not None else None,
        longitude=float(dest_lon) if dest_lon is not None else None,
        visit_information=dest_data.get("visit_information"),
        stories=stories,
        nearby_facilities=facilities,
        message=" ".join(notes) if notes else None,
        meta=DestinationDetailMeta(
            source="JejakNusantara & SetaraSehat",
            cached=dest_result.cached or fac_stale_used,
            degraded=dest_result.degraded or fac_degraded,
            facilities_available=fac_available,
            notice=DEMO_COORDINATES_NOTICE,
        ),
    )


@router.get(
    "/api/v1/wisata/stories/{story_id}",
    response_model=StoryDetailResponse,
)
async def get_story_detail(
    story_id: str = Path(..., min_length=1, max_length=100),
    client: IntegrationUpstreamClient = Depends(get_upstream_client),
):
    clean_id = story_id.strip()
    if not clean_id:
        raise HTTPException(status_code=400, detail="ID cerita budaya tidak boleh kosong.")

    try:
        result = await client.get_cultural_story(clean_id)
    except UpstreamNotFoundError as exc:
        raise HTTPException(status_code=404, detail=exc.detail)
    except UpstreamUnavailableError as exc:
        return _unavailable_response(exc)

    raw_story = result.data if isinstance(result.data, dict) else {}
    raw_dests = (
        raw_story.get("destinations") if isinstance(raw_story.get("destinations"), list) else []
    )
    story = CulturalStoryDetail(
        id=str(raw_story.get("id") or clean_id),
        title=str(raw_story.get("title") or ""),
        category=str(raw_story.get("category") or ""),
        narrative=str(raw_story.get("narrative") or ""),
        source=raw_story.get("source"),
        destinations=[_to_destination_summary(d) for d in raw_dests if isinstance(d, dict)],
    )

    message = (
        "Menampilkan cerita budaya tersimpan karena layanan JejakNusantara "
        "sedang mengalami gangguan."
        if result.degraded
        else None
    )

    return StoryDetailResponse(
        story=story,
        message=message,
        meta=ResponseMeta(
            source="JejakNusantara",
            cached=result.cached,
            degraded=result.degraded,
        ),
    )
