from typing import Dict, Optional

from app.upstream import BaseUpstreamClient, FetchResult, UpstreamUnavailableError

BANDUNG_DEFAULT_BBOX = "107.55,-6.97,107.70,-6.85"
BANDUNG_SUMMARY_TTL_SECONDS = 180


class LululalaConfigMissingError(UpstreamUnavailableError):
    """Dilempar bila LULULALA_API_KEY belum diisi dan tidak ada stale cache."""

    def __init__(self) -> None:
        super().__init__(
            detail=(
                "Kunci API Lululala belum dikonfigurasi pada layanan integrasi. "
                "Penilaian risiko rute sementara tidak tersedia."
            ),
            status_code=None,
        )


class LululalaUpstreamClient(BaseUpstreamClient):
    """Adaptor Anti-Corruption Layer (ACL) untuk API Kelompok Lululala & SetaraSehat."""

    def _partner_headers(self) -> Dict[str, str]:
        api_key = self.settings.LULULALA_API_KEY.strip()
        return {"X-API-Key": api_key} if api_key else {}

    async def get_facilities(self) -> FetchResult:
        return await self.fetch_json_with_cache(
            source_name="SetaraSehat",
            url=f"{self.settings.SETARASEHAT_BASE_URL}/api/facilities",
            cache_key="ss:facilities",
        )

    async def get_route_risk(
        self,
        *,
        from_lat: float,
        from_lon: float,
        to_lat: float,
        to_lon: float,
    ) -> FetchResult:
        # Lululala /route-risk memakai format lat,lon (lintang terlebih dahulu).
        from_coord = f"{from_lat:.6f},{from_lon:.6f}"
        to_coord = f"{to_lat:.6f},{to_lon:.6f}"
        cache_key = f"lulu:route-risk:{from_coord}->{to_coord}"

        api_key = self.settings.LULULALA_API_KEY.strip()
        if not api_key:
            stale = self.cache.get_stale(cache_key)
            if stale is not None:
                return FetchResult(
                    data=stale,
                    cached=True,
                    stale=True,
                    degraded=True,
                    error_detail="Kunci API Lululala belum dikonfigurasi.",
                )
            raise LululalaConfigMissingError()

        return await self.fetch_json_with_cache(
            source_name="Lululala",
            url=f"{self.settings.LULULALA_BASE_URL}/route-risk",
            cache_key=cache_key,
            params={"from": from_coord, "to": to_coord},
            headers={"X-API-Key": api_key},
        )

    async def get_bandung_summary(self) -> FetchResult:
        return await self.fetch_json_with_cache(
            source_name="Lululala",
            url=f"{self.settings.LULULALA_BASE_URL}/summary",
            cache_key="lulu:summary:bandung",
            headers=self._partner_headers() or None,
            ttl_seconds=BANDUNG_SUMMARY_TTL_SECONDS,
        )

    async def get_bandung_hazards(self, bbox: str = BANDUNG_DEFAULT_BBOX) -> FetchResult:
        # Lululala /hazards memakai format bbox min_lon,min_lat,max_lon,max_lat (bujur dulu).
        clean_bbox = (bbox or BANDUNG_DEFAULT_BBOX).strip()
        return await self.fetch_json_with_cache(
            source_name="Lululala",
            url=f"{self.settings.LULULALA_BASE_URL}/hazards",
            cache_key=f"lulu:hazards:{clean_bbox}",
            params={"bbox": clean_bbox},
            headers=self._partner_headers() or None,
            ttl_seconds=BANDUNG_SUMMARY_TTL_SECONDS,
        )
