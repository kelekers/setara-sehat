"""Jalankan core-service dari repo dengan database demo lokal untuk Expo Go."""

import argparse
import os
from pathlib import Path
import secrets

import uvicorn


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("host", help="IPv4 Wi-Fi laptop yang bisa diakses HP")
    parser.add_argument("--port", type=int, default=8000)
    args = parser.parse_args()

    mobile = Path(__file__).resolve().parents[1]
    database = mobile / ".expo" / "pwam-demo.sqlite3"
    database.parent.mkdir(exist_ok=True)
    os.environ["DATABASE_URL"] = "sqlite:///" + database.as_posix()
    os.environ.setdefault("JWT_SECRET", secrets.token_hex(32))
    uvicorn.run(
        "app.main:app",
        app_dir=str(mobile.parent / "core-service"),
        host=args.host,
        port=args.port,
    )


if __name__ == "__main__":
    main()
