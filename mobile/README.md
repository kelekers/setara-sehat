# SetaraSehat Mobile — II3140 PWAM

Aplikasi Android **SetaraSehat** untuk memantau kebiasaan hidup sehat harian (aktivitas fisik, air minum, tidur, keluhan), memeriksa kesiapan fasilitas kesehatan beserta kondisi akses jalan Bandung, menelusuri destinasi wisata dan faskes terdekat, serta membaca artikel kesehatan terkurasi.

- **Stack aktual:** Expo SDK 58 · React Native 0.88 · React Navigation v7 (Native Stack + 5 Bottom Tabs)
- **Entry point aktual:** `index.js` → `App.js` → `src/navigation/RootNavigator.js`
- **Lima tab utama:** `Beranda`, `Faskes`, `Wisata`, `Artikel`, `Profil`
- **Catatan folder templat:** Folder `src/app/` adalah sisa templat Expo Router yang tidak dijalankan saat runtime (`package.json` memakai `"main": "index.js"`).

---

## Endpoint Produksi HTTPS & Akun Demo

- **API Inti SetaraSehat (STB):** `https://jinpachi.stei.fun` (Swagger: `https://jinpachi.stei.fun/api/docs`)
- **Layanan Integrasi (Railway):** `https://setara-sehat-production.up.railway.app`
  - **Mitra 1 — JejakNusantara:** destinasi wisata, cerita budaya, dan daftar faskes SetaraSehat terdekat di sekitar destinasi.
  - **Mitra 2 — Lululala:** ringkasan kondisi jalan Bandung (`bandung-summary`) dan analisis risiko rute menuju faskes (`facility-route-risk/{facility_id}`).
- **Akun Demo Resmi Pengujian:**
  - Email: `demo@setarasehat.id`
  - Kata sandi: `SetaraSehat2026!`
  - Atau tekan tombol **Masuk dengan akun demo** pada layar Masuk.
- **Keamanan:** Tidak ada API key mitra, token JWT, atau rahasia lain yang ditanam di kode maupun bundle Expo. Autentikasi pengguna memakai header `Authorization: Bearer <JWT>` untuk endpoint privat SetaraSehat, sedangkan akses ke API mitra diisolasi di layanan integrasi Railway.

---

## Menjalankan Aplikasi Secara Lokal

Prasyarat yang terverifikasi: Node.js 24.x dan npm 11.x.

1. Pasang dependensi dari lockfile:

   ```powershell
   cd mobile
   npm ci
   ```

2. Buat `mobile/.env.local` dari `.env.example` dan isi kedua alamat dasar API (tanpa akhiran `/api`):

   ```dotenv
   EXPO_PUBLIC_API_URL=https://jinpachi.stei.fun
   EXPO_PUBLIC_INTEGRATION_API_URL=https://setara-sehat-production.up.railway.app
   ```

   > Jika sedang menguji backend lokal di LAN, ganti `EXPO_PUBLIC_API_URL` dengan IPv4 Wi-Fi laptop (mis. `http://192.168.1.62:8000`) dan jalankan ulang Metro agar nilai baru terbaca.

3. Jalankan Expo Go (Android SDK 58):

   ```powershell
   npx expo start --go --lan --port 8081 --clear
   ```

4. Pindai QR dari aplikasi **Expo Go (SDK 58)** pada HP Android di jaringan Wi-Fi yang sama.

---

## Build APK Release (`Aplikasi_Release.apk`) dengan EAS

Konfigurasi rilis sudah disiapkan pada [app.json](./app.json) (`android.package: "id.stei.setarasehat"`, 6 aset ikon/adaptive-icon/monochrome/splash kustom SetaraSehat) dan [eas.json](./eas.json) (profil `production` bertipe `apk` dengan kedua URL produksi HTTPS).

> **Catatan:** Expo Go dan `expo export` lokal **bukan** pengganti bukti `Aplikasi_Release.apk` terpasang. Jalankan langkah berikut dari terminal pribadi pemilik akun Expo/EAS:

1. Login ke akun EAS Expo:

   ```powershell
   cd mobile
   npx eas-cli login
   npx eas-cli whoami
   ```

2. Kaitkan proyek EAS (hanya sekali jika `app.json` belum memiliki `extra.eas.projectId`; jangan ubah `android.package`):

   ```powershell
   npx eas-cli init
   ```

3. Bangun APK rilis produksi:

   ```powershell
   npx eas-cli build --platform android --profile production
   ```

   - Jika diminta membuat Android Keystore baru oleh EAS, pilih **Generate a new Android Keystore** (managed oleh EAS).
   - Setelah selesai, unduh berkas `.apk` dari tautan build EAS yang muncul di terminal lalu simpan/ganti nama sesuai ketentuan pengumpulan: **`Aplikasi_Release.apk`**.

---

## Cara Menguji Dua Integrasi & Penanganan Gangguan

### 1. Integrasi JejakNusantara (Tab `Wisata`)
1. Buka tab **Wisata** → pastikan daftar destinasi tampil beserta penanda data contoh JejakNusantara.
2. Pilih **Lembah Ranu** → periksa info kunjungan, `meta.notice` koordinat demo, daftar **Faskes Terdekat SetaraSehat** (terdekat: **RSUP Dr. Hasan Sadikin Bandung**), dan **Cerita Budaya Terkait**.
3. Ketuk **Tradisi Lentera** untuk membuka detail cerita budaya dan menavigasi kembali ke destinasi terkait.
4. Dari **Lembah Ranu**, ketuk salah satu faskes di daftar **Faskes Terdekat SetaraSehat** → langsung membuka **Detail Faskes**.

