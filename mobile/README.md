# SetaraSehat — Aplikasi Mobile (PWAM)

**Demokratisasi Informasi Medis Tepercaya, Pemetaan Kesiapan Fasilitas Kesehatan, dan Pelacakan Gaya Hidup Sehat Personal**

Proyek ini merupakan implementasi aplikasi mobile lintas platform **SetaraSehat** berbasis **React Native (Expo)** untuk mata kuliah **II3140 Pengembangan Aplikasi Web & Mobile (PWAM)** (Kelas **K01**). Aplikasi ini mengonsumsi *core microservice* **SetaraSehat** (II3160 TST) serta terintegrasi dengan layanan dari **2 kelompok mitra lintas tema** (*Smart City* dan *Tourism*) melalui pola **Anti-Corruption Layer (ACL)** yang tahan gangguan.

---

## 1. Identitas Tim & Tautan Penting

| Informasi | Detail |
| :--- | :--- |
| **Nama Aplikasi** | SetaraSehat Mobile (`slug: setarasehat`) |
| **Tema** | Health & Wellbeing |
| **Kelas / Kelompok** | K01 (`k01-jinpachi`) |
| **Anggota Tim** | 18224087 — Abhinaya Rajendra Fargaz<br>18224123 — M. Rafif Azis Syahlevi |
| **Repositori GitHub** | `https://github.com/kelekers/setara-sehat` (direktori `./mobile`) |
| **Base URL Backend Publik** | `https://jinpachi.stei.fun` |
| **Dokumentasi API Backend** | `https://jinpachi.stei.fun/api/docs` |
| **Mitra Integrasi 1** | Smart City — Kelompok Ayus & Daus (Kondisi Jalan & Banjir) |
| **Mitra Integrasi 2** | Tourism — Kelompok Ozan & Fikri (Info Lingkungan & Cuaca Lokal) |

---

## 2. Arsitektur Aplikasi & Tech Stack

Aplikasi mobile **SetaraSehat** dirancang secara modular di luar perangkat STB dengan pemisahan tegas antara lapisan antarmuka (UI), manajemen state & validasi, serta lapisan komunikasi jaringan (`ApiService` dan `PartnerApiService`). Untuk mendukung pengguna di wilayah pelosok dengan konektivitas tidak stabil, aplikasi dilengkapi penyimpanan *offline cache* lokal menggunakan `AsyncStorage`.

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                  Aplikasi Mobile SetaraSehat (React Native Expo)        │
│                                                                         │
│  ┌─────────────────────────┐          ┌──────────────────────────────┐  │
│  │   Presentation Layer    │          │   State & Validation Layer   │  │
│  │  • React Navigation     │◄────────►│  • AuthContext (JWT Session) │  │
│  │    (Stack + Bottom Tab) │          │  • AsyncStorage (Token +     │  │
│  │  • Material Design 3 UI │          │    Offline Cache Pelosok)    │  │
│  │  • Loading/Error/Empty  │          │  • Form Validation           │  │
│  └────────────┬────────────┘          └──────────────────────────────┘  │
│               │                                                         │
│               ▼                                                         │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                       Service & ACL Layer                         │  │
│  │   ┌───────────────────────────┐   ┌───────────────────────────┐   │  │
│  │   │       ApiService.js       │   │   PartnerApiService.js    │   │  │
│  │   │  Fetch + Bearer JWT +     │   │  ACL + Timeout (3.5s) +   │   │  │
│  │   │  Timeout + Cache Fallback │   │  Safe Fallback & Banner   │   │  │
│  │   └─────────────┬─────────────┘   └──────┬─────────────┬──────┘   │  │
│  └─────────────────┼────────────────────────┼─────────────┼──────────┘  │
└────────────────────┼────────────────────────┼─────────────┼─────────────┘
                     │ HTTPS                  │ HTTPS       │ HTTPS
                     ▼                        ▼             ▼
      ┌──────────────────────────┐  ┌──────────────────┐  ┌──────────────────┐
      │ Core Microservice (STB)  │  │ API Mitra 1      │  │ API Mitra 2      │
      │ SetaraSehat — Abhin &    │  │ Smart City —     │  │ Tourism —        │
      │ Rafif (FastAPI + Docker) │  │ Ayus & Daus      │  │ Ozan & Fikri     │
      │ https://jinpachi.stei.fun│  │ Rute Banjir/Macet│  │ Cuaca & AQI Lokal│
      └──────────────────────────┘  └──────────────────┘  └──────────────────┘
