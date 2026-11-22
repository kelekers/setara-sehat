from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine, SessionLocal
from app.modules.identity.models import User, PartnerClient
from app.modules.identity.security import hash_password
from app.modules.identity.router import router as identity_router
from app.modules.curation.models import MedicalArticle, HealthFacility
from app.modules.curation.router import router as curation_router
from app.modules.wellbeing.models import WellbeingProfile, DailyLog
from app.modules.wellbeing.router import router as wellbeing_router

def seed_all():
    db = SessionLocal()
    try:
        if not db.query(User).filter(User.email == "demo@setarasehat.id").first():
            db.add(User(
                email="demo@setarasehat.id",
                full_name="Warga Pangalengan (Demo)",
                password_hash=hash_password("SetaraSehat2026!"),
                role="user",
            ))
        if not db.query(PartnerClient).filter(PartnerClient.group_name == "k01-demo-partner").first():
            db.add(PartnerClient(
                group_name="k01-demo-partner",
                api_key="setarasehat-k01-partner-key-2026",
                is_active=True,
            ))
        if db.query(MedicalArticle).count() == 0:
            db.add_all([
                MedicalArticle(
                    id="art-demam-01",
                    title="Penanganan Awal Demam dan Nyeri Otot di Rumah",
                    topic="demam",
                    summary="Kompres hangat, perbanyak cairan oral, istirahat cukup, dan pantau suhu tubuh. Segera ke puskesmas jika demam > 3 hari atau disertai sesak napas.",
                    reference_source="MedlinePlus Connect (NIH) & WHO",
                    credibility_score=0.96,
                ),
                MedicalArticle(
                    id="art-hipertensi-01",
                    title="Panduan Gaya Hidup Preventif untuk Hipertensi",
                    topic="hipertensi",
                    summary="Batasi asupan garam (< 5g/hari), lakukan aktivitas fisik aerobik minimal 30 menit/hari, dan periksa tekanan darah rutin di faskes terdekat.",
                    reference_source="WHO Global Health Observatory",
                    credibility_score=0.98,
                ),
                MedicalArticle(
                    id="art-dehidrasi-01",
                    title="Pencegahan Dehidrasi saat Suhu Udara Meningkat",
                    topic="hidrasi",
                    summary="Tingkatkan konsumsi air minum minimal 400-500 ml di atas kebutuhan harian saat cuaca panas; kenali tanda awal seperti pusing dan urin pekat.",
                    reference_source="MedlinePlus Connect (NIH)",
                    credibility_score=0.94,
                ),
            ])
        if db.query(HealthFacility).count() == 0:
            db.add_all([
                HealthFacility(
                    id="faskes-pangalengan-01",
                    name="Puskesmas Pangalengan",
                    facility_type="puskesmas",
                    district="Pangalengan",
                    area_category="pelosok",
                    latitude=-7.1765,
                    longitude=107.5682,
                    services="UGD 24 Jam, Poli Umum, KIA, Farmasi",
                    operating_hours="07:30 - 14:00 (UGD 24 Jam)",
                    base_readiness_score=82.0,
                ),
                HealthFacility(
                    id="faskes-ciwidey-01",
                    name="Puskesmas Ciwidey",
                    facility_type="puskesmas",
                    district="Ciwidey",
                    area_category="pelosok",
                    latitude=-7.0921,
                    longitude=107.4608,
                    services="Poli Umum, Poli Gigi, KIA, Laboratorium Dasar",
                    operating_hours="08:00 - 14:00",
                    base_readiness_score=78.0,
                ),
                HealthFacility(
                    id="faskes-bandung-rshs",
                    name="RSUP Dr. Hasan Sadikin Bandung",
                    facility_type="rsud",
                    district="Sukajadi",
                    area_category="kota",
                    latitude=-6.8986,
                    longitude=107.5989,
                    services="IGD 24 Jam, Spesialis Lengkap, ICU, Radiologi",
                    operating_hours="24 Jam",
                    base_readiness_score=90.0,
                ),
                HealthFacility(
                    id="faskes-coblong-01",
                    name="Puskesmas Dago (Coblong)",
                    facility_type="puskesmas",
                    district="Coblong",
                    area_category="kota",
                    latitude=-6.8842,
                    longitude=107.6145,
                    services="Poli Umum, Poli Gigi, Imunisasi, Farmasi",
                    operating_hours="07:30 - 14:30",
                    base_readiness_score=84.0,
                ),
            ])
        db.commit()
    finally:
        db.close()

@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    seed_all()
    yield

app = FastAPI(
    title="SetaraSehat Core Microservice",
    description="Open Host Service untuk demokratisasi informasi medis, pemetaan kesiapan faskes, dan pelacakan gaya hidup sehat personal (K01).",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(identity_router)
app.include_router(curation_router)
app.include_router(wellbeing_router)

@app.get("/api/health", tags=["System"])
def health_check():
    return {"status": "ok", "service": "setarasehat-core", "class": "K01"}
