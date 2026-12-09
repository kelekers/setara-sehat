import copy
import time
from typing import Any, Dict, Optional, Tuple


class TTLCache:
    """Cache in-memory berbasis TTL yang menyimpan salinan fresh dan stale."""

    def __init__(self, default_ttl_seconds: int = 300) -> None:
        self._default_ttl = max(int(default_ttl_seconds), 1)
        self._store: Dict[str, Tuple[Any, float]] = {}

    def set(self, key: str, data: Any, ttl_seconds: Optional[int] = None) -> None:
        """Simpan data ke cache dengan masa berlaku TTL."""
        ttl = self._default_ttl if ttl_seconds is None else max(int(ttl_seconds), 1)
        expires_at = time.monotonic() + ttl
        self._store[key] = (copy.deepcopy(data), expires_at)

    def get_fresh(self, key: str) -> Optional[Any]:
        """Ambil data cache apabila belum kedaluwarsa, atau None jika tidak tersedia."""
        entry = self._store.get(key)
        if entry is None:
            return None
        data, expires_at = entry
        if time.monotonic() > expires_at:
            return None
        return copy.deepcopy(data)

    def get_stale(self, key: str) -> Optional[Any]:
        """Ambil data cache terakhir meskipun TTL sudah kedaluwarsa (fallback)."""
        entry = self._store.get(key)
        if entry is None:
            return None
        data, _ = entry
        return copy.deepcopy(data)

    def clear(self) -> None:
        """Hapus seluruh entri cache."""
        self._store.clear()
