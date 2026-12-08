SetaraSehat Integration Service
==============================

Layanan integrasi terpisah (di luar STB Tugas 2) untuk mengagregasi data wisata
dan cerita budaya dari JejakNusantara dengan kesiapan fasilitas kesehatan dari
SetaraSehat Core Service, siap di-deploy ke Railway.

1. Menjalankan Secara Lokal
--------------------------
1) Masuk ke direktori layanan integrasi:
   cd integration-service

2) Buat dan aktifkan virtual environment, lalu pasang dependensi:
   python -m venv .venv
   pip install -r requirements.txt

3) Salin file konfigurasi contoh (jangan commit file .env):
   cp .env.example .env

4) Jalankan server Uvicorn:
   uvicorn app.main:app --reload --port 8000

5) Dokumentasi interaktif Swagger/OpenAPI tersedia di:
   http://localhost:8000/docs

2. Environment Variables
------------------------
- SETARASEHAT_BASE_URL      : Base URL API SetaraSehat (default: https://jinpachi.stei.fun)
- JEJAK_NUSANTARA_BASE_URL  : Base URL API JejakNusantara (default: https://ozanfikrilagi.stei.fun)
- UPSTREAM_TIMEOUT_SECONDS  : Batas waktu request ke upstream dalam detik (default: 5)
- CACHE_TTL_SECONDS         : Masa berlaku cache in-memory dalam detik (default: 300)
- PORT                      : Port dinamis Railway saat berjalan di container (default: 8000)

3. Daftar Endpoint
------------------
- GET /health
  Status layanan integrasi. Tambahkan ?check_upstream=true untuk memeriksa
  /api/health pada JejakNusantara dan SetaraSehat secara bersamaan.

- GET /api/v1/wisata/destinations?q=&region=&category=
  Daftar destinasi wisata dari JejakNusantara. Query q, region, dan category
  bersifat opsional dengan batas maksimal 100 karakter.

- GET /api/v1/wisata/destinations/{destination_id}
  Detail destinasi wisata beserta cerita budaya terkait dan daftar faskes
  SetaraSehat terdekat yang dihitung menggunakan jarak Haversine (km).

- GET /api/v1/wisata/stories/{story_id}
  Detail cerita budaya dari JejakNusantara beserta daftar destinasi terkait.

- Placeholder Kelompok Lululala (app/modules/lululala/router.py)
  Slot terpisah untuk integrasi Kelompok Lululala (dikerjakan Rafif).

4. Catatan Integrasi & Ketahanan (Resilience)
---------------------------------------------
- Stale Cache & Graceful Degradation: Jika upstream mengembalikan 429, 5xx,
  timeout, atau error jaringan, service mencoba menyajikan stale cache (200
  dengan meta.cached=true dan meta.degraded=true). Jika cache kosong, service
  mengembalikan HTTP 503 terstruktur (serta meneruskan header Retry-After bila
  upstream mengembalikan 429).
- Pada detail destinasi, apabila API SetaraSehat STB sedang bermasalah dan
  tidak ada stale cache faskes, detail destinasi JejakNusantara tetap
  dikembalikan 200 dengan nearby_facilities: [] dan meta.degraded=true.
- Koordinat destinasi demo pada JejakNusantara dipakai untuk uji integrasi;
  pengguna tetap diimbau memastikan lokasi faskes terverifikasi sebelum berkunjung.