```

### Rincian Tech Stack
| Lapisan | Teknologi / Library | Peran |
| :--- | :--- | :--- |
| **Framework Mobile** | React Native `0.88` + Expo SDK `58` | Pengembangan aplikasi lintas platform Android/iOS |
| **Navigasi** | `@react-navigation/native`, `native-stack`, `bottom-tabs` | Alur `AuthStack`, `MainTabs` (4 tab), dan layar detail |
| **State & Penyimpanan** | React Context API (`AuthContext`) + `AsyncStorage` | Persistensi token JWT dan *offline cache* artikel/faskes |
| **UI & Ikon** | Material Design 3 Light Palette + `@expo/vector-icons` | Desain bersih bertema kesehatan (Teal `#006D77` & Biru `#1D6FA5`) |
| **HTTP & ACL** | `fetch` API + `AbortController` | Timeout request, injeksi header JWT, dan isolasi API mitra |
| **Pengujian (Testing)** | Jest + `babel-jest` | Unit testing fungsi validasi form, `ApiService`, dan fallback mitra |
| **Release Build** | EAS Build (`eas.json`) | Pembuatan berkas instalasi `Aplikasi_Release.apk` |

---

## 3. Alur Navigasi & Daftar Layar

Aplikasi memisahkan pengguna yang belum login (`AuthStack`) dan pengguna yang sudah terautentikasi (`MainStack` berisi `MainTabs` + layar stack lanjutan).

```text
[ App Launch (RootNavigator) ]
              │
              ▼
   { JWT Valid di AsyncStorage? }
       ├── Tidak ──► [ AuthStack ]
       │               ├── LoginScreen ◄──► RegisterScreen
       │               └── (Login / Register Sukses → Simpan JWT) ──┐
       │                                                            ▼
       └── Ya ──────────────────────────────────────────────► [ MainStack ]
                                                                    │
                              ┌─────────────────────────────────────┴──────────────────────────┐
                              ▼                                                                ▼
              [ MainTabs (Bottom Tab Navigator) ]                                     [ Stack Screens ]
              ├── Tab 1: Beranda (WellbeingScreen) ────── "Catat Log Harian" ───────► LogFormScreen
              ├── Tab 2: Faskes  (FacilitiesScreen) ───── "Pilih Faskes" ───────────► FacilityDetailScreen
              ├── Tab 3: Artikel (ArticlesScreen)
              └── Tab 4: Profil  (ProfileScreen) ──────── "Logout (Hapus JWT)" ─────► LoginScreen
```

### Deskripsi Fitur per Layar
1. **Login & Register (`LoginScreen`, `RegisterScreen`):** Autentikasi pengguna dengan validasi format email, panjang kata sandi, dan tombol pintas pengisian akun demo. Token JWT disimpan otomatis di `AsyncStorage`.
2. **Beranda / Kesejahteraan (`WellbeingScreen`):** Menampilkan skor `WellbeingIndex` (0–100), badge status warna `HealthRiskLevel` (`Optimal`, `Perlu Perhatian`, `Risiko Tinggi`), kartu info cuaca & kualitas udara lokal dari mitra, daftar `PreventiveRecommendation`, riwayat log harian, serta tombol menuju pencatatan log baru.
3. **Log Harian (`LogFormScreen`):** Form pencatatan `DailyLog` (aktivitas fisik, asupan air, durasi tidur, keluhan gejala, suhu lokal, AQI) dengan validasi rentang nilai sebelum submit dan tampilan hasil evaluasi instan.
4. **Profil Kesehatan (`ProfileScreen`):** Menampilkan identitas akun, tombol logout, serta form penyuntingan `WellbeingProfile` (kelompok usia, tinggi/berat badan, riwayat kesehatan, kecamatan, dan target harian) lengkap dengan validasi input.
5. **Faskes & Kesiapan (`FacilitiesScreen`, `FacilityDetailScreen`):** Daftar fasilitas kesehatan dengan filter kecamatan dan tipe (`puskesmas`, `rsud`, `klinik`, `apotek`), skor `ReadinessScore` beserta badge status (`Siap Melayani`, `Terbatas / Antre`, `Tutup / Penuh`), kartu kondisi jalur menuju faskes dari mitra *Smart City*, serta form pengiriman `FacilityConfirmation` warga.
6. **Artikel Medis (`ArticlesScreen`):** Pencarian artikel medis terkurasi berdasarkan topik/kata kunci lengkap dengan sumber rujukan resmi (WHO / MedlinePlus), persentase skor kredibilitas, dan dukungan *offline cache*.

