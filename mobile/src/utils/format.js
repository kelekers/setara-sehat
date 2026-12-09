const dateFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const timeFormat = new Intl.DateTimeFormat('id-ID', {
  hour: '2-digit',
  minute: '2-digit',
});
const shortDateTimeFormat = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
const numbers = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 });

export function formatDate(value) {
  if (!value) return 'Tanggal belum tersedia';
  // FastAPI provides a calendar date for logs. Keep it in the device's local calendar.
  const date = new Date(value.length === 10 ? value + 'T12:00:00' : value);
  return Number.isFinite(date.getTime()) ? dateFormat.format(date) : 'Tanggal belum tersedia';
}

export function formatCacheTime(isoString, now = new Date()) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (!Number.isFinite(date.getTime())) return '';
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  return sameDay ? `pukul ${timeFormat.format(date)}` : shortDateTimeFormat.format(date);
}

export function localDate(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

export function formatNumber(value) {
  return typeof value === 'number' && Number.isFinite(value) ? numbers.format(value) : '—';
}

export function titleCase(value = '') {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function getIndonesianGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 11) return 'Selamat Pagi!';
  if (hour < 15) return 'Selamat Siang!';
  if (hour < 18) return 'Selamat Sore!';
  return 'Selamat Malam!';
}

export function getInitials(fullName = '') {
  const cleaned = String(fullName || '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SS';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// The wellbeing endpoint appends readiness to the facility name used by the directory.
export function suggestedFacilityName(label) {
  return (label || '').replace(/\s+\([^()]* - Skor \d+(?:[.,]\d+)?\)$/, '').trim();
}

// Honest partner presentation helpers (never promise a guaranteed-safe route).
export function describeRouteMatchingMode(matchingMode) {
  return matchingMode === 'segments'
    ? 'Analisis segmen jalur'
    : 'Estimasi koridor (radius 500 m)';
}

export function describeOriginLabel(origin, selectedPresetLabel) {
  const label = selectedPresetLabel || origin?.label || 'ITB Ganesha';
  if (origin?.is_default) {
    return `Titik asal contoh (bawaan): ${label}`;
  }
  return `Titik asal contoh (pilihan): ${label}`;
}

export function describeEmptyBandungHazards(summaryPayload) {
  const activeCount = summaryPayload?.summary?.active_hazards ?? summaryPayload?.total ?? 0;
  if (activeCount === 0) {
    return 'Belum ada laporan gangguan jalan aktif di Bandung yang cocok saat ini. Tetap perhatikan kondisi lapangan.';
  }
  return summaryPayload?.message || '';
}

export function describeEmptyRouteCauses() {
  return 'Belum ada laporan gangguan jalan yang cocok di koridor ini. Ini bukan jaminan rute bebas hambatan; tetap berhati-hati di perjalanan.';
}

export function describeBandungStatusBadge(statusLabel, activeHazards) {
  if (activeHazards === 0 || (statusLabel && /aman|kondusif/i.test(statusLabel))) {
    return 'Belum ada laporan aktif';
  }
  return statusLabel || 'Status belum tersedia';
}

export function describeRouteRiskBadge(riskLevel, causesCount = 0) {
  if (!riskLevel) return 'Tidak Diketahui';
  if (causesCount === 0 && /^aman$/i.test(riskLevel.trim())) {
    return 'Rendah (tanpa laporan cocok)';
  }
  return riskLevel;
}
