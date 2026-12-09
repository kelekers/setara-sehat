# Laporan Spesifikasi Kebutuhan & Pengujian Mobile — SetaraSehat (II3140 PWAM)

- **Aplikasi:** SetaraSehat Mobile (Android — Expo SDK 58 / React Native 0.88 / React Navigation v7)
- **Mata Kuliah:** II3140 Pengembangan Aplikasi Web dan Mobile (PWAM) — Terintegrasi II3160 TST, ITB
- **Kelompok:** `k01-jinpachi` (Kelas K01)
- **Pengembang Mobile (Peran B):** Muchammad Rafif Azis Syahlevi (`18224123`)
- **Pengembang Backend & Integrasi (Peran A):** Abhinaya Rajendra Fargaz (`18224087`)
- **Repositori & Branch:** `https://github.com/kelekers/setara-sehat` (base `main@bf1c91d`, branch kerja `feat/pwam-final-polish`)
- **Tanggal Laporan:** 9 Desember 2026
- **Endpoint Produksi HTTPS:**
  - API Inti SetaraSehat (STB): `https://jinpachi.stei.fun`
  - Layanan Integrasi (Railway): `https://setara-sehat-production.up.railway.app`

---

## 1. Spesifikasi Kebutuhan Pengguna & Keterlacakan (PW-1)

### 1.1 Pengguna Sasaran (Persona Utama)
**Warga dewasa, mahasiswa, dan keluarga di wilayah Bandung Raya serta daerah pinggiran Jawa Barat** (seperti Pangalengan, Ciwidey, dan Coblong) yang:
1. Ingin memantau kebiasaan hidup sehat harian (aktivitas fisik, asupan air minum, durasi tidur, dan keluhan ringan) secara singkat pada layar ponsel berukuran kecil.
2. Perlu memeriksa kesiapan fasilitas kesehatan (jam layanan, skor kesiapan, konfirmasi antrean warga) sekaligus memahami indikasi gangguan jalan menuju faskes sebelum berangkat.
3. Berencana mengunjungi destinasi wisata atau mencari faskes terdekat dari lokasi wisata, termasuk saat jaringan seluler lambat atau terputus sementara.

### 1.2 User Story & Kriteria Penerimaan (3 Alur Utama + Akun)

