import asyncio
from typing import Any, Dict, Optional
from urllib.parse import quote

from app.upstream import BaseUpstreamClient, FetchResult


class IntegrationUpstreamClient(BaseUpstreamClient):
    """Client HTTP asinkron ke JejakNusantara & SetaraSehat dengan TTL/stale cache."""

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
        return await self.fetch_json_with_cache(
            source_name="JejakNusantara",
            url=f"{self.settings.JEJAK_NUSANTARA_BASE_URL}/api/destinations",
            cache_key=cache_key,
            params=params or None,
        )

    async def get_destination_detail(self, destination_id: str) -> FetchResult:
        encoded_id = quote(destination_id, safe="")
        return await self.fetch_json_with_cache(
            source_name="JejakNusantara",
            url=f"{self.settings.JEJAK_NUSANTARA_BASE_URL}/api/destinations/{encoded_id}",
            cache_key=f"jn:destination:{destination_id}",
            not_found_detail="Destinasi wisata tidak ditemukan di JejakNusantara.",
        )

    async def get_cultural_story(self, story_id: str) -> FetchResult:
        encoded_id = quote(story_id, safe="")
        return await self.fetch_json_with_cache(
            source_name="JejakNusantara",
            url=f"{self.settings.JEJAK_NUSANTARA_BASE_URL}/api/cultural-stories/{encoded_id}",
            cache_key=f"jn:story:{story_id}",
            not_found_detail="Cerita budaya tidak ditemukan di JejakNusantara.",
        )

    async def get_facilities(self) -> FetchResult:
        return await self.fetch_json_with_cache(
            source_name="SetaraSehat",
            url=f"{self.settings.SETARASEHAT_BASE_URL}/api/facilities",
            cache_key="ss:facilities",
        )

    async def check_upstreams_health(self) -> Dict[str, Dict[str, Any]]:
        jn_url = f"{self.settings.JEJAK_NUSANTARA_BASE_URL}/api/health"
        ss_url = f"{self.settings.SETARASEHAT_BASE_URL}/api/health"
        ll_url = f"{self.settings.LULULALA_BASE_URL}/health"
        jn_res, ss_res, ll_res = await asyncio.gather(
            self.probe_health(jn_url),
            self.probe_health(ss_url),
            self.probe_health(ll_url),
        )
        return {
            "setara_sehat": ss_res,
            "jejak_nusantara": jn_res,
            "lululala": ll_res,
        }
