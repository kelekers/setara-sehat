# SetaraSehat — Core Microservice & Aplikasi Mobile

**Demokratisasi Informasi Medis Tepercaya, Pemetaan Kesiapan Fasilitas Kesehatan, dan Pelacakan Gaya Hidup Sehat Personal**

Proyek ini merupakan implementasi terpadu **SetaraSehat** untuk dua mata kuliah: **II3160 Teknologi Sistem Terintegrasi (TST)** (*core microservice* di perangkat *Set-Top Box* / STB ARM64 RAM 2 GB dengan pendekatan **Domain-Driven Design** & **Modular Monolith**) dan **II3140 Pengembangan Aplikasi Web & Mobile (PWAM)** (aplikasi mobile lintas platform berbasis **React Native Expo** yang terintegrasi dengan backend inti serta **2 layanan kelompok mitra lintas tema**).

---

## 1. Identitas Tim & Tautan Penting

| Informasi | Detail |
| :--- | :--- |
| **Nama Proyek** | SetaraSehat (Core Microservice & Mobile App) |
| **Tema** | Health & Wellbeing |
| **Kelas / Tunnel** | K01 (`k01-jinpachi`) |
| **Anggota Tim** | 18224087 — Abhinaya Rajendra Fargaz<br>18224123 — M. Rafif Azis Syahlevi |
| **Repositori GitHub** | `https://github.com/kelekers/setara-sehat` |
| **Base URL Publik** | `https://jinpachi.stei.fun` |
| **Dokumentasi OpenAPI (Swagger UI)** | `https://jinpachi.stei.fun/api/docs` |
| **Skema OpenAPI JSON** | `https://jinpachi.stei.fun/api/openapi.json` |
| **Mitra Integrasi 1 (Smart City)** | Kelompok Ayus & Daus — Kondisi Jalan & Risiko Banjir Menuju Faskes |
| **Mitra Integrasi 2 (Tourism)** | Kelompok Ozan & Fikri — Info Lingkungan, Cuaca & Kualitas Udara Lokal |

---

## 2. Arsitektur Sistem Keseluruhan

SetaraSehat memisahkan beban kerja secara tegas: **STB** hanya menjalankan *core microservice*, API Gateway Nginx (*rate limiting*), dan Cloudflare Tunnel agar tetap stabil dalam batas RAM 2 GB; sementara **aplikasi mobile React Native (Expo)** serta lapisan integrasi **Anti-Corruption Layer (ACL)** ke API kelompok mitra dijalankan **di luar STB**.

```text
  ┌─────────────────────────────────────────────────────────────────────┐
  │            Aplikasi Mobile SetaraSehat (React Native Expo)          │
  │   AuthStack + Bottom Tab (4 Layar) + Stack Detail + Offline Cache   │
  │        [ ApiService.js (JWT) ]       [ PartnerApiService.js (ACL) ] │
  └──────────────────┬─────────────────────────────┬──────────────┬─────┘
                     │ HTTPS                       │ HTTPS        │ HTTPS
                     ▼                             ▼              ▼
       [ Cloudflare Edge & Tunnel ]       ┌────────────────┐ ┌────────────────┐
      (k01-jinpachi / jinpachi.stei.fun)  │ API Mitra 1    │ │ API Mitra 2    │
                     │                    │ Smart City —   │ │ Tourism —      │
                     │                    │ Ayus & Daus    │ │ Ozan & Fikri   │
  ┌──────────────────┼─────────────────┐  └────────────────┘ └────────────────┘
  │ STB / ARM64 Linux (Docker Compose) │
  │                  ▼                 │
  │     ┌────────────────────────┐     │
  │     │   setarasehat-tunnel   │     │
  │     │ (cloudflare/cloudflared)│    │
  │     │   network_mode: host   │     │
  │     └───────────┬────────────┘     │
  │                 ▼ (localhost:80)   │
  │     ┌────────────────────────┐     │
  │     │  setarasehat-gateway   │     │
  │     │   (nginx:1.28-alpine)  │     │
  │     │  Rate Limit: 30 req/m  │     │
  │     └───────────┬────────────┘     │
  │                 ▼                  │
  │  ┌──────────────────────────────┐  │
  │  │ setarasehat-core (FastAPI)   │  │
  │  │ • identity (JWT & X-API-Key) │  │
  │  │ • curation (Artikel & Faskes)│  │
  │  │ • wellbeing (Profil & Log)   │  │
  │  │              │               │  │
  │  │    [ SQLite Persistent ]     │  │
  │  │    (./data/setarasehat.db)   │  │
  │  └──────────────────────────────┘  │
  └────────────────────────────────────┘
```