| ID | Alur | User Story | Kriteria Penerimaan (Acceptance Criteria) |
| :--- | :--- | :--- | :--- |
| **US-01** | Autentikasi & Sesi | Sebagai pengguna, saya ingin masuk (atau mendaftar / mencoba akun demo), tetap masuk setelah aplikasi ditutup, mendapat penjelasan saat sesi berakhir, dan bisa keluar dengan aman. | 1) Login valid menyimpan JWT dan profil di perangkat serta membuka 5 tab utama.<br>2) Login salah (401) menampilkan pesan server tanpa menghapus sesi lain.<br>3) Token 401 kedaluwarsa mengeluarkan pengguna dengan banner penjelasan di layar Masuk.<br>4) Logout menghapus sesi dan mereset stack sehingga data akun lama tidak terlihat di akun baru. |
| **US-02** | Alur 1: Kebiasaan Harian | Sebagai warga, saya ingin melihat ringkasan kebiasaan terakhir di Beranda dan mencatat aktivitas, air minum, tidur, serta keluhan hari ini untuk mendapatkan evaluasi preventif. | 1) Beranda menampilkan catatan terakhir, indeks kebiasaan, riwayat 5 catatan, cuaca lokal, serta tombol utama **Catat hari ini**.<br>2) Form menerima angka desimal koma/titik Indonesia (`1,5` atau `1.5`), memvalidasi rentang sesuai kontrak API, mencegah submit ganda, dan mempertahankan input bila jaringan gagal.<br>3) Hasil evaluasi menampilkan skor, target air terkalibrasi, rekomendasi preventif (dengan catatan bukan diagnosis medis), dan tautan cepat ke artikel/faskes terkait. |
| **US-03** | Alur 2: Faskes & Akses Rute (Lululala) | Sebagai pencari layanan kesehatan, saya ingin menyaring faskes, melihat kesiapan & jam buka, memeriksa kondisi jalan Bandung dan indikasi risiko rute menuju faskes, serta mengirim konfirmasi antrean lapangan. | 1) Tab Faskes menampilkan ringkasan jalan Bandung (Lululala), pencarian, filter jenis, dan kartu kesiapan faskes.<br>2) Detail Faskes menampilkan kesiapan, jam layanan, layanan tersedia, panel **Kondisi Rute (Lululala)** dengan pilihan titik asal contoh (`ITB Ganesha`, `Antapani`, `Alun-Alun Bandung`), mode perhitungan (`Estimasi koridor (radius 500 m)` / segmen), dan form konfirmasi kondisi.<br>3) Daftar laporan kosong ditampilkan jujur sebagai *belum ada laporan yang cocok* (bukan jaminan rute bebas hambatan).<br>4) Gangguan Lululala tidak memblokir informasi dasar maupun konfirmasi faskes SetaraSehat. |
| **US-04** | Alur 3: Wisata & Faskes Sekitar (JejakNusantara) | Sebagai wisatawan, saya ingin menelusuri destinasi wisata dan cerita budaya dari JejakNusantara serta langsung membuka faskes SetaraSehat terdekat di sekitar destinasi. | 1) Tab Wisata memuat daftar destinasi dengan penanda jelas sebagai data contoh uji integrasi.<br>2) Detail Destinasi (mis. `Lembah Ranu`) menampilkan info kunjungan, `meta.notice` koordinat demo, daftar **Faskes Terdekat SetaraSehat** yang dapat dibuka ke Detail Faskes, serta **Cerita Budaya Terkait** (mis. `Tradisi Lentera`) menuju Detail Cerita.<br>3) Jika JejakNusantara lambat/gagal, salinan cache dengan stempel waktu atau pesan galat dan tombol muat ulang ditampilkan tanpa crash. |
| **US-05** | Artikel & Profil | Sebagai pengguna, saya ingin mencari artikel kesehatan terkurasi yang tetap bisa dibaca saat luring, serta memperbarui profil dan target kesehatan harian. | 1) Tab Artikel mendukung pencarian & filter topik serta fallback cache saat luring/429.<br>2) Tab Profil menampilkan identitas, target harian, data kesehatan, edit profil tervalidasi, dan konfirmasi keluar akun. |

### 1.3 Kebutuhan Fungsional (KF) & Nonfungsional (KNF)
- **Fungsional:**
  - `KF-01` Autentikasi JWT (daftar, masuk biasa, masuk akun demo, pulih sesi, keluar).
  - `KF-02` Pemantauan & pencatatan kebiasaan harian beserta evaluasi preventif.
  - `KF-03` Pembaruan profil kesehatan & target harian.
  - `KF-04` Direktori & pencarian faskes SetaraSehat + konfirmasi kesiapan lapangan.
  - `KF-05` Integrasi Lululala: ringkasan mobilitas Bandung & analisis risiko rute menuju faskes.
  - `KF-06` Integrasi JejakNusantara: direktori destinasi wisata, detail destinasi + faskes terdekat, dan cerita budaya terkait.
  - `KF-07` Direktori & baca artikel kesehatan terkurasi.
