# Panduan Video Kelompok, Demo Individu, & Q&A Dosen — SetaraSehat (PWAM)

Dokumen ini disusun khusus untuk persiapan rekaman video kelompok (`Abhin` + `Rafif`) serta presentasi & tanya jawab individu **Muchammad Rafif Azis Syahlevi (18224123 — Peran B, Mobile Developer)** menggunakan **`Aplikasi_Release.apk`** terpasang di HP Android.

---

## 1. Pembagian Kontribusi yang Jujur (Peran A vs Peran B)

| Area | Pemilik Utama | Cakupan Nyata yang Dapat Dijelaskan |
| :--- | :--- | :--- |
| **DDD, Core API (STB), & Layanan Integrasi (Railway)** | **Abhinaya Rajendra Fargaz (18224087 — Peran A)** | Perancangan bounded context DDD, FastAPI `core-service/` di `https://jinpachi.stei.fun`, dan `integration-service/` di `https://setara-sehat-production.up.railway.app` (termasuk adapter/ACL, caching sisi server, serta manajemen API key ke JejakNusantara dan Lululala). |
| **Aplikasi Android Mobile, UI/UX, Ketahanan Klien, QA, & APK Rilis** | **Muchammad Rafif Azis Syahlevi (18224123 — Peran B)** | Analisis kebutuhan pengguna & traceability (`PW-1`), 12 layar React Navigation (5 tab + floating glassmorphic dock + stack), `AuthContext` & sesi JWT, form tervalidasi & cegah submit ganda, integrasi sisi klien (`ApiService` & `PartnerApiService`), ketahanan jaringan/cache/429/degraded, desain sistem visual pastel elegan + 4 ilustrasi 3D + 6 aset ikon/splash kustom, 39 unit test Jest + laporan testing PDF, serta persiapan rilis `Aplikasi_Release.apk`. |

---

## 2. Rundown Video Kelompok (Kedua Anggota Tampil — PW-7)

Target durasi video kelompok: **6:00–8:00** (kedua anggota tampil kamera/suara secara berimbang):

1. **0:00–0:45 — Pembukaan Bersama (Abhin & Rafif):** Perkenalan kelompok `k01-jinpachi`, masalah kesehatan masyarakat & akses faskes yang dipecahkan SetaraSehat, serta pembagian peran (Peran A backend/integrasi, Peran B mobile Android).
2. **0:45–2:45 — Bagian Peran A (Abhin):**
   - Arsitektur DDD (Identity, Wellbeing, Curation) dan layanan inti di `https://jinpachi.stei.fun/api/docs` (Swagger live).
   - Layanan integrasi Railway (`https://setara-sehat-production.up.railway.app/health?check_upstream=true`), pola Anti-Corruption Layer (ACL) untuk **JejakNusantara** dan **Lululala**, isolasi API key mitra, serta mekanisme cache/degraded di server.
3. **2:45–6:15 — Bagian Peran B (Rafif — Rekaman Layar HP APK Rilis):**
   - Tunjukkan ikon & splash SetaraSehat pada `Aplikasi_Release.apk`.
   - Demo singkat 3 alur utama: Beranda + Catat Kebiasaan Harian → Integrasi JejakNusantara (`Wisata → Lembah Ranu → Tradisi Lentera → Faskes Terdekat`) → Integrasi Lululala (`Faskes → RSHS → panel Kondisi Rute ITB Ganesha & Antapani`).
   - Demo **1 kondisi gagal tertangani** (Airplane Mode → fallback salinan cache berstempel waktu & tombol muat ulang saat kembali daring).
4. **6:15–7:00 — Pengujian & Penutup Bersama (Abhin & Rafif):** Ringkasan hasil uji otomatis (Jest 39/39, ESLint/TS 0 error, live HTTPS 17/17, laporan PDF) dan penutup.

---

## 3. Rundown Presentasi Individu Rafif (Target 4:30–5:00 — APK Release)

> **Persiapan sebelum mulai:** Pastikan `Aplikasi_Release.apk` sudah terpasang di HP Android, mode screen mirroring/rekam layar aktif, sudah pernah membuka tab Faskes/Wisata/Artikel sekali sebelumnya (agar cache lokal terisi untuk demo mode luring), lalu keluar ke layar **Masuk** (atau siapkan di home screen Android untuk menunjukkan ikon & splash).

