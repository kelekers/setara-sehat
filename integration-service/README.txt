SetaraSehat Integration Service
==============================

Layanan integrasi eksternal (di luar STB Tugas 2, di-deploy terpisah di Railway)
untuk menghubungkan aplikasi SetaraSehat dengan dua mitra K01:
1. Kelompok JejakNusantara (OzanFikriLagi) — Wisata & Cerita Budaya.
2. Kelompok Lululala (Smart City & Mobility) — Kondisi Jalan & Risiko Rute Bandung.

1. Arsitektur Layanan Integrasi (Di Luar STB)
---------------------------------------------
- Berjalan terpisah sebagai FastAPI + httpx + Docker container di Railway agar
  tidak menambah beban RAM/CPU pada STB Tugas 2 (`core-service` + `gateway`).
- Pola Anti-Corruption Layer (ACL): mengisolasi perbedaan kontrak koordinat dan
  skema respons antar layanan (JejakNusantara, Lululala, dan SetaraSehat Core)
  sehingga aplikasi mobile menerima JSON yang seragam dan aman.
- Menggunakan in-memory TTL cache + stale cache fallback serta menghitung jarak
  Haversine secara lokal untuk meminimalkan jumlah panggilan ke upstream.

2. Menjalankan Secara Lokal
--------------------------
1) Masuk ke direktori layanan integrasi:
   cd integration-service

2) Buat dan aktifkan virtual environment, lalu pasang dependensi:
   python -m venv .venv
   pip install -r requirements.txt

3) Salin file konfigurasi contoh dan isi nilai rahasia di `.env` lokal
   (JANGAN pernah commit file `.env` atau menaruh API key ke repositori):
   cp .env.example .env

4) Jalankan server Uvicorn:
   uvicorn app.main:app --reload --port 8000

5) Dokumentasi interaktif Swagger/OpenAPI tersedia di:
   http://localhost:8000/docs