- **Nonfungsional:**
  - `KNF-01` **Keamanan & Privasi:** Seluruh endpoint produksi memakai HTTPS; autentikasi inti memakai header `Authorization: Bearer <JWT>`; kunci rahasia API mitra tidak pernah ditanam di bundle Expo (diisolasi di layanan integrasi Railway).
  - `KNF-02` **Ketahanan Gangguan:** Timeout terukur (`10 detik` via `AbortController`), penanganan HTTP `401`/`404`/`429` (`Retry-After` angka & HTTP-date), validasi respons non-JSON/HTML gateway, cache `AsyncStorage` berstempel waktu (`cachedAt`), dan isolasi kegagalan mitra.
  - `KNF-03` **Usabilitas & Aksesibilitas:** Target sentuh `>= 48 dp`, adaptasi layar sempit (`360 dp`) dan pembesaran `fontScale >= 1.3`, `accessibilityLabel` pada tombol ikon, serta status berbasis ikon + teks (tidak bergantung warna saja).
  - `KNF-04` **Modularitas & Keterujian:** Pemisahan jelas antara `config/`, `context/`, `services/`, `hooks/`, `utils/`, `components/`, `theme/`, dan `screens/`, diverifikasi unit test Jest, ESLint, dan TypeScript.

### 1.4 Matriks Keterlacakan Kebutuhan ke Layar Aktual

| User Story | Kebutuhan | Layar / Modul Aktual (`mobile/src/`) |
| :--- | :--- | :--- |
| US-01 | KF-01, KNF-01 | `screens/auth/LoginScreen.js`, `screens/auth/RegisterScreen.js`, `context/AuthContext.js`, `context/sessionStorage.js`, `navigation/RootNavigator.js` |
| US-02 | KF-02, KNF-03 | `screens/wellbeing/WellbeingScreen.js`, `screens/wellbeing/LogFormScreen.js`, `utils/validation.js`, `utils/submitGuard.js` |
| US-03 | KF-04, KF-05, KNF-02 | `screens/facilities/FacilitiesScreen.js`, `screens/facilities/FacilityDetailScreen.js`, `services/ApiService.js`, `services/PartnerApiService.js` |
| US-04 | KF-06, KNF-02 | `screens/tourism/DestinationsScreen.js`, `screens/tourism/DestinationDetailScreen.js`, `screens/tourism/StoryDetailScreen.js` |
| US-05 | KF-03, KF-07, KNF-02 | `screens/articles/ArticlesScreen.js`, `screens/wellbeing/ProfileScreen.js`, `components/Directory.js` |

---

## 2. Metodologi & Ringkasan Hasil Pengujian (PW-6)

Pengujian dibagi secara eksplisit menurut jenis lingkungan agar status bukti transparan dan dapat dipertanggungjawabkan:

| Kategori Uji | Lingkungan / Perintah Aktual | Hasil Aktual | Status |
| :--- | :--- | :--- | :--- |
| **1. Unit & Regresi (Jest Mock)** | `cd mobile; npm test -- --runInBand` | **6/6 suite lulus, 39/39 tes lulus** (`4.756 s`) | **LULUS** |
| **2. Analisis Statis (ESLint)** | `cd mobile; $env:EXPO_NO_TELEMETRY='1'; npx eslint . --no-cache` | **0 error, 0 warning** (5 error bawaan `main` telah diperbaiki) | **LULUS** |
| **3. Cek Tipe (TypeScript)** | `cd mobile; npx tsc --noEmit` | **Exit code 0** (0 error) | **LULUS** |
| **4. Bundling Produksi Android (Hermes)** | `npx expo export --platform android --output-dir .expo/qa-android --clear` dengan `EXPO_PUBLIC_API_URL=https://jinpachi.stei.fun` & `EXPO_PUBLIC_INTEGRATION_API_URL=https://setara-sehat-production.up.railway.app` | **Exit code 0** — `index.js` (906 modul) → bundle Hermes `.hbc` `2.2 MB` + 18 aset | **LULUS** |
| **5. Audit Rahasia di Kode Sumber** | `Select-String` di `mobile/src/**/*.js` | **0 rahasia / API key mitra tertanam** (`NO_HARDCODED_SECRETS_IN_SRC`) | **LULUS** |
| **6. Kontrak API HTTPS Live** | Node `fetch` terhadap `https://jinpachi.stei.fun` dan `https://setara-sehat-production.up.railway.app` | **17/17 kasus endpoint sesuai kontrak** (HTTP 200/401/404, 3 upstream `ok: true`, tanpa mencetak token) | **LULUS** |
| **7. Pemeriksaan Expo Doctor** | `cd mobile; npx expo-doctor` | **17/20 lulus** (3 catatan non-blocking: timeout cek skema `exp.host`, metadata RN Directory paket transitif, dan selisih patch minor SDK 58 yang dipertahankan demi kestabilan dependensi) | **CATATAN** |
| **8. Uji Visual & Perangkat Android Fisik (Expo Go & APK Rilis)** | Perangkat Android fisik / Emulator (`adb`) | Perangkat fisik & emulator tidak tersedia di lingkungan build ini; EAS belum login (`Not logged in`). | **BELUM DIUJI** |