| Waktu | Durasi | Segmen | Yang Ditampilkan di APK | Poin Narasi Kunci |
| :--- | :---: | :--- | :--- | :--- |
| **0:00–0:40** | 40 dtk | **Pembukaan & Kebutuhan Pengguna (PW-1)** | Home screen Android → ketuk ikon **SetaraSehat** → splash screen `#6E46A6` → layar **Masuk** | Perkenalkan diri sebagai Peran B (Mobile). Jelaskan persona warga Bandung Raya/pinggiran dan 3 kebutuhan utama: pantau kebiasaan harian, cek kesiapan faskes + kondisi jalan, serta faskes sekitar destinasi wisata pada koneksi lemah. |
| **0:40–1:40** | 60 dtk | **Login & Tindakan Utama Kebiasaan Harian (PW-2)** | Tekan **Masuk dengan akun demo** → Beranda (avatar inisial, ringkasan 3 metrik, tombol **Catat hari ini**) → isi `30` menit, `1,5` liter, `7,5` jam → **Simpan catatan** → hasil evaluasi preventif → kembali ke Beranda | Jelaskan penyimpanan sesi JWT (`AuthContext`), validasi desimal koma Indonesia & cegah submit ganda (`runGuardedSubmit`), serta catatan bahwa evaluasi bersifat preventif dan bukan diagnosis medis. Tunjukkan riwayat Beranda langsung segar. |
| **1:40–2:35** | 55 dtk | **Integrasi 1 — JejakNusantara (PW-3)** | Tab **Wisata** → pilih **Lembah Ranu** → buka cerita budaya **Tradisi Lentera** → kembali → ketuk **RSUP Dr. Hasan Sadikin Bandung** di bagian **Faskes Terdekat SetaraSehat** | Jelaskan bahwa data wisata dan cerita budaya dikonsumsi lewat layanan integrasi Railway buatan Abhin (tanpa API key mitra di APK). Tunjukkan transparansi data contoh & `meta.notice` koordinat demo yang langsung terhubung ke faskes SetaraSehat. |
| **2:35–3:35** | 60 dtk | **Integrasi 2 — Lululala (PW-3)** | Tab **Faskes** (tunjuk kartu **Kondisi Jalan Bandung · Lululala**) → buka **RSUP Dr. Hasan Sadikin Bandung** → kartu **Kondisi Rute (Lululala)** → pindah chip asal dari **ITB Ganesha** (`1,5 km`) ke **Antapani** (`7,1 km`) | Tunjukkan hierarki cepat kesiapan, jam buka, layanan, dan panel rute. Jelaskan bahwa titik asal adalah **titik asal contoh** (bukan GPS), mode perhitungan memakai **Estimasi koridor (radius 500 m)**, dan 0 laporan ditampilkan jujur sebagai *belum ada laporan cocok*, bukan jaminan rute bebas hambatan. |
| **3:35–4:20** | 45 dtk | **Satu Gangguan Tertangani (PW-4)** | Aktifkan **Airplane Mode** → tarik refresh di tab **Faskes** (atau **Artikel**) → tunjukkan banner **Salinan di perangkat (pukul ...)** → buka **Detail Faskes** untuk melihat galat panel rute yang **tidak memblokir info dasar faskes** → matikan Airplane Mode → tekan **Muat ulang rute** hingga pulih | Tekankan pemisahan state: offline/timeout tidak bikin crash, cache selalu dilabeli stempel waktu agar tidak disangka data baru, dan gangguan satu mitra (Lululala) tetap menjaga fitur inti SetaraSehat berfungsi. |
| **4:20–4:50** | 30 dtk | **Kualitas, Testing, & Penutup (PW-5, PW-6, PW-7)** | Sekilas tab **Profil** (target & logout aman) → tutup presentasi | Rangkum verifikasi: 39/39 unit test Jest, 0 error ESLint & TypeScript, 17/17 uji live HTTPS, laporan testing PDF, dan APK rilis HTTPS siap dipakai. Siap masuk sesi tanya jawab. |

---

## 4. Bank 8 Pertanyaan Dosen & Jawaban Berbasis Kode Aktual

### Q1. Bagaimana arsitektur navigasi aplikasi dan bagaimana menjamin data akun lama tidak terbocor saat berpindah akun?
- **Jawaban berbasis kode:**
  - Entry point aktual berada di `mobile/index.js` → `mobile/App.js` → `mobile/src/navigation/RootNavigator.js` memakai **React Navigation v7** (bukan Expo Router; `src/app/` adalah sisa templat yang tidak dipakai runtime).
  - Saat belum login, pengguna diarahkan ke `AuthStack` (`Login`, `Register`). Setelah terautentikasi (`isAuthenticated = Boolean(token && user)`), aplikasi merender `MainStack` dengan `MainTabs` (5 tab: `Beranda`, `Faskes`, `Wisata`, `Artikel`, `Profil`) dan 6 layar detail di atas stack (`LogForm`, `FacilityDetail`, `DestinationDetail`, `StoryDetail`, `ArticleDetail`, `ProfileEdit`), sehingga tombol Back Android selalu kembali ke layar sebelumnya secara alami.
  - Untuk isolasi akun, `MainStack.Navigator` diberi prop `key={user?.id || 'authenticated'}` di `RootNavigator.js`, dan data privat (profil/catatan harian) **tidak** disimpan di cache `AsyncStorage`, hanya di memori layar. Saat logout atau ganti akun, seluruh pohon stack di-unmount dan sesi dibersihkan.