---

## 4. Integrasi API & Ketahanan Gangguan

### A. Endpoint Core Microservice yang Dikonsumsi (`ApiService.js`)

| Method | Endpoint | Autentikasi | Layar Pengguna |
| :---: | :--- | :---: | :--- |
| `POST` | `/api/auth/login` & `/api/auth/register` | Publik | `LoginScreen`, `RegisterScreen` |
| `GET` | `/api/auth/me` | Bearer JWT | `AuthContext` (verifikasi sesi) |
| `GET` | `/api/wellbeing/profile` | Bearer JWT | `WellbeingScreen`, `ProfileScreen` |
| `PUT` | `/api/wellbeing/profile` | Bearer JWT | `ProfileScreen` |
| `GET` | `/api/wellbeing/logs` | Bearer JWT | `WellbeingScreen` |
| `POST` | `/api/wellbeing/logs` | Bearer JWT | `LogFormScreen` |
| `GET` | `/api/facilities?district=...&type=...` | Publik (+ Cache) | `FacilitiesScreen` |
| `POST` | `/api/facilities/{id}/confirmations` | Bearer JWT | `FacilityDetailScreen` |
| `GET` | `/api/articles?topic=...` | Publik (+ Cache) | `ArticlesScreen` |

### B. Integrasi 2 Layanan Kelompok Mitra (`PartnerApiService.js`)

| Mitra | Kelompok | Data yang Dikonsumsi | Mekanisme Tahan Gangguan (ACL) |
| :--- | :--- | :--- | :--- |
| **Smart City** | Ayus & Daus | Status risiko banjir, kemacetan, dan estimasi keterlambatan rute menuju faskes pada `FacilityDetailScreen` | Timeout `3.5 detik`, tidak pernah melempar *uncaught error*, otomatis beralih ke estimasi jalur sementara disertai banner informasi ramah |
| **Tourism / Lingkungan** | Ozan & Fikri | Suhu lokal, kualitas udara (AQI), dan saran aktivitas luar ruang pada `WellbeingScreen` serta praisi suhu di `LogFormScreen` | Timeout `3.5 detik`, validasi skema respons, fallback ke data kalibrasi lokal jika layanan mitra sedang offline |

### C. Penanganan Kondisi Antarmuka (`StateViews.js`)
Seluruh layar yang memuat data dari API menerapkan 4 kondisi antarmuka standar:
- **Loading State:** `LoadingView` (`ActivityIndicator` + pesan kontekstual) dan *pull-to-refresh*.
- **Error State:** `ErrorView` dengan pesan kesalahan yang jelas dan tombol **Coba Lagi**.
- **Empty State:** `EmptyView` dengan ikon, penjelasan, dan tombol aksi lanjutan (misalnya *Reset Filter* atau *Buat Log Pertama*).
- **Offline / Fallback Notice:** Banner peringatan non-intrusif saat menampilkan data dari *cache* perangkat atau fallback layanan mitra.

---

## 5. Kredensial Uji Coba & Konfigurasi Base URL

### Akun Demo
- **Email:** `demo@setarasehat.id`
- **Password:** `SetaraSehat2026!`
*(Tersedia tombol **"Isi Akun Demo"** langsung pada `LoginScreen` untuk mempercepat pengujian).*

### Mengganti URL Backend
Seluruh konfigurasi URL backend dan layanan mitra berada di satu berkas [`src/config/api.js`](./src/config/api.js):
```javascript
// Ganti BASE_URL ke URL Cloudflare Tunnel permanen saat production / build APK
export const BASE_URL = 'https://jinpachi.stei.fun';
```

---

## 6. Struktur Direktori `./mobile`