> **Catatan Kejujuran Pengujian:** Simulasi mitra mati (`503`), jaringan putus (`Network error`), timeout (`408`), dan rate limit (`429`) dijalankan menggunakan **Jest mock** tanpa mengganggu layanan produksi STB maupun Railway. Tidak ada pengujian perangkat fisik atau tangkapan layar Android yang diklaim lulus sebelum APK rilis benar-benar dipasang dan diuji di HP Android oleh Rafif.

---

## 3. Tabel Uji Fungsional, Integrasi, & Ketahanan

| ID | Kode Rubrik | Perangkat / Build | Prasyarat | Langkah Pengujian | Hasil yang Diharapkan | Hasil Aktual | Status | Bukti |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-01** | PW-2, PW-3 | Live HTTPS API (`jinpachi.stei.fun`) | Server STB aktif | `POST /api/auth/login` dengan akun demo `demo@setarasehat.id` | HTTP 200, menerima JWT + profil `Warga Pangalengan (Demo)` | HTTP 200 (`1548 ms`), `tokenReceived: true`, `userName: "Warga Pangalengan (Demo)"` | **LULUS** | Log uji live HTTPS |
| **TC-02** | PW-2, PW-4 | Live HTTPS API + Jest Mock | Endpoint login aktif | `POST /api/auth/login` dengan kata sandi salah | HTTP 401 dengan pesan server; handler sesi kedaluwarsa tidak terpanggil | Live: HTTP 401 `"Email atau password salah"` (`1502 ms`); Jest: `onUnauthorized` 0 kali | **LULUS** | `ApiService.test.js` & uji live |
| **TC-03** | PW-2, PW-3 | Live HTTPS API + Jest Mock | JWT akun demo aktif | `GET /api/auth/me`, `/api/wellbeing/profile`, `/api/wellbeing/logs` memakai header `Authorization: Bearer <JWT>` | HTTP 200, data profil & log sesuai akun demo | `/me` 200 (`134 ms`), `/profile` 200 (`district: Pangalengan`, `117 ms`), `/logs` 200 (`123 ms`) | **LULUS** | `ApiService.test.js` & uji live |
| **TC-04** | PW-2, PW-4 | Live HTTPS API + Jest Mock | Token tidak valid / kedaluwarsa | Panggil `/api/auth/me` dengan Bearer token invalid; simulasi 401 akun lama saat sudah ganti akun | Live mengembalikan HTTP 401; 401 aktif memicu `clearSession` + `SESSION_EXPIRED_NOTICE`; 401 terlambat dari token lama tidak mengeluarkan akun baru | Live: HTTP 401 `"Token JWT tidak valid atau kedaluwarsa"`; Jest: 401 aktif panggil handler 1×, 401 token lama 0× | **LULUS** | `ApiService.test.js`, `resilienceAndPresentation.test.js` |
| **TC-05** | PW-2 | Jest Mock (`AsyncStorage` v3) | Modul `sessionStorage` | Jalankan `writeStoredSession`, `readStoredSession`, `writeStoredUser`, `clearStoredSession` dan simulasi native storage gagal | Semua operasi berjalan tanpa `multiGet/multiSet/multiRemove`; logout mengosongkan sesi; kegagalan storage tidak crash | 3/3 tes di `AuthSession.test.js` lulus | **LULUS** | `AuthSession.test.js` |
| **TC-06** | PW-2, PW-6 | Jest Unit Test | Modul `validation.js` & `submitGuard.js` | Uji form login, register, catatan harian (desimal koma `1,5`, batas 0/600/10/24, karakter >120), profil, konfirmasi faskes, dan 3 klik submit serentak | Nilai valid diterima, koma desimal terkonversi benar, nilai di luar rentang ditolak dengan pesan Indonesia; `runGuardedSubmit` hanya mengeksekusi task 1× lalu melepas kunci | Semua validasi batas & `runGuardedSubmit` (skip 2 duplikat, lepas kunci saat gagal) lulus | **LULUS** | `validation.test.js`, `honestData.test.js`, `resilienceAndPresentation.test.js` |
| **TC-07** | PW-3 | Live HTTPS API (Railway → JejakNusantara) | Layanan integrasi & upstream aktif | `GET /health?check_upstream=true`, `/api/v1/wisata/destinations`, `/destinations/lembah-ranu`, `/stories/tradisi-lentera` | HTTP 200; 3 upstream `ok: true`; `lembah-ranu` memuat 4 faskes terdekat (`faskes-bandung-rshs`), `meta.notice` koordinat demo, dan 1 cerita terkait `tradisi-lentera` | Semua HTTP 200 (`cached: false, degraded: false`); `nearbyCount: 4`, `storyCount: 1`, `linkedDestinations: ["lembah-ranu", "padepokan-sora"]` | **LULUS** | Log uji live HTTPS |
| **TC-08** | PW-3 | Live HTTPS API (Railway → Lululala) | Layanan integrasi & Lululala aktif | `GET /api/v1/mobility/bandung-summary`, `/facility-route-risk/faskes-bandung-rshs` (default & preset Antapani `-6.9158, 107.6611`) | HTTP 200; `bandung-summary` menampilkan 0 hazard aktif; RSHS default memakai ITB Ganesha (`is_default: true`, `1.5 km`), Antapani (`is_default: false`, `7.1 km`), `matching_mode: corridor_fallback` | Semua HTTP 200 live (`1.5 km` ITB Ganesha default, `7.1 km` Antapani pilihan, `corridor_fallback`, `active_hazards: 0`) | **LULUS** | Log uji live HTTPS |
| **TC-09** | PW-4 | Live HTTPS API + Jest Mock | ID destinasi tidak ada | `GET /api/v1/wisata/destinations/tidak-ada-uji` | HTTP 404 diteruskan langsung tanpa fallback ke cache lokal | Live: HTTP 404 `"Destinasi wisata tidak ditemukan di JejakNusantara."`; Jest: `AsyncStorage.getItem` 0× | **LULUS** | `PartnerIntegration.test.js` & uji live |
| **TC-10** | PW-4 | Jest Mock | Cache tersimpan & format lama | Simulasi jaringan offline (`Network error`), timeout (`AbortError` → 408), dan server 503 pada faskes, artikel, wisata, cerita, dan rute Lululala | Mengembalikan `fromCache: true` + `cachedAt` (envelope baru) atau kompatibel format lama; tanpa cache melempar `ApiError` berbahasa Indonesia; cache rusak tidak menyembunyikan galat koneksi | Seluruh skenario fallback cache, `cachedAt`, timeout 408, dan cache rusak lulus | **LULUS** | `ApiService.test.js`, `PartnerIntegration.test.js`, `resilienceAndPresentation.test.js` |
| **TC-11** | PW-4 | Jest Mock | Header `Retry-After` | Simulasi HTTP `429` dengan `Retry-After: 15`, `Retry-After` format HTTP-date masa depan, dan tanpa header | Menampilkan pesan tunggu sesuai detik `Retry-After`, fallback ke cache + `notice` jika tersedia, dan pesan ramah jika tanpa header | Semua tes 429 angka, HTTP-date, tanpa header, dan fallback cache lulus | **LULUS** | `ApiService.test.js`, `PartnerIntegration.test.js`, `resilienceAndPresentation.test.js` |
| **TC-12** | PW-4 | Jest Mock | Simulasi respons rusak & mitra mati | Simulasi gateway mengembalikan `<html>tunnel</html>`, Lululala degraded (`route_risk: null, degraded: true`), dan Lululala 503 tanpa cache | HTML ditolak dengan pesan periksa alamat API; degraded tetap mempertahankan data faskes; 503 tanpa cache melempar `ApiError(503)` (tidak menyamar jadi hasil kosong normal) | Seluruh tes HTML gateway, degraded, dan 503 lulus | **LULUS** | `ApiService.test.js`, `PartnerIntegration.test.js`, `resilienceAndPresentation.test.js` |
| **TC-13** | PW-3, PW-5 | Jest Unit Test | Helper presentasi jujur (`format.js`) | Uji helper label asal, mode koridor, 0 hazard Bandung, 0 causes rute, dan inisial avatar | Label menampilkan `"Titik asal contoh"`, `"Estimasi koridor (radius 500 m)"`, `"Belum ada laporan aktif"`, dan `"bukan jaminan rute bebas hambatan"`; inisial `"Warga Pangalengan (Demo)"` → `"WP"` | Seluruh assertion presentasi jujur & inisial lulus | **LULUS** | `resilienceAndPresentation.test.js` |
| **TC-14** | PW-6, PW-7 | Android Hermes Export (Lokal) | Env produksi HTTPS | Jalankan `expo export --platform android` dan cek `app.json` + 6 aset PNG kustom | Bundle Hermes `.hbc` terbentuk tanpa error dari `index.js`; ikon, adaptive icon, monochrome, dan splash sesuai tema SetaraSehat | `index.js` (906 modul) → `.hbc` `2.2 MB`, 0 error; 6 PNG kustom diverifikasi | **LULUS** | Output `expo export` & inspeksi gambar |
| **TC-15** | PW-2, PW-5 | Perangkat Android Fisik (APK Rilis) | APK rilis terpasang di HP Android | Uji login demo, restart app (pulih sesi), catat kebiasaan harian, pindah 5 tab & tombol Back Android, cek layar sempit & pembesaran font sistem | Seluruh alur mulus, tidak ada teks terpotong, target sentuh nyaman, sesi pulih pascarestart | Menunggu build EAS oleh Rafif dan pengujian di HP Android fisik | **BELUM DIUJI** | Checklist uji HP di `mobile/README.md` |
| **TC-16** | PW-3, PW-4, PW-7 | Perangkat Android Fisik (APK Rilis) | APK rilis terpasang di HP Android | Uji `Wisata → Lembah Ranu → RSHS`, `Faskes → RSHS → panel Lululala (ITB Ganesha & Antapani)`, lalu matikan jaringan (Airplane Mode) untuk uji cache & recovery | Kedua integrasi HTTPS tampil sesuai kontrak; mode luring menampilkan salinan berstempel waktu atau pesan galat + tombol muat ulang; kembali pulih saat jaringan hidup | Menunggu build EAS oleh Rafif dan pengujian di HP Android fisik | **BELUM DIUJI** | Checklist uji HP di `mobile/README.md` |