### Q2. Bagaimana mekanisme penyimpanan sesi, pemulihan saat restart, dan penanganan token JWT 401 kedaluwarsa?
- **Jawaban berbasis kode:**
  - Di `mobile/src/context/sessionStorage.js`, token dan profil disimpan lewat `AsyncStorage.setItem/getItem/removeItem` (kompatibel AsyncStorage v2 dan v3 tanpa `multiGet/multiSet`). Tradeoff penggunaan `AsyncStorage` (bukan `expo-secure-store`) dipilih karena menjaga kesesuaian dependensi proyek Expo Go/SDK 58 tanpa menambah paket native baru, sambil menjaga tidak ada rahasia mitra di perangkat.
  - Saat aplikasi dibuka ulang, `AuthContext.js` memanggil `restoreSession()` yang membaca sesi lokal lalu memverifikasi token di latar belakang via `ApiService.getMe()`. Kami memakai `sessionVersionRef` sebagai pelindung race condition agar respons `getMe()` yang lambat tidak pernah menimpa proses logout atau login akun baru.
  - Di `ApiService.js`, handler `onUnauthorizedCallback` **hanya** dipanggil bila `response.status === 401 && requireAuth && requestToken === authToken`. Artinya: (a) salah password saat login (`requireAuth: false`) hanya menampilkan pesan error form, (b) 401 terlambat dari token akun lama tidak mengeluarkan akun baru, dan (c) 401 pada sesi aktif memanggil `clearSession(SESSION_EXPIRED_NOTICE)` sehingga muncul banner penjelasan di `LoginScreen.js`.

### Q3. Bagaimana aplikasi menangani jaringan lambat, timeout, HTTP 429, dan cache agar data lama tidak tampak seperti data baru?
- **Jawaban berbasis kode:**
  - Baik `ApiService.js` maupun `PartnerApiService.js` memakai `AbortController` dengan batas `API_TIMEOUT_MS = 10000` (10 detik). Jika habis waktu, `AbortError` diubah menjadi `ApiError(..., 408)`.
  - Untuk HTTP `429`, `extractRetryAfter` dan `parseRetryAfterSeconds` mendukung header `Retry-After` dalam format **detik angka** maupun **HTTP-date RFC 7231**, lalu menyusun pesan tunggu berbahasa Indonesia (`Tunggu N detik lalu coba lagi.`). Aplikasi tidak melakukan auto-retry tak terkendali; retry selalu dipicu eksplisit oleh pengguna.
  - Saat sukses memuat daftar publik/integrasi, data disimpan memakai envelope `serializeCachePayload(payload)` berisi `__setarasehat_cache: true` dan `cachedAt` (ISO timestamp), sambil tetap kompatibel membaca format cache lama via `deserializeCachePayload`. Saat offline/408/429/5xx, UI di `Directory.js`, `FacilitiesScreen.js`, `FacilityDetailScreen.js`, `DestinationDetailScreen.js`, dan `StoryDetailScreen.js` menampilkan penanda eksplisit **`Salinan di perangkat · tersimpan pukul ...`** beserta notice 429/degraded.

### Q4. Dari mana koordinat asal untuk analisis risiko rute Lululala dan apa arti mode `corridor_fallback`?
- **Jawaban berbasis kode:**
  - Kontrak `GET /api/v1/mobility/facility-route-risk/{facility_id}` pada layanan integrasi menerima query opsional `origin_lat` dan `origin_lon`; jika kosong, server memakai titik bawaan **ITB Ganesha** (`-6.8915, 107.6107`, `origin.is_default: true`).
  - Di `FacilityDetailScreen.js`, pengguna memilih satu dari 3 preset `ROUTE_ORIGINS` (`ITB Ganesha`, `Antapani`, `Alun-Alun Bandung`). UI secara eksplisit memberi label **`Titik asal contoh (bawaan/pilihan)`** lewat `describeOriginLabel()` agar pengguna tahu koordinat berasal dari titik contoh, bukan GPS perangkat.
  - Ketika backend Lululala tidak menemukan segmen jalan tepat pada jalur, layanan mengembalikan `matching_mode: "corridor_fallback"` (evaluasi koridor radius 500 m). Mobile menerjemahkannya secara jujur via `describeRouteMatchingMode()` menjadi **`Estimasi koridor (radius 500 m)`** (atau `Analisis segmen jalur` jika `segments`).

