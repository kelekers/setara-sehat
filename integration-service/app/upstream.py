from dataclasses import dataclass
from typing import Any, Dict, Optional
from fastapi import Depends
import httpx

from app.cache import TTLCache
from app.config import Settings, get_settings

DEFAULT_HEADERS = {
    "Accept": "application/json",
    "User-Agent": "SetaraSehat-Integration-Service/1.0",
}

_cache_instance: Optional[TTLCache] = None


def get_cache(settings: Settings = Depends(get_settings)) -> TTLCache:
    """Mengembalikan instance cache TTL bersama untuk seluruh modul integrasi."""
    global _cache_instance
    if _cache_instance is None:
        _cache_instance = TTLCache(default_ttl_seconds=settings.CACHE_TTL_SECONDS)
    return _cache_instance


class UpstreamNotFoundError(Exception):
    """Dilempar saat resource upstream mengembalikan HTTP 404."""

    def __init__(self, detail: str) -> None:
        super().__init__(detail)
        self.detail = detail


class UpstreamUnavailableError(Exception):
    """Dilempar saat upstream gagal dan tidak ada stale cache yang dapat dipakai."""

    def __init__(
        self,
        detail: str,
        retry_after: Optional[str] = None,
        status_code: Optional[int] = None,
    ) -> None:
        super().__init__(detail)
        self.detail = detail
        self.retry_after = retry_after
        self.status_code = status_code


@dataclass
class FetchResult:
    data: Any
    cached: bool = False
    stale: bool = False
    degraded: bool = False
    error_detail: Optional[str] = None
    retry_after: Optional[str] = None


class BaseUpstreamClient:
    """Client HTTP asinkron bersama dengan dukungan TTL cache dan stale fallback."""

    def __init__(self, settings: Settings, cache: TTLCache) -> None:
        self.settings = settings
        self.cache = cache

    async def fetch_json_with_cache(
        self,
        *,
        source_name: str,
        url: str,
        cache_key: str,
        params: Optional[Dict[str, str]] = None,
        headers: Optional[Dict[str, str]] = None,
        ttl_seconds: Optional[int] = None,
        not_found_detail: Optional[str] = None,
    ) -> FetchResult:
        fresh = self.cache.get_fresh(cache_key)
        if fresh is not None:
            return FetchResult(data=fresh, cached=True, stale=False, degraded=False)

        timeout_s = max(float(self.settings.UPSTREAM_TIMEOUT_SECONDS), 0.5)
        req_headers = {**DEFAULT_HEADERS, **(headers or {})}
        reason = f"Layanan {source_name} sementara tidak dapat dijangkau."
        retry_after: Optional[str] = None

        try:
            async with httpx.AsyncClient(timeout=timeout_s, headers=req_headers) as client:
                response = await client.get(url, params=params)
        except httpx.TimeoutException:
            reason = (
                f"Permintaan ke {source_name} melebihi batas waktu "
                f"({timeout_s:g} detik)."
            )
            return self._fallback_or_raise(cache_key, reason, retry_after, None)
        except httpx.RequestError:
            reason = f"Gagal terhubung ke layanan {source_name}."
            return self._fallback_or_raise(cache_key, reason, retry_after, None)

        if response.status_code == 404:
            raise UpstreamNotFoundError(
                not_found_detail or f"Data tidak ditemukan di {source_name}."
            )

        if response.status_code == 429:
            retry_after = response.headers.get("Retry-After")
            reason = f"Layanan {source_name} sedang membatasi permintaan (HTTP 429)."
            return self._fallback_or_raise(cache_key, reason, retry_after, 429)

        if response.status_code == 401:
            reason = f"Autentikasi API {source_name} ditolak (HTTP 401)."
            return self._fallback_or_raise(cache_key, reason, retry_after, 401)

        if response.status_code >= 400:
            retry_after = response.headers.get("Retry-After")
            reason = f"Layanan {source_name} mengembalikan kode status {response.status_code}."
            return self._fallback_or_raise(
                cache_key, reason, retry_after, response.status_code
            )

        try:
            payload = response.json()
        except ValueError:
            reason = f"Layanan {source_name} mengirim respons non-JSON yang tidak valid."
            return self._fallback_or_raise(cache_key, reason, retry_after, response.status_code)

        ttl = self.settings.CACHE_TTL_SECONDS if ttl_seconds is None else ttl_seconds
        self.cache.set(cache_key, payload, ttl)
        return FetchResult(data=payload, cached=False, stale=False, degraded=False)

    def _fallback_or_raise(
        self,
        cache_key: str,
        reason: str,
        retry_after: Optional[str],
        status_code: Optional[int],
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
        raise UpstreamUnavailableError(
            detail=reason,
            retry_after=retry_after,
            status_code=status_code,
        )

    async def probe_health(self, url: str) -> Dict[str, Any]:
        timeout_s = max(float(self.settings.UPSTREAM_TIMEOUT_SECONDS), 0.5)
        try:
            async with httpx.AsyncClient(timeout=timeout_s, headers=DEFAULT_HEADERS) as client:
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