### 2. Integrasi Lululala (Tab `Faskes` → `Detail Faskes`)
1. Buka tab **Faskes** → periksa kartu **Kondisi Jalan Bandung · Lululala** di bagian atas daftar (jika `0` laporan aktif, label tampil jujur sebagai *Belum ada laporan aktif*).
2. Ketuk **RSUP Dr. Hasan Sadikin Bandung** → periksa kesiapan, jam layanan, layanan tersedia, lalu gulir ke kartu **Kondisi Rute (Lululala)**.
3. Perhatikan asal contoh bawaan **ITB Ganesha** (`~1,5 km`), mode perhitungan **Estimasi koridor (radius 500 m)**, dan catatan bahwa belum adanya laporan cocok bukan jaminan rute bebas hambatan.
4. Ganti chip titik asal contoh ke **Antapani** (`~7,1 km`) atau **Alun-Alun Bandung** untuk melihat pembaruan rute.
5. Jika Lululala gagal/terdegradasi, informasi kesiapan, jam layanan, dan form konfirmasi faskes SetaraSehat tetap dapat digunakan penuh.

### 3. Checklist Verifikasi di HP Android (APK Rilis Terpasang)
- [ ] Pasang `Aplikasi_Release.apk` di HP Android, pastikan ikon launcher & splash screen menampilkan perisai **SetaraSehat** (`#6E46A6`, bukan logo Expo).
- [ ] Login dengan akun demo, tutup paksa aplikasi, lalu buka lagi → sesi pulih otomatis ke Beranda.
- [ ] Catat kebiasaan harian di Beranda (`30` menit, `1,5` liter, `7,5` jam) → evaluasi preventif tampil beserta catatan non-diagnosis dan riwayat Beranda diperbarui.
- [ ] Uji alur **JejakNusantara**: `Wisata → Lembah Ranu → Tradisi Lentera → Kembali → Faskes Terdekat → Detail Faskes`.
- [ ] Uji alur **Lululala**: `Faskes → RSUP Dr. Hasan Sadikin Bandung → ganti titik asal ITB Ganesha ke Antapani`.
- [ ] Uji **satu kondisi gagal yang tertangani**: nyalakan **Airplane Mode** setelah memuat daftar Faskes/Wisata/Artikel → tarik refresh untuk melihat banner **Salinan di perangkat (pukul ...)**, buka panel rute atau Beranda untuk melihat pesan galat berbahasa Indonesia + tombol **Coba lagi / Muat ulang rute**, lalu matikan Airplane Mode dan tekan tombol muat ulang hingga pulih.
- [ ] Periksa tombol **Back** Android, kenyamanan pada layar sempit & ukuran font sistem besar, lalu lakukan **Keluar dari akun** dan pastikan kembali ke layar Masuk tanpa menyisakan data akun lama.

---

## Perintah Pengujian Otomatis

```powershell
cd mobile
npm test -- --runInBand
$env:EXPO_NO_TELEMETRY = '1'; npx eslint . --no-cache
npx tsc --noEmit
```

Dokumen pendukung PWAM:
- Laporan Kebutuhan & Pengujian (sumber Markdown): [docs/LAPORAN_TESTING_PWAM.md](./docs/LAPORAN_TESTING_PWAM.md)
- Laporan Pengujian PDF: [docs/Laporan_Testing_SetaraSehat_PWAM.pdf](./docs/Laporan_Testing_SetaraSehat_PWAM.pdf)
- Panduan Video Kelompok, Demo 4:30–5:00 & Q&A Dosen: [docs/PANDUAN_DEMO_DAN_QA_PWAM.md](./docs/PANDUAN_DEMO_DAN_QA_PWAM.md)

---

## Troubleshooting

| Gejala | Penyebab Umum | Solusi |
| :--- | :--- | :--- |
| Error *"Alamat API integrasi belum diatur"* | `EXPO_PUBLIC_INTEGRATION_API_URL` kosong di `.env.local` | Tambahkan `EXPO_PUBLIC_INTEGRATION_API_URL=https://setara-sehat-production.up.railway.app` di `mobile/.env.local`, lalu mulai ulang Metro dengan `--clear`. |
| Muncul pesan *"Server tidak mengirim data SetaraSehat"* | Gateway/tunnel mengembalikan halaman HTML alih-alih JSON | Cek `<URL>/api/health` atau `<INTEGRATION_URL>/health` di browser; pastikan alamat HTTPS aktif dan tanpa akhiran `/api`. |
| HTTP 429 (*"Permintaan terlalu cepat"*) | Batas permintaan rate-limit gateway terpicu | Tunggu sesuai detik `Retry-After` yang ditampilkan; daftar Faskes/Artikel/Wisata tetap menampilkan salinan cache bila tersedia. |
| `npx expo lint` gagal `EPERM` pada `.expo/state.json` | Izin tulis telemetri Expo di lingkungan terbatas | Jalankan `$env:EXPO_NO_TELEMETRY = '1'; npx eslint . --no-cache`. |
| Metro tidak bisa diakses dari HP pada LAN | IP adaptor virtual (VMware/WSL) terpilih otomatis | Set `$env:REACT_NATIVE_PACKAGER_HOSTNAME = '<IP-WiFi-Laptop>'` sebelum `npx expo start`. |