### Pemisahan Tanggung Jawab (DDD Bounded Context di Backend)
1. **Identitas & Akses (`app/modules/identity` — Generic):** Mengelola registrasi dan autentikasi pengguna berbasis **JWT** (`User`) serta otorisasi layanan mitra berbasis **`X-API-Key`** (`PartnerClient`).
2. **Kurasi Medis & Pemetaan Faskes (`app/modules/curation` — Core):** Mengelola artikel medis terverifikasi (`MedicalArticle`), direktori fasilitas kesehatan wilayah kota hingga pelosok Jawa Barat (`HealthFacility`), serta laporan warga (`FacilityConfirmation`) untuk menghitung **Skor Kesiapan (`ReadinessScore`)** secara dinamis.
3. **Pelacakan Gaya Hidup & Kesejahteraan (`app/modules/wellbeing` — Core):** Mengelola profil privat pengguna (`WellbeingProfile`) dan catatan harian (`DailyLog`) untuk menghitung **Indeks Kesejahteraan (`WellbeingIndex`)**, klasifikasi risiko, serta **Rekomendasi Preventif** yang merujuk ke artikel medis dan faskes terdekat.

---

## 3. Logika Domain Inti

### A. Skor Kesiapan Faskes (`ReadinessScore`) dengan *Time Decay*
Untuk mengatasi masalah *cold start* di wilayah pelosok, setiap fasilitas kesehatan memiliki `base_readiness_score` (bobot awal $w_0 = 1.0$) berdasarkan data operasional resmi. Ketika warga mengirimkan konfirmasi lapangan dalam 24 jam terakhir, skor diperbarui menggunakan peluruhan waktu eksponensial (*half-life* $6$ jam):

$$w_i = 2.0 \cdot \exp\left(-\ln(2) \cdot \frac{t_i}{6}\right)$$

$$\text{ReadinessScore} = \frac{S_{\text{base}} \cdot w_0 + \sum_{i=1}^{n} S_i \cdot w_i}{w_0 + \sum_{i=1}^{n} w_i}$$

dengan $t_i$ adalah usia laporan (dalam jam) dan $S_i$ adalah skor kondisi lapangan (`sepi = 95`, `sedang = 75`, `penuh = 45`, `tutup = 10`). Status kesiapan diklasifikasikan menjadi:
- **Siap Melayani:** $\ge 75.0$
- **Terbatas / Antre:** $45.0 - 74.9$
- **Tutup / Penuh:** $< 45.0$

### B. Indeks Kesejahteraan Harian (`WellbeingIndex`)
Dihitung pada rentang $0 - 100$ dari pemenuhan target harian: aktivitas fisik ($35\%$), asupan air minum ($35\%$), dan durasi tidur ($30\%$).
- **Kalibrasi Lingkungan:** Jika suhu lokal $\ge 28^\circ\text{C}$, target hidrasi otomatis ditambah $+0.4\text{ L}$. Jika $\text{AQI} > 100$, sistem menyarankan olahraga dalam ruang.
- **Deteksi Risiko & Tren 3 Hari:** Keluhan gejala mengurangi skor sebesar $15$ poin. Jika terdeteksi tren penurunan selama 3 hari berturut-turut, skor dikurangi $10$ poin dan pengguna diarahkan ke artikel medis terkait serta faskes terdekat yang siap melayani.
- **Klasifikasi (`HealthRiskLevel`):** `Optimal` ($\ge 75$ tanpa tren turun), `Perlu Perhatian` ($50 - 74.9$), dan `Risiko Tinggi` ($< 50$).

---

## 4. Aplikasi Mobile PWAM (`./mobile`)

Aplikasi mobile dibangun dengan **React Native (Expo SDK 58)** menggunakan gaya antarmuka **Material Design 3 Light Theme** bernuansa kesehatan (Teal `#006D77` & Biru Medis `#1D6FA5`).

