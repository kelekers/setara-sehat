import asyncio
from dataclasses import dataclass
from typing import Any, Dict, Optional
from urllib.parse import quote
import httpx

from app.cache import TTLCache
from app.config import Settings

DEFAULT_HEADERS = {
    "Accept": "application/json",
    "User-Agent": "SetaraSehat-Integration-Service/1.0",
}


class UpstreamNotFoundError(Exception):
    """Dilempar saat resource upstream mengembalikan HTTP 404."""

    def __init__(self, detail: str) -> None:
        super().__init__(detail)
        self.detail = detail


class UpstreamUnavailableError(Exception):
    """Dilempar saat upstream gagal dan tidak ada stale cache yang dapat dipakai."""

    def __init__(self, detail: str, retry_after: Optional[str] = None) -> None:
        super().__init__(detail)
        self.detail = detail
        self.retry_after = retry_after


@dataclass
class FetchResult:
    data: Any
    cached: bool = False
    stale: bool = False
    degraded: bool = False
    error_detail: Optional[str] = None
    retry_after: Optional[str] = None


class IntegrationUpstreamClient:
    """Client HTTP asinkron ke JejakNusantara & SetaraSehat dengan TTL/stale cache."""

    def __init__(self, settings: Settings, cache: TTLCache) -> None:
        self.settings = settings
        self.cache = cache

    async def _fetch_json_with_cache(
        self,
        *,
        source_name: str,
        url: str,
        cache_key: str,
        params: Optional[Dict[str, str]] = None,
        not_found_detail: Optional[str] = None,
    ) -> FetchResult:
        fresh = self.cache.get_fresh(cache_key)
        if fresh is not None:
            return FetchResult(data=fresh, cached=True, stale=False, degraded=False)

        reason = f"Layanan {source_name} sementara tidak dapat dijangkau."
        retry_after: Optional[str] = None

        try:
            async with httpx.AsyncClient(
                timeout=self.settings.UPSTREAM_TIMEOUT_SECONDS,
                headers=DEFAULT_HEADERS,
            ) as client:
                response = await client.get(url, params=params)
        except httpx.TimeoutException:
            reason = (
                f"Permintaan ke {source_name} melebihi batas waktu "
                f"({self.settings.UPSTREAM_TIMEOUT_SECONDS:g} detik)."
            )
            return self._fallback_or_raise(cache_key, reason, retry_after)
        except httpx.RequestError:
            reason = f"Gagal terhubung ke layanan {source_name}."
            return self._fallback_or_raise(cache_key, reason, retry_after)

        if response.status_code == 404:
            raise UpstreamNotFoundError(
                not_found_detail or f"Data tidak ditemukan di {source_name}."
            )

        if response.status_code == 429:
            retry_after = response.headers.get("Retry-After")
            reason = f"Layanan {source_name} sedang membatasi permintaan (HTTP 429)."
            return self._fallback_or_raise(cache_key, reason, retry_after)

        if response.status_code >= 400:
            reason = f"Layanan {source_name} mengembalikan kode status {response.status_code}."
            return self._fallback_or_raise(cache_key, reason, retry_after)

        try:
            payload = response.json()
        except ValueError:
            reason = f"Layanan {source_name} mengirim respons non-JSON yang tidak valid."
            return self._fallback_or_raise(cache_key, reason, retry_after)

        self.cache.set(cache_key, payload, self.settings.CACHE_TTL_SECONDS)
        return FetchResult(data=payload, cached=False, stale=False, degraded=False)

    def _fallback_or_raise(
        self,
        cache_key: str,
        reason: str,
        retry_after: Optional[str],
    ) -> FetchResult:
        stale = self.cache.get_stale(cache_key)
        if stale is not None:
            return FetchResult(
                data=stale,
                cached=True,
                stale=True,
                degraded=True,
                error_detail=reason,
                retry_after=retry_after,
            )
        raise UpstreamUnavailableError(detail=reason, retry_after=retry_after)

    async def get_destinations(
        self,
        *,
        q: Optional[str] = None,
        region: Optional[str] = None,
        category: Optional[str] = None,
    ) -> FetchResult:
        params: Dict[str, str] = {}
        if q:
            params["q"] = q
        if region:
            params["region"] = region
        if category:
            params["category"] = category

        cache_key = (
            f"jn:destinations:q={params.get('q', '')}"
            f":region={params.get('region', '')}"
            f":category={params.get('category', '')}"
        )
        return await self._fetch_json_with_cache(
            source_name="JejakNusantara",
            url=f"{self.settings.JEJAK_NUSANTARA_BASE_URL}/api/destinations",
            cache_key=cache_key,
            params=params or None,
        )

    async def get_destination_detail(self, destination_id: str) -> FetchResult:
        encoded_id = quote(destination_id, safe="")
        return await self._fetch_json_with_cache(
            source_name="JejakNusantara",
            url=f"{self.settings.JEJAK_NUSANTARA_BASE_URL}/api/destinations/{encoded_id}",
            cache_key=f"jn:destination:{destination_id}",
            not_found_detail="Destinasi wisata tidak ditemukan di JejakNusantara.",
        )

    async def get_cultural_story(self, story_id: str) -> FetchResult:
        encoded_id = quote(story_id, safe="")
        return await self._fetch_json_with_cache(
            source_name="JejakNusantara",
            url=f"{self.settings.JEJAK_NUSANTARA_BASE_URL}/api/cultural-stories/{encoded_id}",
            cache_key=f"jn:story:{story_id}",
            not_found_detail="Cerita budaya tidak ditemukan di JejakNusantara.",
        )

    async def get_facilities(self) -> FetchResult:
        return await self._fetch_json_with_cache(
            source_name="SetaraSehat",
            url=f"{self.settings.SETARASEHAT_BASE_URL}/api/facilities",
            cache_key="ss:facilities",
        )

    async def _probe_health(self, url: str) -> Dict[str, Any]:
        try:
            async with httpx.AsyncClient(
                timeout=self.settings.UPSTREAM_TIMEOUT_SECONDS,
                headers=DEFAULT_HEADERS,
            ) as client:
                response = await client.get(url)
            detail: Any = None
            try:
                detail = response.json()
            except ValueError:
                detail = response.text[:200] if response.text else None
            return {
                "ok": response.status_code < 400,
                "status_code": response.status_code,
                "detail": detail,
            }
        except httpx.TimeoutException:
            return {"ok": False, "status_code": None, "detail": "Timeout"}
        except httpx.RequestError as exc:
            return {"ok": False, "status_code": None, "detail": str(exc)}

    async def check_upstreams_health(self) -> Dict[str, Dict[str, Any]]:
        jn_url = f"{self.settings.JEJAK_NUSANTARA_BASE_URL}/api/health"
        ss_url = f"{self.settings.SETARASEHAT_BASE_URL}/api/health"
        jn_res, ss_res = await asyncio.gather(
            self._probe_health(jn_url),
            self._probe_health(ss_url),
        )
        return {
            "jejak_nusantara": jn_res,
            "setara_sehat": ss_res,
        }