---

## 4. Ringkasan Temuan / Bug yang Ditemukan & Diperbaiki Selama QA

| No | Temuan Awal (Baseline `bf1c91d`) | Dampak | Perbaikan yang Diterapkan | Verifikasi |
| :--- | :--- | :--- | :--- | :--- |
| 1 | 5 error ESLint bawaan (`__dirname`, `afterAll`, dan `react-hooks/set-state-in-effect` di `FacilitiesScreen` & `FacilityDetailScreen`) | Mengganggu kualitas kode statis (PW-6) & berisiko re-render berlebih | Tambah global tes di `eslint.config.js`; ubah refresh mobilitas lewat callback terpadu & pola `requestKey` derivatif di `FacilityDetailScreen` | `eslint`: 0 error |
| 2 | `FacilitiesScreen` menyembunyikan kegagalan Lululala (`setMobility(null)`) secara diam-diam | Pengguna tidak tahu apakah fitur mobilitas gagal atau hilang | Simpan state `{ loading, response, error }` dan tampilkan banner degraded non-blocking + tombol **Muat ulang kondisi jalan** sementara daftar faskes tetap aktif | Review kode + Jest |
| 3 | `Directory.js` mengabaikan `data.notice` (429) dan `data.message`/`meta.degraded` | Peringatan rate-limit & mode darurat tidak tampil di layar daftar | Tampilkan kartu informasi degraded/cache/429 beserta stempel waktu `cachedAt` | Review kode + Jest |
| 4 | `AuthContext` belum melindungi race condition `getMe()` background vs logout & tidak memberi pesan saat 401 | Sesi lama berpotensi tumpang tindih; pengguna bingung saat tiba-tiba keluar | Tambah `sessionVersionRef`, `SESSION_EXPIRED_NOTICE` di `LoginScreen`, dan key `MainStack.Navigator` per `user.id` | `resilienceAndPresentation.test.js` |
| 5 | `useFocusedData` selalu mengosongkan layar ke spinner saat pindah tab | Kedipan visual mengganggu pada navigasi 5 tab | Pertahankan data sebelumnya saat revalidasi fokus (`loading: !refresh && previous.data == null`) | Review kode |
| 6 | Form hanya mengandalkan state `busy` asinkron (rentan ketukan ganda super cepat) | Potensi POST duplikat pada perangkat lambat | Tambah `runGuardedSubmit` sinkron berbasis `useRef` pada Login, Register, LogForm, ProfileEdit, Logout, dan Konfirmasi Faskes | `resilienceAndPresentation.test.js` |
| 7 | `getInitials("Warga Pangalengan (Demo)")` menghasilkan `"W("` | Avatar inisial terpotong tanda kurung pada akun demo | Bersihkan teks dalam kurung & tanda baca sebelum mengambil inisial → `"WP"` | `resilienceAndPresentation.test.js` |
| 8 | Aset ikon & splash masih memakai logo default Expo | Mengurangi skor PW-7 (identitas & rilis) | Buat 6 aset PNG kustom bertema perisai kesehatan SetaraSehat + latar aura pastel & 4 ilustrasi 3D pastel Beranda, selaras `app.json` | Inspeksi visual PNG |

---

## 5. Catatan Observasi Backend untuk Rekan Peran A (Abhin)

Sesuai batas tugas, tidak ada perubahan dilakukan pada `core-service/`, `integration-service/`, maupun deployment Railway/STB. Berikut catatan perbaikan opsional untuk pengembangan lanjutan:
1. **`POST /api/wellbeing/logs`:** Jika `local_temp_c` atau `local_aqi` tidak dikirim, backend mengisi nilai bawaan (`26.0` dan `50`). Mengembalikan flag sumber nilai (mis. `environment_source: "default" | "user" | "open_meteo"`) akan memperjelas riwayat data.
2. **Rekomendasi evaluasi (`WellbeingLogResponse`):** Field `suggested_facility_name` saat ini menggabungkan nama dan skor kesiapan dalam satu string. Menambahkan `suggested_facility_id` dan `suggested_article_id` akan menghindari parsing string di mobile.
3. **Label status Lululala:** Label `"Kondusif / Aman"` dan `"Aman"` berpotensi ditafsirkan sebagai jaminan jalan bebas hambatan; aplikasi mobile telah menambahkan teks klarifikasi bahwa daftar kosong berarti *belum ada laporan gangguan yang cocok*.