### Alur Navigasi & Layar Utama
- **`AuthStack`:** `LoginScreen` (termasuk tombol pintas isi akun demo) & `RegisterScreen` dengan penyimpanan token JWT di `AsyncStorage` (`AuthContext`).
- **`MainTabs` (Bottom Tab Navigator — 4 Layar Utama):**
  1. **Beranda (`WellbeingScreen`):** Skor `WellbeingIndex`, badge warna `HealthRiskLevel`, kartu info cuaca & AQI lokal dari mitra Tourism (Ozan & Fikri), daftar `PreventiveRecommendation`, riwayat log harian, serta tombol cepat menuju `LogFormScreen`.
  2. **Faskes (`FacilitiesScreen`):** Pencarian berdasarkan kecamatan & filter tipe (`puskesmas`, `rsud`, `klinik`, `apotek`), skor `ReadinessScore`, badge status kesiapan, serta dukungan *offline cache*.
  3. **Artikel (`ArticlesScreen`):** Pencarian artikel medis terkurasi (`GET /api/articles?topic=...`) lengkap dengan sumber rujukan resmi (WHO / MedlinePlus), skor kredibilitas, dan *offline cache*.
  4. **Profil (`ProfileScreen`):** Identitas akun, tombol logout, serta form penyuntingan `WellbeingProfile` & target harian dengan validasi input.
- **`MainStack` (Layar Lanjutan):**
  - **`LogFormScreen`:** Form pencatatan `DailyLog` dengan validasi rentang nilai sebelum submit dan tampilan hasil evaluasi instan.
  - **`FacilityDetailScreen`:** Detail faskes, kartu status rute banjir/macet dari mitra Smart City (Ayus & Daus), serta form pengiriman `FacilityConfirmation` (`POST /api/facilities/{id}/confirmations`).

### Ketahanan Gangguan & Kondisi UI
- **Anti-Corruption Layer (`PartnerApiService.js`):** Seluruh pemanggilan API mitra dibatasi timeout `3.5 detik` dan dilengkapi *fallback* aman beserta pesan ramah agar aplikasi **tidak pernah crash** meskipun layanan mitra sedang offline.
- **Penanganan Kondisi UI (`StateViews.js`):** Setiap layar API memiliki state **Loading**, **Error + Coba Lagi**, **Empty State**, dan banner notifikasi **Offline Cache / Fallback**.

---

## 5. Spesifikasi Teknis & Batasan Resource STB

| Komponen | Image / Teknologi | `mem_limit` | `cpus` | Konfigurasi / Restart |
| :--- | :--- | :---: | :---: | :--- |
| `core-service` | `python:3.12-slim` (FastAPI, SQLAlchemy, SQLite) | `256m` | `0.50` | Internal `:8000`, `unless-stopped` |
| `gateway` | `nginx:1.28-alpine` (Reverse Proxy + Rate Limit) | `64m` | `0.25` | Port `80:80`, `unless-stopped` |
| `tunnel` | `cloudflare/cloudflared:latest` | `64m` | `0.25` | `network_mode: host`, `unless-stopped` |
| **Total Batas Maksimal** | **3 Kontainer Aktif** | **`384m`** | **`1.00`** | — |

**Kebijakan Rate Limiting (Nginx Gateway):**
- Zona: `30` permintaan per menit per IP (`rate=30r/m`) dengan toleransi *burst* `15` permintaan (`nodelay`).
- Permintaan yang melebihi batas akan ditolak dengan HTTP Status **`429 Too Many Requests`**.

---

## 6. Autentikasi & Panduan Akses Kelompok Mitra

SetaraSehat menerapkan pemisahan privasi yang ketat:
- **Publik (dengan Rate Limit):** Endpoint pengecekan kesehatan sistem, katalog artikel medis, dan daftar faskes.
- **Mitra / Kelompok Lain (`X-API-Key`):** Endpoint detail kesiapan faskes (`/api/facilities/{id}/readiness`) dan verifikasi akses mitra (`/api/auth/partner-check`) menggunakan header `X-API-Key`.
- **Privat Pengguna (`Authorization: Bearer <JWT>`):** Seluruh data profil kesehatan, log gaya hidup harian, dan pengiriman konfirmasi faskes hanya dapat diakses oleh pemilik akun.

### Kredensial Uji Coba (Demo & Evaluasi)
- **Akun Pengguna Demo (JWT):**
  - Email: `demo@setarasehat.id`
  - Password: `SetaraSehat2026!`
- **API Key Mitra Demo (Untuk Pengujian Awal):**
  - Header: `X-API-Key: setarasehat-k01-partner-key-2026`

### Cara Kelompok Lain Meminta API Key Khusus (Tugas 3)
1. Hubungi kontak tim SetaraSehat (Abhinaya / Rafif — K01) dengan menyebutkan **Nama Kelompok**, **Tema**, dan **Endpoint yang dibutuhkan**.
2. Tim SetaraSehat akan mendaftarkan entri `PartnerClient` baru dan mengirimkan `X-API-Key` khusus melalui jalur privat.
3. Gunakan header `X-API-Key: <api_key_kelompok>` pada setiap permintaan *server-to-server*.

