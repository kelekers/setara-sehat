import { PARTNER_CONFIG } from '../config/api';

// Anti-Corruption Layer (ACL) Client untuk 2 Layanan Kelompok Mitra
// Dilengkapi timeout, fallback aman, dan pesan ramah agar aplikasi TIDAK PERNAH crash jika API mitra mati.

async function fetchWithTimeout(url, options = {}, timeoutMs = 3500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

// Koordinat default wilayah uji coba Jawa Barat (Pangalengan, Ciwidey, Bandung)
const DISTRICT_COORDS = {
  pangalengan: { lat: -7.1765, lon: 107.5682 },
  ciwidey: { lat: -7.0921, lon: 107.4608 },
  coblong: { lat: -6.8842, lon: 107.6145 },
  sukajadi: { lat: -6.8986, lon: 107.5989 },
};

function getMockMobilityReport(district = 'Pangalengan') {
  const key = (district || '').toLowerCase();
  if (key.includes('pangalengan') || key.includes('ciwidey')) {
    return {
      status: 'Aman',
      floodRisk: 'Rendah',
      trafficLevel: 'Lancar',
      estimatedDelayMin: 3,
      advisory: `Akses jalan menuju faskes di Kecamatan ${district} terpantau lancar dan bebas genangan.`,
    };
  }
  return {
    status: 'Waspada',
    floodRisk: 'Sedang',
    trafficLevel: 'Padat Merayap',
    estimatedDelayMin: 12,
    advisory: `Terpantau kepadatan lalu lintas di sekitar ${district}. Berangkat lebih awal untuk kunjungan faskes.`,
  };
}

function getMockEnvironmentInfo(district = 'Pangalengan') {
  const key = (district || '').toLowerCase();
  if (key.includes('pangalengan') || key.includes('ciwidey')) {
    return {
      temperatureC: 23.5,
      aqi: 38,
      condition: 'Sejuk & Berawan',
      outdoorAdvisory: 'Udara pegunungan bersih, sangat cocok untuk olahraga luar ruang dan wisata alam sehat.',
    };
  }
  return {
    temperatureC: 29.2,
    aqi: 74,
    condition: 'Cerah Hangat',
    outdoorAdvisory: 'Suhu siang hari cukup hangat; tambahkan asupan air minum +400 ml saat beraktivitas.',
  };
}

const PartnerApiService = {
  /**
   * Mitra 1: Smart Mobility (JalanAman)
   * Mengambil status kondisi jalan (banjir/macet) menuju fasilitas kesehatan.
   * Tidak pernah throw error ke UI — selalu mengembalikan objek terstruktur dengan status fallback.
   */
  async getRouteSafetyStatus(district = 'Pangalengan') {
    const { baseUrl, timeoutMs, name } = PARTNER_CONFIG.SMART_MOBILITY;
    try {
      const url = `${baseUrl}/reports?city=${encodeURIComponent(district)}`;
      const raw = await fetchWithTimeout(url, { headers: { Accept: 'application/json' } }, timeoutMs);

      // Adaptasi respons mitra (ACL)
      const reports = Array.isArray(raw) ? raw : raw?.reports || [];
      const hasFlood = reports.some((r) => String(r.type || '').toLowerCase().includes('banjir'));
      return {
        source: name,
        isFallback: false,
        statusMessage: 'Terhubung langsung ke layanan Smart Mobility.',
        data: {
          status: hasFlood ? 'Waspada' : 'Aman',
          floodRisk: hasFlood ? 'Tinggi' : 'Rendah',
          trafficLevel: reports.length > 3 ? 'Padat' : 'Lancar',
          estimatedDelayMin: hasFlood ? 20 : 5,
          advisory: hasFlood
            ? `Peringatan banjir terdeteksi di jalur ${district}. Gunakan rute alternatif menuju faskes.`
            : `Rute menuju faskes di ${district} terpantau aman dari laporan warga.`,
        },
      };
    } catch {
      // Fallback ramah tanpa membuat aplikasi crash
      return {
        source: name,
        isFallback: true,
        statusMessage:
          'Layanan mitra Smart Mobility sedang tidak terjangkau. Menampilkan estimasi kondisi jalur sementara.',
        data: getMockMobilityReport(district),
      };
    }
  },

  /**
   * Mitra 2: Tourism / Lingkungan & Cuaca Lokal (Open-Meteo / Mitra Cuaca)
   * Mengambil suhu & kualitas udara lokal untuk kalibrasi target hidrasi & saran aktivitas.
   * Tidak pernah throw error ke UI — selalu mengembalikan data fallback yang aman.
   */
  async getLocalEnvironmentInfo(district = 'Pangalengan') {
    const { baseUrl, timeoutMs, name } = PARTNER_CONFIG.ENVIRONMENT_TOURISM;
    const key = (district || 'pangalengan').toLowerCase();
    const coords =
      Object.entries(DISTRICT_COORDS).find(([k]) => key.includes(k))?.[1] ||
      DISTRICT_COORDS.pangalengan;

    try {
      const url = `${baseUrl}/forecast?latitude=${coords.lat}&longitude=${coords.lon}&current=temperature_2m,rain`;
      const raw = await fetchWithTimeout(url, { headers: { Accept: 'application/json' } }, timeoutMs);
      const temp = Number(raw?.current?.temperature_2m);
      const rain = Number(raw?.current?.rain || 0);

      if (Number.isNaN(temp)) {
        throw new Error('Format cuaca tidak valid');
      }

      const condition = rain > 0 ? 'Hujan Ringan' : temp >= 28 ? 'Cerah Hangat' : 'Sejuk & Nyaman';
      const advisory =
        rain > 0
          ? 'Sedang hujan; disarankan olahraga dalam ruang dan bawa payung jika ke faskes.'
          : temp >= 28
          ? 'Suhu cukup panas; target hidrasi harian otomatis ditambah +0.4 L.'
          : 'Cuaca mendukung untuk aktivitas fisik ringan di luar ruangan.';

      return {
        source: name,
        isFallback: false,
        statusMessage: 'Data cuaca lokal real-time aktif.',
        data: {
          temperatureC: Math.round(temp * 10) / 10,
          aqi: key.includes('pangalengan') || key.includes('ciwidey') ? 35 : 68,
          condition,
          outdoorAdvisory: advisory,
        },
      };
    } catch {
      return {
        source: name,
        isFallback: true,
        statusMessage:
          'Layanan cuaca/lingkungan mitra sedang offline. Menggunakan data kalibrasi lokal sementara.',
        data: getMockEnvironmentInfo(district),
      };
    }
  },
};

export default PartnerApiService;
