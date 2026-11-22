# SetaraSehat Mobile (PWAM II3140)

Aplikasi mobile lintas platform **SetaraSehat** berbasis **React Native (Expo)** yang terintegrasi dengan microservice FastAPI (`./core-service`) serta 2 layanan mitra (*Smart Mobility* & *Info Cuaca/Lingkungan Lokal*).

## Fitur Utama
1. **Autentikasi JWT (`AuthStack`):** Login & Register dengan penyimpanan sesi otomatis di `AsyncStorage` (`AuthContext`).
2. **Beranda & Evaluasi Kesejahteraan (`WellbeingScreen`):** Menampilkan `WellbeingIndex` (0–100), badge status `HealthRiskLevel` (`Optimal` / `Perlu Perhatian` / `Risiko Tinggi`), daftar `PreventiveRecommendation`, info cuaca/AQI lokal mitra, dan riwayat log harian.
3. **Log Harian & Profil (`LogFormScreen` & `ProfileScreen`):** Form pencatatan `DailyLog` dan pembaruan `WellbeingProfile` lengkap dengan validasi input sebelum submit.
4. **Faskes & Kesiapan (`FacilitiesScreen` & `FacilityDetailScreen`):** Pencarian fasilitas kesehatan berdasarkan kecamatan dan tipe, tampilan `ReadinessScore` & status kesiapan (`Siap Melayani` / `Terbatas / Antre` / `Tutup / Penuh`), status akses jalan dari mitra *Smart Mobility*, serta form `FacilityConfirmation` (`POST /api/facilities/{id}/confirmations`).
5. **Artikel Medis Terkurasi (`ArticlesScreen`):** Pencarian artikel medis (`GET /api/articles?topic=...`) lengkap dengan sumber rujukan resmi, skor kredibilitas, dan dukungan *offline cache*.

## Akun Demo
- **Email:** `demo@setarasehat.id`
- **Password:** `SetaraSehat2026!`

## Konfigurasi URL Backend
Seluruh URL backend dan layanan mitra tersimpan terpusat di [`src/config/api.js`](./src/config/api.js):
- Sementara (Cloudflare Quick Tunnel): `https://quantity-tramadol-clear-america.trycloudflare.com`
- Production (STB + Cloudflare Tunnel permanen): ganti `BASE_URL` menjadi `https://setarasehat.stei.fun`

## Cara Menjalankan
```bash
cd mobile
npm install
npx expo start
```

## Menjalankan Unit Test (Jest)
```bash
cd mobile
npm test
```

## Build APK Release (EAS Build)
Pastikan sudah login ke akun Expo (`npx eas login`), lalu jalankan:
```bash
cd mobile
npx eas build -p android --profile preview
```
