# SetaraSehat Mobile · PWAM

Aplikasi Android untuk mencatat aktivitas, air minum, dan tidur, membandingkan kesiapan fasilitas kesehatan, serta membaca artikel kesehatan. Proyek memakai Expo SDK 58 dan React Native 0.88. Pintu masuknya adalah `index.js → App.js → RootNavigator`. Empat tab dan halaman detail menggunakan React Navigation. Folder `src/app/` berisi templat Expo Router terpisah.

## Coba di Android

Gunakan Expo Go untuk Android yang mendukung SDK 58. Sambungkan HP dan laptop ke Wi-Fi yang sama. Akun demo yang dibuat oleh FastAPI adalah **demo@setarasehat.id** dengan kata sandi **SetaraSehat2026!**. Tombol **Gunakan akun demo** langsung masuk menggunakan akun tersebut. [Expo Go untuk SDK 58](https://expo.dev/go?sdkVersion=58&platform=android&device=true)

1. Dari root repositori, pasang dependensi sesuai lockfile. Versi yang dipakai saat pengujian adalah Node 24.19 dan npm 11.17.

   ```powershell
   cd mobile
   npm ci
   ```

2. Atur **satu** nilai di `mobile/.env.local`. Pada checkout baru, salin `.env.example` ke `.env.local`. Isi alamat dasar FastAPI tanpa akhiran `/api`. Contoh di bawah memakai IPv4 adaptor **Wi-Fi** laptop saat pengujian. Gunakan `ipconfig` untuk melihat alamatnya jika berganti jaringan.

   ```dotenv
   EXPO_PUBLIC_API_URL=http://192.168.1.62:8000
   ```

   Jika memakai STB, isi nilai yang sama dengan alamat HTTPS aktif dari Abhin. Uji dengan membuka `<alamat-api>/api/health` dari browser HP. Respons yang benar memuat `"status":"ok"` dan `"service":"setarasehat-core"`. Quick Tunnel lama sempat menjawab 200, kemudian mengembalikan HTTP 530 saat login dan pada health check ulang. [Variabel lingkungan Expo](https://docs.expo.dev/guides/environment-variables/)

3. Untuk **API di laptop**, jalankan perintah berikut dari `mobile/` di PowerShell. Laptop pengujian sudah memiliki `uv`. Perintah ini memasang dependensi Python sesuai `core-service/requirements.txt` di lingkungan terisolasi, lalu menjalankan FastAPI milik proyek. Biarkan terminal ini terbuka. Jika memakai STB yang aktif, langsung ke langkah 4.

   ```powershell
   uv run --no-project --python 3.13 --with-requirements ../core-service/requirements.txt python -B scripts/start-local-api.py 192.168.1.62
   ```

   Data demo lokal disimpan di `mobile/.expo/pwam-demo.sqlite3`. Akun demo tersedia sejak server pertama kali dijalankan. Catatan tetap tersimpan setelah server dimulai ulang. Server uji membuat kunci sesi baru pada startup jika `JWT_SECRET` belum diatur, sehingga kamu mungkin perlu masuk kembali.

4. Buka PowerShell kedua di `mobile/`, lalu jalankan Metro. Pilih IP Wi-Fi yang sama dengan yang bisa dibuka dari HP. Pengaturan hostname ini membantu Windows yang juga mempunyai adaptor VMware atau VirtualBox.

   ```powershell
   $env:REACT_NATIVE_PACKAGER_HOSTNAME = '192.168.1.62'
   npx expo start --go --lan --port 8081 --clear
   ```

5. Buka Expo Go, pilih **Scan QR code**, lalu pindai QR di terminal. Untuk sesi contoh ini, alamat manualnya `exp://192.168.1.62:8081`. Pilih **Gunakan akun demo** atau **Daftar**. Setelah mengganti `.env.local`, hentikan Metro dengan Ctrl+C dan ulangi langkah 4 agar bundel membaca alamat baru. [Menjalankan proyek Expo](https://docs.expo.dev/get-started/start-developing/)

Roda gigi **Tools** pada screenshot awal sesuai dengan tombol mengambang Developer Menu milik Expo. Untuk menyembunyikannya saat merekam demo pengembangan, buka Developer Menu dan matikan **Tools button**. [Penjelasan Expo tentang ikon roda gigi](https://docs.expo.dev/tutorial/create-your-first-app/#what-is-the-gear-icon)

### Jika QR atau login gagal

| Yang diperiksa dari HP | Hasil yang diharapkan | Jika gagal |
| --- | --- | --- |
| Buka `http://192.168.1.62:8081/status` | `packager-status:running` | Periksa terminal Metro, IP Wi-Fi, jaringan yang sama, dan akses Node pada jaringan privat Windows. |
| Buka `http://192.168.1.62:8000/api/health` atau URL health STB | JSON SetaraSehat | Periksa terminal FastAPI dan port 8000, atau minta URL HTTPS STB yang masih aktif. Alamat `localhost` pada HP menunjuk ke HP itu sendiri. |
| Keduanya berhasil, tetapi akun gagal masuk | Login demo membuka Beranda | Cek `.env.local`, mulai ulang Metro, lalu pindai QR lagi. HTTP 401 pada login berarti server menolak kredensial. HTTP 530 berbentuk HTML berasal dari tunnel. |

## Perilaku layar dan sumber data

| Layar | Yang bisa ditunjukkan saat demo |
| --- | --- |
| Beranda dan catatan harian | Catatan terbaru menampilkan tanggal, tiga kebiasaan, skor, dan status. **Catat hari ini** membuka form dengan satuan dan validasi dekat isian. Sesudah disimpan, tampil evaluasi dan rekomendasi dari FastAPI. Riwayat diperbarui saat kembali. |
| Faskes | Cari nama atau kecamatan dan pilih jenis fasilitas. Setiap baris memuat kesiapan dan jam buka. Ketuk sekali untuk melihat layanan dan mengirim konfirmasi. Respons server memperbarui kesiapan. |
| Artikel | Cari judul atau topik. Ketuk artikel untuk membaca seluruh ringkasan yang disediakan API, berikut sumber dan tanggalnya. Skor kurasi ada di detail. |
| Profil | Identitas akun dan target harian dapat dibaca sebelum membuka **Edit profil dan target**. Satuan mengikuti schema FastAPI dan nilai desimal menerima koma atau titik. |
| Saat luring | Daftar faskes dan artikel yang pernah berhasil dimuat tetap bisa dicari dan diberi label **Salinan di perangkat**. Form mempertahankan isian saat pengiriman gagal. Beranda menyediakan **Coba lagi**. |

Login, profil, catatan, artikel, daftar faskes, dan konfirmasi memakai API SetaraSehat. FastAPI mengisi fasilitas, artikel, dan akun awal dengan data contoh. Kesiapan pada database demo digunakan untuk pengujian.

Suhu berasal dari API publik Open-Meteo untuk kecamatan yang koordinatnya tersedia. Jika permintaan gagal atau kecamatan di luar cakupan, aplikasi menampilkan bahwa suhu belum tersedia. Form dapat menyertakan suhu publik atau pengukuran yang dimasukkan sendiri. AQI kosong tidak dikirim. Aplikasi juga menampilkan keadaan kosong untuk laporan akses jalan hingga ada layanan kelompok mitra.

Dua hal perlu dibahas dengan Abhin. Schema `POST /api/wellbeing/logs` mengisi suhu 26 °C dan AQI 50 saat field tidak dikirim. Field nullable atau metadata sumber akan memungkinkan riwayat membedakan pengukuran dan nilai bawaan. `GET /api/facilities/{id}/readiness` memerlukan kunci kelompok mitra. Mobile memakai kesiapan dari daftar faskes dan respons `POST /api/facilities/{id}/confirmations` dengan JWT pengguna. [Schema wellbeing](../core-service/app/modules/wellbeing/schemas.py) · [Router faskes](../core-service/app/modules/curation/router.py)

Pada hasil evaluasi, `suggested_facility_name` memuat nama, status, dan skor dalam satu teks. Tombol rujukan memakai bagian nama untuk membuka hasil pencarian. ID faskes dan artikel pada respons evaluasi akan memudahkan navigasi langsung bila ada nama yang sama.

## Hasil pengujian · 23 November 2026

Baseline commit `0d657ff` memiliki 11 tes Jest yang lulus. TypeScript melaporkan tiga kesalahan pada templat web. Perintah `expo lint` memulai penyiapan ESLint karena checkout awal belum menyertakan konfigurasinya. Pemeriksaan dependensi Expo menunjukkan AsyncStorage 3.1.1 sementara Expo Go SDK 58 menyertakan 2.2.0.

| Pemeriksaan dari `mobile/` | Hasil sesudah perubahan |
| --- | --- |
| `npm ci --no-audit --no-fund` | Instalasi dari lockfile akhir lulus di direktori kosong. |
| `npm test -- --runInBand` | 19 tes lulus. Termasuk JWT, cache rusak atau luring, respons tunnel HTML, pencarian faskes rujukan, desimal Indonesia, suhu nol, dan AQI kosong. |
| `npm run lint -- --no-cache` dan `npx eslint . --no-cache` | Lulus. Pemeriksaan kedua mencakup tes serta berkas JS di root. |
| `npx tsc --noEmit` | Lulus untuk berkas TypeScript yang tercakup dalam tsconfig. Layar aktif ditulis dalam JavaScript dan diperiksa oleh ESLint, Metro, serta uji alur. |
| `npx expo install --check` dan `npx expo-doctor` | Versi paket sesuai. Expo Doctor lulus 20/20. |
| `npx expo export --platform android --output-dir .expo/qa-android --max-workers 2` | Bundel Android Hermes berhasil diekspor secara lokal. |
| Metro pada LAN | Manifest SDK 58 membuka `index` dan permintaan bundel Android berhasil. QR lokal berisi URL peluncuran Android yang diberikan Metro. |

Uji alur berikut dijalankan di Chromium pada laptop dengan UI React Native Web selebar 360 dan backend FastAPI asli di LAN. Akun dan konfirmasi yang dipakai adalah data uji lokal.

| Alur | Hasil yang diamati |
| --- | --- |
| Registrasi, login demo, pemulihan sesi, logout, login ulang | Registrasi 201, login dan pembacaan identitas 200. Memuat ulang mempertahankan sesi. Sesudah logout, memuat ulang membuka layar masuk. |
| Catatan kosong → validasi → simpan → Beranda | Form meminta angka yang kosong. Input 35 menit, 1,5 liter, dan 7,5 jam menghasilkan POST 201, evaluasi, dan riwayat dengan nilai yang sama. |
| Cari faskes, filter RSUD, buka detail, konfirmasi | Nama panjang membungkus. Konfirmasi lokal pada Puskesmas Ciwidey menghasilkan 201. Kembali memulihkan daftar dengan pencarian sebelumnya. |
| Artikel dan profil | Detail artikel menampilkan seluruh ringkasan dan sumber. Target air 8 liter ditolak dekat isian, 2,7 liter disimpan dengan PUT 200 dan muncul di Profil. |
| Rujukan setelah menyimpan catatan | Dua pintasan hasil evaluasi membuka artikel yang disarankan dan Puskesmas Dago (Coblong) pada tab yang sesuai. |
| Jaringan gagal dan pulih | Ketika request API diblokir, Artikel dan Faskes membaca cache. Beranda menampilkan error. Setelah koneksi dipulihkan, **Coba lagi** memuat riwayat. |
| Ukuran layar dan teks | Tampilan 360 × 800 dan simulasi teks browser 150% diperiksa. Empat tab bisa disentuh, nama faskes panjang terbaca, dan Simpan dapat dijangkau pada viewport yang dipendekkan menjadi 360 × 420. |

### Checklist di HP Android

- [ ] Masuk dengan akun demo, tutup dan buka kembali aplikasi untuk mengecek sesi.
- [ ] Simpan satu catatan, periksa evaluasi dan tiga nilainya di Beranda. Coba ketuk Simpan saat keyboard terbuka.
- [ ] Cari faskes, buka detail, lalu gunakan tombol Back Android. Kirim konfirmasi hanya ke database uji.
- [ ] Buka artikel hingga sumber dan tanggal terlihat, lalu kembali ke daftar.
- [ ] Edit target di Profil dan periksa nilainya setelah disimpan.
- [ ] Muat daftar, putus jaringan, cek cache dan pesan error, lalu sambungkan kembali dan tekan **Coba lagi**.
- [ ] Perbesar ukuran teks Android, cek tab, filter, dan nama panjang. Keluar dari akun dan pastikan layar Masuk terbuka.

## Sisa deliverable PWAM

- **Minggu 14, 23–29 November.** Coba di HP fisik dan minta URL HTTPS STB aktif dari Abhin. Ulangi health check, login, serta uji API sendiri melalui deployment tersebut.
- **Minggu 15, 30 November–6 Desember.** Sepakati kontrak dan akses melalui Registry dengan sedikitnya dua kelompok lain. Implementasikan layanan nyata, lalu catat kasus sukses, data kosong, timeout, dan pemulihan untuk masing-masing layanan. Open-Meteo adalah API publik.
- **Minggu 16, 7–13 Desember.** Finalisasi ikon dan splash, kaitkan proyek EAS yang benar, gunakan URL HTTPS, bangun dan uji `Aplikasi_Release.apk`, lengkapi README dan laporan testing, lalu rekam demo bersama. Tenggat pada slide 24 adalah **13 Desember 2026 pukul 23.59 WIB**.
