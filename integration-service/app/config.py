from functools import lru_cache
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Konfigurasi layanan integrasi dari environment variables."""

    SETARASEHAT_BASE_URL: str = "https://jinpachi.stei.fun"
    JEJAK_NUSANTARA_BASE_URL: str = "https://ozanfikrilagi.stei.fun"
    LULULALA_BASE_URL: str = "https://lululala.stei.fun/api"
    LULULALA_API_KEY: str = ""
    UPSTREAM_TIMEOUT_SECONDS: float = 7.0
    CACHE_TTL_SECONDS: int = 300

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator(
        "SETARASEHAT_BASE_URL",
        "JEJAK_NUSANTARA_BASE_URL",
        "LULULALA_BASE_URL",
        mode="before",
    )
    @classmethod
    def strip_trailing_slash(cls, value: str) -> str:
        return str(value or "").strip().rstrip("/")


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Mengembalikan instance konfigurasi singleton."""
    return Settings()