---

## 7. Daftar Endpoint API

Dokumentasi interaktif lengkap beserta skema *request/response* tersedia di **`https://jinpachi.stei.fun/api/docs`**.

| Method | Endpoint | Autentikasi | Deskripsi |
| :---: | :--- | :---: | :--- |
| `GET` | `/api/health` | Publik | Cek status kesehatan layanan dan identitas kelas |
| `POST` | `/api/auth/register` | Publik | Registrasi akun pengguna baru (mengembalikan JWT) |
| `POST` | `/api/auth/login` | Publik | Login pengguna (mengembalikan JWT) |
| `GET` | `/api/auth/me` | JWT | Mendapatkan profil akun yang sedang login |
| `GET` | `/api/auth/partner-check` | `X-API-Key` | Validasi keaktifan API Key kelompok mitra |
| `GET` | `/api/articles` | Publik | Daftar & pencarian artikel medis (`?topic=demam`) |
| `GET` | `/api/facilities` | Publik | Daftar faskes + skor kesiapan (`?bbox=...&type=...&district=...`) |
| `GET` | `/api/facilities/{id}/readiness` | `X-API-Key` | Detail skor kesiapan faskes & jumlah konfirmasi 24 jam terakhir |
| `POST` | `/api/facilities/{id}/confirmations` | JWT | Mengirim konfirmasi lapangan warga (memperbarui `ReadinessScore`) |
| `GET` | `/api/wellbeing/profile` | JWT | Membaca profil kesehatan & target harian milik pengguna |
| `PUT` | `/api/wellbeing/profile` | JWT | Memperbarui profil kesehatan & target harian pengguna |
| `GET` | `/api/wellbeing/logs` | JWT | Riwayat log gaya hidup harian milik pengguna |
| `POST` | `/api/wellbeing/logs` | JWT | Mencatat log harian & menerima evaluasi `WellbeingIndex` + rekomendasi |

---

## 8. Contoh Request & Response (`curl`)

### 1. Cek Kesehatan Layanan
```bash
curl -s https://jinpachi.stei.fun/api/health
```
```json
{
  "status": "ok",
  "service": "setarasehat-core",
  "class": "K01"
}
```

### 2. Mengambil Daftar Faskes di Wilayah Pelosok (Pangalengan)
```bash
curl -s "https://jinpachi.stei.fun/api/facilities?district=Pangalengan"
```
```json
[
  {
    "id": "faskes-pangalengan-01",
    "name": "Puskesmas Pangalengan",
    "facility_type": "puskesmas",
    "district": "Pangalengan",
    "area_category": "pelosok",
    "latitude": -7.1765,
    "longitude": 107.5682,
    "services": ["UGD 24 Jam", "Poli Umum", "KIA", "Farmasi"],
    "operating_hours": "07:30 - 14:00 (UGD 24 Jam)",
    "readiness_score": 82.0,
    "readiness_status": "Siap Melayani"
  }
]
```

### 3. Cek Detail Kesiapan Faskes (Akses Mitra via `X-API-Key`)
```bash
curl -s -H "X-API-Key: setarasehat-k01-partner-key-2026" \
  https://jinpachi.stei.fun/api/facilities/faskes-pangalengan-01/readiness
```
```json
{
  "facility_id": "faskes-pangalengan-01",
  "facility_name": "Puskesmas Pangalengan",
  "readiness_score": 82.0,
  "readiness_status": "Siap Melayani",
  "confirmation_count_24h": 0,
  "last_confirmed_at": null
}
```

### 4. Login (JWT) & Mencatat Log Harian dengan Kalibrasi Cuaca
```bash
# Login untuk mendapatkan JWT
TOKEN=$(curl -s -X POST https://jinpachi.stei.fun/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@setarasehat.id","password":"SetaraSehat2026!"}' \
  | sed -n 's/.*"access_token":"\([^"]*\)".*/\1/p')

# Kirim DailyLog (suhu 30.5 C + gejala demam)
curl -s -X POST https://jinpachi.stei.fun/api/wellbeing/logs \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "activity_min": 15,
    "water_liters": 1.5,
    "sleep_hours": 6.0,
    "symptom": "demam",
    "local_temp_c": 30.5,
    "local_aqi": 65
  }'
```
```json
{
  "wellbeing_index": 46.7,
  "health_risk_level": "Risiko Tinggi",
  "calibrated_water_target": 2.6,
  "declining_3_day_trend": false,
  "recommendations": [
    "Suhu lokal 30.5°C cukup tinggi; target hidrasi disesuaikan menjadi 2.6 L.",
    "Tambahkan asupan air minum sekitar 1.1 L lagi.",
    "Durasi tidur di bawah target personal; prioritaskan istirahat malam ini.",
    "Pertimbangkan pemeriksaan ke Puskesmas Pangalengan (Siap Melayani - Skor 82.0)."
  ],
  "suggested_article_title": "Penanganan Awal Demam dan Nyeri Otot di Rumah",
  "suggested_facility_name": "Puskesmas Pangalengan (Siap Melayani - Skor 82.0)"
}
```