```text
mobile/
├── App.js                              # Root component (SafeAreaProvider, AuthProvider, RootNavigator)
├── index.js                            # Entrypoint Expo (registerRootComponent)
├── app.json                            # Konfigurasi branding SetaraSehat & metadata Android/iOS
├── eas.json                            # Profil EAS Build (preview & production APK)
├── jest.config.js                      # Konfigurasi Jest & mock AsyncStorage
├── babel.config.js                     # Konfigurasi Babel (Expo & Jest test env)
├── __mocks__/
│   └── asyncStorageMock.js             # Mock AsyncStorage untuk unit test
├── __tests__/
│   ├── validation.test.js              # Unit test validasi seluruh form (6 skenario)
│   └── ApiService.test.js              # Unit test JWT, HTTP 401, cache, & fallback mitra (5 skenario)
└── src/
    ├── config/
    │   └── api.js                      # BASE_URL backend, timeout, & config 2 API mitra
    ├── theme/
    │   └── colors.js                   # Palet warna MD3 Light Health, spacing, radius, shadow
    ├── utils/
    │   └── validation.js               # Fungsi validasi murni untuk seluruh form
    ├── services/
    │   ├── ApiService.js               # HTTP client core microservice + offline cache
    │   └── PartnerApiService.js        # ACL integrasi mitra Smart City & Tourism
    ├── context/
    │   └── AuthContext.js              # Manajemen state autentikasi JWT & AsyncStorage
    ├── components/
    │   └── StateViews.js               # Komponen Loading, Error, Empty, StatusBadge, PartnerBanner
    ├── navigation/
    │   └── RootNavigator.js            # AuthStack + MainStack + MainTabs (4 tab)
    └── screens/
        ├── auth/
        │   ├── LoginScreen.js
        │   └── RegisterScreen.js
        ├── wellbeing/
        │   ├── WellbeingScreen.js
        │   ├── LogFormScreen.js
        │   └── ProfileScreen.js
        ├── facilities/
        │   ├── FacilitiesScreen.js
        │   └── FacilityDetailScreen.js
        └── articles/
            └── ArticlesScreen.js
```

---

## 7. Cara Menjalankan Lokal

### Prasyarat
- **Node.js** versi 18 atau lebih baru (`npm` terpasang)
- Aplikasi **Expo Go** di perangkat Android/iOS (atau Android Emulator)

### Langkah Menjalankan
```bash
# 1. Masuk ke direktori mobile
cd mobile

# 2. Pasang seluruh dependensi
npm install --legacy-peer-deps

# 3. Jalankan Metro Bundler Expo
npx expo start
```
Pindai QR code menggunakan **Expo Go** (Android) atau kamera (iOS), atau tekan `a` untuk membuka di Android Emulator.

---

## 8. Pengujian Otomatis (Unit Test Jest)

Pengujian unit mencakup validasi seluruh input form, injeksi header JWT, penanganan status error HTTP `401`, mekanisme *offline cache* saat server tidak terjangkau, serta simulasi gangguan pada kedua API mitra untuk memastikan aplikasi tidak crash.

### Menjalankan Unit Test
```bash
cd mobile
npm test -- --verbose
```

### Ringkasan Hasil Pengujian Terbaru
| Suite Pengujian | Jumlah Tes | Status | Cakupan Utama |
| :--- | :---: | :---: | :--- |
| `__tests__/validation.test.js` | 6 | **PASS** | Validasi Login, Register, DailyLog, WellbeingProfile, FacilityConfirmation |
| `__tests__/ApiService.test.js` | 5 | **PASS** | Bearer JWT, Error 401, Offline Cache Artikel, Fallback Smart City & Tourism |
| **Total** | **11** | **11 / 11 PASS** | Seluruh pengujian lulus tanpa error |

---

## 9. Konfigurasi Build APK Release (EAS Build)

Berkas `app.json` dan `eas.json` telah dikonfigurasi untuk menghasilkan berkas instalasi Android (`.apk`) dengan package identifier `id.stei.setarasehat`:

```bash
# 1. Login ke akun Expo EAS
npx eas login

# 2. Bangun APK release (profil preview menghasilkan file .apk langsung)
cd mobile
npx eas build -p android --profile preview
```

Setelah proses build selesai pada server Expo, tautan unduhan berkas `.apk` akan tersedia untuk diuji pada perangkat Android fisik dan dikumpulkan sebagai `Aplikasi_Release.apk`.