3. Environment Variables
------------------------
- SETARASEHAT_BASE_URL      : Base URL API SetaraSehat Core
                              (default: https://jinpachi.stei.fun)
- JEJAK_NUSANTARA_BASE_URL  : Base URL API JejakNusantara
                              (default: https://ozanfikrilagi.stei.fun)
- LULULALA_BASE_URL         : Base URL API Kelompok Lululala
                              (default: https://lululala.stei.fun/api)
- LULULALA_API_KEY          : API key mitra dari Kelompok Lululala untuk header
                              X-API-Key (dibaca dari env, kosong di .env.example)
- UPSTREAM_TIMEOUT_SECONDS  : Batas waktu request ke upstream dalam detik
                              (default: 7, sesuai rekomendasi Lululala 6-10s dan
                              di bawah batas 10s aplikasi mobile)
- CACHE_TTL_SECONDS         : Masa berlaku cache in-memory dalam detik
                              (default: 300; ringkasan & hazard Bandung 180s)
- PORT                      : Port dinamis Railway saat berjalan di container
                              (default: 8000)

4. Daftar Endpoint
------------------
[System]
- GET /health
  Status layanan integrasi. Tambahkan ?check_upstream=true untuk memeriksa
  kesehatan ketiga upstream sekaligus: setara_sehat, jejak_nusantara, dan lululala.

[Modul Wisata & Kesehatan — JejakNusantara]
- GET /api/v1/wisata/destinations?q=&region=&category=
  Daftar destinasi wisata dari JejakNusantara. Query q, region, dan category
  bersifat opsional dengan validasi Pydantic max_length=100.

- GET /api/v1/wisata/destinations/{destination_id}
  Detail destinasi wisata beserta cerita budaya terkait dan daftar faskes
  SetaraSehat terdekat yang diurutkan menurut jarak Haversine (km).

- GET /api/v1/wisata/stories/{story_id}
  Detail cerita budaya dari JejakNusantara beserta daftar destinasi terkait.

[Modul Mobilitas & Risiko Jalan — Lululala]
- GET /api/v1/mobility/facility-route-risk/{facility_id}?origin_lat=&origin_lon=
  Menghitung jarak Haversine dari titik asal (default ITB Ganesha -6.8915,
  107.6107) ke faskes SetaraSehat, lalu memanggil GET /route-risk Lululala
  (format query lat,lon) dengan header X-API-Key.

- GET /api/v1/mobility/bandung-summary
  Mengambil ringkasan kondisi jalan Kota Bandung (GET /summary) dan daftar
  titik rawan aktif/mereda (GET /hazards?bbox=107.55,-6.97,107.70,-6.85)
  dengan cache TTL 3 menit. Kondisi hazards: [] (total: 0) adalah normal (aman).

5. Penanganan Gangguan (Resilience, Cache, & Rate Limit 429/503)
----------------------------------------------------------------
- Timeout & Cache TTL: Request upstream dibatasi UPSTREAM_TIMEOUT_SECONDS (7s).
  Hasil sukses di-cache di memori (300s default, 180s untuk summary/hazards).
- Stale Cache Fallback: Bila upstream mengembalikan 401, 429, 503, 5xx, timeout,
  atau error jaringan, service mencoba menyajikan stale cache (HTTP 200 dengan
  meta.cached=true dan meta.degraded=true).
- Respons Saat Cache Kosong:
  * JejakNusantara utama mengembalikan HTTP 503 terstruktur (dan meneruskan
    header Retry-After bila upstream membalas 429).
  * Faskes di detail destinasi terdegradasi aman: mengembalikan 200 dengan
    nearby_facilities: [] dan meta.degraded=true.
  * Modul Lululala (route-risk & bandung-summary) terdegradasi aman saat
    LULULALA_API_KEY belum diisi atau upstream 401/429/503/5xx/timeout:
    mengembalikan HTTP 200 dengan degraded=true dan pesan ramah agar layar
    konfirmasi kesiapan faskes SetaraSehat tidak pernah crash.

6. Kesepakatan Integrasi dengan Kelompok Mitra (K01)
----------------------------------------------------
+--------------------+-------------------------------+------------------------------------------+-----------------------------------------------+
| Mitra / Kelompok   | PIC / Kontak                  | Endpoint & Autentikasi                   | Kontrak Data & Catatan Teknis                 |
+--------------------+-------------------------------+------------------------------------------+-----------------------------------------------+
| JejakNusantara     | Kelompok OzanFikriLagi        | GET /api/health                          | Query q/region/category maks 100 karakter;    |
| (ozanfikrilagi.    |                               | GET /api/destinations                    | hasil [] tetap 200. Koordinat destinasi demo  |
| stei.fun)          |                               | GET /api/destinations/{id}               | dipakai untuk uji jarak Haversine ke faskes   |
|                    |                               | GET /api/cultural-stories/{id}           | (cantumkan notice verifikasi lokasi).         |
|                    |                               | (Publik, tanpa API key)                  |                                               |
+--------------------+-------------------------------+------------------------------------------+-----------------------------------------------+
| Lululala           | Ayus (18224073) &             | GET /api/health (tanpa key)              | Konvensi koordinat berbeda antar endpoint:    |
| (lululala.stei.    | Daus (18224095)               | GET /api/summary (X-API-Key opsional)    | - /route-risk: from=lat,lon&to=lat,lon        |
| fun/api)           |                               | GET /api/hazards (X-API-Key opsional)    | - /hazards: bbox=min_lon,min_lat,max_lon,     |
|                    |                               | GET /api/route-risk (X-API-Key wajib)    |   max_lat (Bandung: 107.55,-6.97,107.70,-6.85)|
|                    |                               |                                          | Rekomendasi timeout 6-10s; rate limit Nginx   |
|                    |                               |                                          | dapat membalas 503; hazards [] berarti aman.  |
+--------------------+-------------------------------+------------------------------------------+-----------------------------------------------+