---

## 9. Struktur Repositori

```text
setara-sehat/
├── core-service/
│   ├── Dockerfile
│   ├── requirements.txt
│   └── app/
│       ├── main.py                  # Entrypoint FastAPI + seed data awal Jawa Barat
│       ├── config.py                # Pembacaan variabel lingkungan (.env)
│       ├── database.py              # Konfigurasi SQLAlchemy & SQLite
│       └── modules/
│           ├── identity/            # Bounded Context: Identitas & Akses (JWT, API Key)
│           ├── curation/            # Bounded Context: Artikel Medis, Faskes & Time Decay
│           └── wellbeing/           # Bounded Context: Profil, DailyLog & WellbeingIndex
├── gateway/
│   └── nginx.conf                   # Reverse proxy & rate limiting (30r/m)
├── mobile/                          # Aplikasi Mobile PWAM (React Native Expo - di luar STB)
│   ├── App.js / index.js            # Entrypoint aplikasi mobile
│   ├── app.json / eas.json          # Branding SetaraSehat & konfigurasi EAS Build APK
│   ├── __tests__/                   # Unit test Jest (validation & ApiService/PartnerApiService)
│   └── src/
│       ├── config/api.js            # Konfigurasi terpusat BASE_URL & API mitra
│       ├── context/AuthContext.js   # Manajemen sesi JWT + AsyncStorage
│       ├── navigation/              # AuthStack + MainStack + MainTabs (4 tab)
│       ├── services/                # ApiService.js & PartnerApiService.js (ACL)
│       ├── screens/                 # auth/, wellbeing/, facilities/, articles/
│       ├── components/              # StateViews.js (Loading, Error, Empty, Badge)
│       ├── theme/colors.js          # Material Design 3 Light Health Palette
│       └── utils/validation.js      # Validasi form murni
├── docker-compose.yml               # Orkestrasi core-service, gateway, dan tunnel
├── .env.example                     # Template variabel lingkungan (tanpa rahasia)
├── .gitignore                       # Memblokir .env, data/, dan cache
└── README.md
```

---

## 10. Cara Menjalankan & Deployment

### A. Backend Core Microservice (STB / VM ARM64)
Prasyarat: Linux ARM64 (Armbian / Debian 12) dengan **Docker Engine** dan **Docker Compose v2**.

```bash
# 1. Clone repositori
git clone https://github.com/kelekers/setara-sehat.git
cd setara-sehat

# 2. Siapkan .env dari template (jangan pernah commit .env ke GitHub)
cp .env.example .env
nano .env   # Isi JWT_SECRET dan TUNNEL_TOKEN

# 3. Jalankan seluruh layanan termasuk Cloudflare Tunnel
docker compose --profile tunnel up -d --build
```
*(Untuk pengujian lokal tanpa tunnel pada port `80`, jalankan cukup dengan `docker compose up -d --build`).*

### B. Aplikasi Mobile & Pengujian Jest (PWAM)
Prasyarat: **Node.js 18+** dan aplikasi **Expo Go** (atau Android Emulator).

```bash
cd mobile
npm install --legacy-peer-deps

# Jalankan unit test Jest (11/11 test pass)
npm test -- --verbose

# Jalankan Metro Bundler Expo
npx expo start

# Build APK Release via EAS Build
npx eas build -p android --profile preview
```

---

## 11. Verifikasi Operasional & Monitoring Resource STB

Untuk memastikan layanan berjalan stabil dalam batas RAM 2 GB perangkat STB:

```bash
# Status kontainer
docker ps

# Penggunaan memori & CPU per kontainer serta total RAM sistem
docker stats --no-stream && free -h

# Verifikasi akses lokal dan publik
curl -s http://localhost/api/health
curl -s https://jinpachi.stei.fun/api/health

# Verifikasi rate limiting (request ke-17 dst harus mengembalikan HTTP 429)
for i in $(seq 1 20); do
  printf "Req %2d: %s\n" "$i" "$(curl -s -o /dev/null -w '%{http_code}' http://localhost/api/health)"
done
```
