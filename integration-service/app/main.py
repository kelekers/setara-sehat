from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.modules.jejak_nusantara.router import router as jejak_nusantara_router
from app.modules.lululala.router import router as lululala_router

app = FastAPI(
    title="SetaraSehat Integration Service",
    description=(
        "Layanan integrasi eksternal (di luar STB) untuk mengagregasi destinasi "
        "dan cerita budaya JejakNusantara serta kondisi jalan dan risiko rute "
        "Kelompok Lululala dengan kesiapan faskes SetaraSehat."
    ),
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["GET", "OPTIONS"],
    allow_headers=["*"],
)

app.include_router(jejak_nusantara_router)
app.include_router(lululala_router)