### Q5. Mengapa aplikasi mobile tidak langsung memanggil API JejakNusantara dan Lululala, dan bagaimana batas integrasi dengan Peran A?
- **Jawaban berbasis kode:**
  - Aplikasi mobile hanya memanggil `https://jinpachi.stei.fun` (API inti) dan `https://setara-sehat-production.up.railway.app` (layanan integrasi milik Abhin) melalui `PartnerApiService.js`.
  - Alasannya: (1) kunci autentikasi mitra (`X-API-Key` / kredensial upstream) tidak boleh ditanam di bundle APK/JS yang dapat dibongkar, (2) layanan integrasi bertindak sebagai Anti-Corruption Layer yang menyatukan kontrak JSON dari 2 mitra + data faskes SetaraSehat serta menyediakan server-side caching/degraded mode, dan (3) audit kode sumber (`mobile/src/**/*.js`) memastikan 0 API key mitra tertanam di klien.

### Q6. Bagaimana aplikasi membedakan hasil integrasi kosong yang sah (0 gangguan) dibanding API mitra mati atau terdegradasi?
- **Jawaban berbasis kode:**
  - Jika Lululala hidup dan mengembalikan `200 OK` dengan `active_hazards: 0` atau `causes: []`, mobile memperlakukannya sebagai hasil kosong sah yang jujur: `describeBandungStatusBadge` menampilkan **`Belum ada laporan aktif`** dan `describeEmptyRouteCauses` menegaskan *belum ada laporan gangguan jalan yang cocok di koridor ini; bukan jaminan rute bebas hambatan*.
  - Jika server integrasi mengembalikan `meta.degraded: true` dengan `route_risk: null`, `FacilityDetailScreen.js` menampilkan kartu peringatan kuning **`Layanan Lululala terdegradasi`** + tombol **Muat ulang rute**.
  - Jika layanan mitra/integrasi gagal total (HTTP 503/timeout/offline tanpa cache), `PartnerApiService` melempar `ApiError` (tidak pernah menyamar jadi array kosong). Di `FacilitiesScreen.js` dan `FacilityDetailScreen.js`, kegagalan Lululala diisolasi di kartu mobilitas/rute saja sehingga daftar faskes, skor kesiapan, jam buka, dan form konfirmasi SetaraSehat tetap bekerja normal.

### Q7. Bagaimana form menangani angka desimal Indonesia, kesalahan jaringan saat submit, dan klik tombol ganda?
- **Jawaban berbasis kode:**
  - `mobile/src/utils/validation.js` memakai `decimalNumber()` yang menormalisasi koma ke titik (`replace(',', '.')`) dan memvalidasi pola angka ketat sebelum mengonversi ke `Number`, sehingga `1,5` dan `1.5` sama-sama valid, sementara spasi kosong, koma ganda (`1,2,3`), atau pecahan untuk `activity_min` (yang harus integer `0–600`) ditolak dengan pesan dekat field.
  - Semua submit form (`LoginScreen`, `RegisterScreen`, `LogFormScreen`, `ProfileEditScreen`, `FacilityDetailScreen`) dibungkus `runGuardedSubmit(submitLockRef, task)` (`src/utils/submitGuard.js`) yang mengunci secara sinkron via `useRef` (selain menonaktifkan tombol lewat state `busy`). Jika request gagal, form mempertahankan seluruh input pengguna dan melepas kunci di blok `finally` agar pengguna bisa mencoba ulang.

### Q8. Bagaimana proses penyiapan APK rilis dan mengapa Expo Go / `expo export` tidak cukup untuk bukti PW-7?
- **Jawaban berbasis kode:**
  - `mobile/eas.json` mendefinisikan profil `production` dengan `android.buildType: "apk"` serta variabel lingkungan HTTPS produksi (`EXPO_PUBLIC_API_URL=https://jinpachi.stei.fun` dan `EXPO_PUBLIC_INTEGRATION_API_URL=https://setara-sehat-production.up.railway.app`).
  - `mobile/app.json` mengatur `android.package: "id.stei.setarasehat"`, `version: "1.0.0"`, splash `#6E46A6`, dan 6 aset PNG kustom bertema perisai kesehatan SetaraSehat (`icon`, `splash-icon`, `android-icon-foreground`, `android-icon-background`, `android-icon-monochrome`, `favicon`) serta aset UI pastel (`pastel-aura.png`, `card-*.png`).
  - `expo export --platform android` memverifikasi secara lokal bahwa `index.js` (906 modul) dapat dikompilasi ke Hermes bytecode `.hbc` (`2.2 MB`) tanpa error, tetapi bukti akhir PW-7 tetap membutuhkan build APK asli melalui `eas build -p android --profile production` (setelah login & taut proyek EAS) yang dipasang langsung di HP Android sebagai `Aplikasi_Release.apk`.
